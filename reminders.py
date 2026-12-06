"""Reminders for Home Workout: storage, scheduling and Web Push delivery.

State lives outside the project folder, in $HOME_WORKOUT_DATA
(default: ~/.local/share/home-workout/):
    state.json          reminders + push subscriptions
    vapid_private.pem   the server's VAPID key (created on first run)

Web Push needs the optional `pywebpush` package (see requirements.txt). Without it the
app still runs; only the notification API reports itself as unavailable.
"""
import base64
import datetime as dt
import json
import os
import re
import threading
import uuid
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

try:
    from cryptography.hazmat.primitives import serialization
    from py_vapid import Vapid02
    from pywebpush import WebPushException, webpush

    PUSH_AVAILABLE = True
except ImportError:  # pragma: no cover - depends on the environment
    PUSH_AVAILABLE = False

DATA_DIR = os.environ.get("HOME_WORKOUT_DATA") or os.path.join(
    os.environ.get("XDG_DATA_HOME") or os.path.expanduser("~/.local/share"), "home-workout"
)
# Contact for push services (RFC 8292). Override with HOME_WORKOUT_VAPID_SUBJECT.
VAPID_SUBJECT = os.environ.get("HOME_WORKOUT_VAPID_SUBJECT", "mailto:home-workout@example.com")
CHECK_EVERY_SECONDS = 15
CATCH_UP_MINUTES = 5          # still send if the server was briefly down at the exact minute
PUSH_TTL_SECONDS = 4 * 3600   # push services drop the message if the phone stays offline longer
MAX_REMINDERS = 50
MAX_SUBSCRIPTIONS = 20

TIME_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")


def log(msg):
    print(f"[reminders] {msg}", flush=True)


def server_timezone():
    """IANA name of this machine's time zone (falls back to UTC)."""
    try:
        with open("/etc/timezone") as f:
            name = f.read().strip()
            ZoneInfo(name)
            return name
    except (OSError, ZoneInfoNotFoundError, ValueError):
        pass
    try:
        target = os.path.realpath("/etc/localtime")
        name = target.split("zoneinfo/", 1)[1]
        ZoneInfo(name)
        return name
    except (IndexError, OSError, ZoneInfoNotFoundError, ValueError):
        return "UTC"


SERVER_TZ = server_timezone()


def js_weekday(d):
    """0 = Sunday … 6 = Saturday, like JavaScript's Date.getDay()."""
    return (d.weekday() + 1) % 7


def scheduled_today(reminder, now_utc):
    """(local now, scheduled datetime today) in the reminder's time zone."""
    tz = ZoneInfo(reminder["tz"])
    local = now_utc.astimezone(tz)
    hh, mm = map(int, reminder["time"].split(":"))
    return local, local.replace(hour=hh, minute=mm, second=0, microsecond=0)


def clean_reminder(raw):
    """Validate one reminder from the client. Raises ValueError on bad input."""
    if not isinstance(raw, dict):
        raise ValueError("reminder must be an object")
    time_ = str(raw.get("time", ""))
    if not TIME_RE.match(time_):
        raise ValueError("time must be HH:MM")
    days = raw.get("days")
    if not isinstance(days, list) or not days:
        raise ValueError("days must be a non-empty list")
    days = sorted({int(d) for d in days if isinstance(d, int) and 0 <= d <= 6})
    if not days:
        raise ValueError("days must contain 0-6")
    title = str(raw.get("title", "")).strip()[:80]
    if not title:
        raise ValueError("title is required")
    body = str(raw.get("body", "")).strip()[:200]
    tz = str(raw.get("tz") or SERVER_TZ)
    try:
        ZoneInfo(tz)
    except (ZoneInfoNotFoundError, ValueError):
        tz = SERVER_TZ
    rid = str(raw.get("id") or "")
    if not re.match(r"^[A-Za-z0-9_-]{1,40}$", rid):
        rid = uuid.uuid4().hex[:12]
    return {"id": rid, "time": time_, "days": days, "title": title, "body": body,
            "enabled": bool(raw.get("enabled", True)), "tz": tz}


