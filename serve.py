#!/usr/bin/env python3
"""Serve the Home Workout web app so phones on the same network can open it.

Usage:
    python3 serve.py                      # app + reminder API on port 8080
    python3 serve.py 9000                 # pick another port
    python3 serve.py --public-port 8081   # also serve a static-only copy on 127.0.0.1:8081

Only the app's own files are served (index.html, sw.js, manifest, css/, js/, fonts/, icons/).
Everything else (source files, .git/, ...) and directory listings are blocked.

The reminder API (/api/...) is available on the main port only. The optional public port
serves static files and no API, so it is the one to expose to the internet
(e.g. through Tailscale Funnel) without letting strangers edit reminders or send pushes.
"""
import argparse
import functools
import http.server
import json
import os
import posixpath
import socket
import threading
import urllib.parse

import reminders

ROOT = os.path.dirname(os.path.abspath(__file__))

ALLOWED_FILES = {"/index.html", "/sw.js", "/manifest.webmanifest"}
ALLOWED_DIRS = ("/css/", "/js/", "/fonts/", "/icons/")
MAX_BODY = 64 * 1024


def lan_ip():
    """Return this machine's LAN IP (no data is actually sent)."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def url_path(raw_path):
    return urllib.parse.unquote(urllib.parse.urlsplit(raw_path).path)


def is_allowed(raw_path):
    """Allow only the app's files; block directories, dotfiles and odd paths."""
    path = url_path(raw_path)
    if path == "/":
        return True
    norm = posixpath.normpath(path)
    if norm != path or "\\" in path or "\x00" in path:
        return False  # contains ../, //, or odd characters
    if any(part.startswith(".") for part in path.split("/") if part):
        return False
    if path in ALLOWED_FILES:
        return True
    return path.startswith(ALLOWED_DIRS) and not path.endswith("/")


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".webmanifest": "application/manifest+json",
        ".woff2": "font/woff2",
    }

    # ---------- static files ----------
    def send_head(self):
        if not is_allowed(self.path):
            self.send_error(404, "Not Found")
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404, "Not Found")
        return None

    def end_headers(self):
        # always fetch the latest version after you edit a file
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass  # keep the output quiet: no per-request logging

    # ---------- API ----------
    @property
    def api(self):
        return getattr(self.server, "reminder_service", None)

    def do_GET(self):
        if url_path(self.path).startswith("/api/"):
            return self.handle_api("GET")
        return super().do_GET()

    def do_POST(self):
        return self.handle_api("POST")

    def do_PUT(self):
        return self.handle_api("PUT")

    def send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        # Requiring a JSON content type means other websites cannot post here from the
        # user's browser without a CORS preflight, which this server never approves.
        if self.headers.get_content_type() != "application/json":
            raise ValueError("expected application/json")
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_BODY:
            raise ValueError("bad body size")
        return json.loads(self.rfile.read(length))

    def origin_ok(self):
        origin = self.headers.get("Origin")
        if not origin:
            return True
        host = self.headers.get("X-Forwarded-Host") or self.headers.get("Host") or ""
        return urllib.parse.urlsplit(origin).netloc == host

    def handle_api(self, method):
        svc = self.api
        path = url_path(self.path)
        if svc is None or not path.startswith("/api/"):
            return self.send_json(404, {"error": "not found"})
        if method != "GET" and not self.origin_ok():
            return self.send_json(403, {"error": "cross-origin request refused"})
        try:
            route = (method, path)
            if route == ("GET", "/api/status"):
                return self.send_json(200, svc.status())
            if route == ("GET", "/api/reminders"):
                return self.send_json(200, {"reminders": svc.list_reminders()})
            if route == ("PUT", "/api/reminders"):
                data = self.read_json()
                return self.send_json(200, {"reminders": svc.replace_reminders(data.get("reminders"))})
            if route == ("POST", "/api/subscriptions"):
                svc.add_subscription(self.read_json().get("subscription"))
                return self.send_json(200, {"ok": True})
            if route == ("POST", "/api/subscriptions/delete"):
                return self.send_json(200, {"ok": svc.remove_subscription(self.read_json().get("endpoint"))})
            if route == ("POST", "/api/subscriptions/check"):
                return self.send_json(200, {"subscribed": svc.is_subscribed(self.read_json().get("endpoint"))})
            if route == ("POST", "/api/test"):
                data = self.read_json()
                ok = svc.send_test(data.get("endpoint"), data.get("title"), data.get("body"))
                return self.send_json(200 if ok else 502, {"ok": ok})
            return self.send_json(404, {"error": "not found"})
        except (ValueError, TypeError, json.JSONDecodeError) as e:
            return self.send_json(400, {"error": str(e)})


def make_server(host, port, service):
    handler = functools.partial(Handler, directory=ROOT)
    httpd = http.server.ThreadingHTTPServer((host, port), handler)
    httpd.reminder_service = service
    return httpd


def main():
    ap = argparse.ArgumentParser(description="Serve the Home Workout web app.")
    ap.add_argument("port", nargs="?", type=int, default=8080, help="main port (app + reminder API), default 8080")
    ap.add_argument("--host", default="0.0.0.0", help="address for the main port, default 0.0.0.0 (whole LAN)")
    ap.add_argument("--public-port", type=int, help="also serve a static-only copy (no API) on 127.0.0.1:PORT")
    args = ap.parse_args()

    service = reminders.ReminderService()
    service.start()
    servers = [make_server(args.host, args.port, service)]
    if args.public_port:
        servers.append(make_server("127.0.0.1", args.public_port, None))

    print("Home Workout is running:")
    print(f"  On this computer:          http://localhost:{args.port}")
    print(f"  On your phone (same Wi-Fi): http://{lan_ip()}:{args.port}")
    if args.public_port:
        print(f"  Static-only (for Funnel):  http://127.0.0.1:{args.public_port}")
    print(f"  Data folder: {reminders.DATA_DIR}")
    print("Press Ctrl+C to stop.", flush=True)

    for s in servers[1:]:
        threading.Thread(target=s.serve_forever, daemon=True).start()
    try:
        servers[0].serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        service.stop()
        for s in servers:
            s.server_close()


if __name__ == "__main__":
    main()