def clean_subscription(raw):
    if not isinstance(raw, dict):
        raise ValueError("subscription must be an object")
    endpoint = raw.get("endpoint")
    keys = raw.get("keys") or {}
    if not isinstance(endpoint, str) or not endpoint.startswith("https://") or len(endpoint) > 1000:
        raise ValueError("invalid endpoint")
    if not isinstance(keys.get("p256dh"), str) or not isinstance(keys.get("auth"), str):
        raise ValueError("invalid keys")
    return {"endpoint": endpoint, "keys": {"p256dh": keys["p256dh"], "auth": keys["auth"]}}


class ReminderService:
    def __init__(self, data_dir=DATA_DIR):
        os.makedirs(data_dir, mode=0o700, exist_ok=True)
        self.path = os.path.join(data_dir, "state.json")
        self.key_path = os.path.join(data_dir, "vapid_private.pem")
        self.lock = threading.RLock()
        self.state = self._load()
        self.vapid = self._load_vapid() if PUSH_AVAILABLE else None
        self._stop = threading.Event()

    # ---------- persistence ----------
    def _load(self):
        try:
            with open(self.path) as f:
                state = json.load(f)
        except FileNotFoundError:
            state = {}
        state.setdefault("reminders", [])
        state.setdefault("subscriptions", [])
        return state

    def _save(self):
        tmp = self.path + ".tmp"
        with open(tmp, "w") as f:
            json.dump(self.state, f, indent=2, ensure_ascii=False)
        os.chmod(tmp, 0o600)
        os.replace(tmp, self.path)

    def _load_vapid(self):
        if os.path.exists(self.key_path):
            return Vapid02.from_file(self.key_path)
        v = Vapid02()
        v.generate_keys()
        v.save_key(self.key_path)
        os.chmod(self.key_path, 0o600)
        log(f"created VAPID key at {self.key_path}")
        return v

    # ---------- API ----------
    def status(self):
        return {
            "push": PUSH_AVAILABLE,
            "publicKey": self.public_key() if PUSH_AVAILABLE else None,
            "serverTimeZone": SERVER_TZ,
            "serverTime": dt.datetime.now(ZoneInfo(SERVER_TZ)).isoformat(timespec="seconds"),
        }

    def public_key(self):
        raw = self.vapid.public_key.public_bytes(
            serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
        return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()

    def list_reminders(self):
        with self.lock:
            return [{k: v for k, v in r.items() if k != "lastSent"} for r in self.state["reminders"]]

    def replace_reminders(self, raw_list):
        if not isinstance(raw_list, list) or len(raw_list) > MAX_REMINDERS:
            raise ValueError("expected a list of reminders")
        cleaned = [clean_reminder(r) for r in raw_list]
        now_utc = dt.datetime.now(dt.timezone.utc)
        with self.lock:
            old = {r["id"]: r for r in self.state["reminders"]}
            for r in cleaned:
                prev = old.get(r["id"])
                unchanged = prev and prev["time"] == r["time"] and prev["tz"] == r["tz"]
                if unchanged and prev.get("lastSent"):
                    r["lastSent"] = prev["lastSent"]
                else:
                    # A new/changed reminder whose time already passed today waits until next time,
                    # instead of firing immediately through the catch-up window.
                    local, sched = scheduled_today(r, now_utc)
                    if local >= sched:
                        r["lastSent"] = local.date().isoformat()
            self.state["reminders"] = cleaned
            self._save()
        return self.list_reminders()

    def add_subscription(self, raw):
        sub = clean_subscription(raw)
        with self.lock:
            subs = [s for s in self.state["subscriptions"] if s["endpoint"] != sub["endpoint"]]
            sub["created"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
            subs.append(sub)
            self.state["subscriptions"] = subs[-MAX_SUBSCRIPTIONS:]
            self._save()
        log(f"device subscribed ({_host(sub['endpoint'])}); {len(self.state['subscriptions'])} total")

    def remove_subscription(self, endpoint):
        with self.lock:
            before = len(self.state["subscriptions"])
            self.state["subscriptions"] = [s for s in self.state["subscriptions"] if s["endpoint"] != endpoint]
            changed = len(self.state["subscriptions"]) != before
            if changed:
                self._save()
        return changed

    def is_subscribed(self, endpoint):
        with self.lock:
            return any(s["endpoint"] == endpoint for s in self.state["subscriptions"])

    def send_test(self, endpoint, title, body):
        with self.lock:
            sub = next((s for s in self.state["subscriptions"] if s["endpoint"] == endpoint), None)
        if not sub:
            raise ValueError("this device is not subscribed")
        title = str(title or "Home Workout").strip()[:80]
        body = str(body or "").strip()[:200]
        return self._send(sub, {"title": title, "body": body, "tag": "test"})

    # ---------- delivery ----------
    def _send(self, sub, payload):
        """Send one push. Returns True on success; drops subscriptions the push service rejects."""
        if not PUSH_AVAILABLE:
            return False
        try:
            webpush(
                subscription_info={"endpoint": sub["endpoint"], "keys": sub["keys"]},
                data=json.dumps(payload, ensure_ascii=False),
                vapid_private_key=self.vapid,
                vapid_claims={"sub": VAPID_SUBJECT},  # fresh dict: webpush() adds a per-endpoint "aud"
                ttl=PUSH_TTL_SECONDS,
                timeout=15,
                headers={"Urgency": "high"},
            )
            return True
        except WebPushException as e:
            status = e.response.status_code if e.response is not None else None
            if status in (404, 410):
                self.remove_subscription(sub["endpoint"])
                log(f"removed expired subscription ({_host(sub['endpoint'])}, HTTP {status})")
            else:
                log(f"push failed ({_host(sub['endpoint'])}, HTTP {status}): {e}")
            return False
        except Exception as e:  # network errors etc.
            log(f"push failed ({_host(sub['endpoint'])}): {e}")
            return False

    def _send_all(self, payload):
        with self.lock:
            subs = list(self.state["subscriptions"])
        ok = sum(self._send(s, payload) for s in subs)
        return ok, len(subs)

    # ---------- scheduler ----------
    def due_reminders(self, now_utc):
        """Reminders to send now; marks them as sent for today."""
        due = []
        with self.lock:
            for r in self.state["reminders"]:
                if not r.get("enabled"):
                    continue
                local, sched = scheduled_today(r, now_utc)
                late = (local - sched).total_seconds()
                today = local.date().isoformat()
                if js_weekday(local) in r["days"] and 0 <= late < CATCH_UP_MINUTES * 60 and r.get("lastSent") != today:
                    r["lastSent"] = today
                    due.append(dict(r))
            if due:
                self._save()
        return due

    def tick(self, now_utc=None):
        now_utc = now_utc or dt.datetime.now(dt.timezone.utc)
        for r in self.due_reminders(now_utc):
            ok, total = self._send_all({"title": r["title"], "body": r["body"], "tag": "reminder-" + r["id"]})
            log(f"sent reminder {r['id']} ({r['time']}) to {ok}/{total} device(s)")

    def start(self):
        def loop():
            while not self._stop.wait(CHECK_EVERY_SECONDS):
                try:
                    self.tick()
                except Exception as e:  # keep the scheduler alive
                    log(f"scheduler error: {e}")
        threading.Thread(target=loop, name="reminder-scheduler", daemon=True).start()
        log(f"scheduler running (time zone {SERVER_TZ}, push {'on' if PUSH_AVAILABLE else 'unavailable'})")

    def stop(self):
        self._stop.set()


def _host(url):
    return url.split("/")[2] if url.count("/") >= 2 else "?"
