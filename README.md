# Home Workout

A web app that guides three equipment-free workouts (A – Monday, B – Thursday, C – Saturday) with stick-figure animations. It has a rest timer between sets, logs reps per set, and keeps a history so you can compare with last time.

The interface is available in **English** and **Vietnamese**. Switch with the **EN / VI** button on the home screen or in **Settings → Language**. On first launch the app follows the browser language.

It can be **installed on your phone** like a normal app (works offline) and can send you **daily reminder notifications** that you write yourself, e.g. "Snack time" at 10:00 or "Smoothie" at 16:00.

No build step and no front-end libraries. The server is plain Python 3; only push notifications need one extra package (`pywebpush`).

## Run

```bash
cd home-workout
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt   # only needed for push notifications
.venv/bin/python serve.py
```

`python3 serve.py` also works without the virtualenv; the app runs normally, only notifications are unavailable.

The terminal prints two addresses:

- **This computer:** `http://localhost:8080`
- **Phone:** `http://<computer-IP>:8080`. The phone must be on the **same Wi-Fi** as the computer.

If you only use it on the computer, you can also open `index.html` directly in a browser without the server.

`serve.py` only serves the app's own files (`index.html`, `sw.js`, `manifest.webmanifest`, `css/`, `js/`, `fonts/`, `icons/`). Everything else (source files, `.git/`, directory listings) returns 404.

The reminder API (`/api/...`) is only on the main port. `--public-port 8081` adds a **static-only** copy on `127.0.0.1:8081` with no API; that is the port to expose publicly, so strangers can't edit your reminders or send notifications.

### Can't open it on the phone?

- Check that the phone and computer are on the same Wi-Fi.
- Open port 8080 in the firewall:
  - Ubuntu: `sudo ufw allow 8080/tcp`
  - Windows: on first run, choose **Allow access** when Windows asks.
  - macOS: choose **Allow** when asked about Python.
- Use another port if 8080 is taken: `python3 serve.py 9000`

### Run as a service (Linux, systemd user unit)

Runs at boot without logging in (requires lingering: `loginctl enable-linger $USER`).

```ini
# ~/.config/systemd/user/home-workout.service
[Unit]
Description=Home Workout web app
After=network-online.target

[Service]
WorkingDirectory=%h/Works/home-workout
ExecStart=%h/Works/home-workout/.venv/bin/python %h/Works/home-workout/serve.py 8080 --public-port 8081
Environment=PYTHONUNBUFFERED=1
Restart=always
RestartSec=3

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user enable --now home-workout
systemctl --user status home-workout       # status
journalctl --user -u home-workout -f       # logs
```

### Access from other networks (Tailscale)

- **Inside your tailnet (HTTPS):** `sudo tailscale serve --bg 8080` → `https://<machine>.<tailnet>.ts.net/`
- **Public internet (Funnel)**, static-only port, mounted on a sub-path so other services on the same port are untouched:

  ```bash
  sudo tailscale funnel --bg --https=8443 --set-path=/home-workout http://127.0.0.1:8081
  # remove it again:
  sudo tailscale funnel --https=8443 --set-path=/home-workout off
  ```

  The app works on a sub-path because it only uses relative URLs; `index.html` adds the trailing `/` if it is missing.

## Install on your phone

Installing needs **HTTPS**, so open the app through the Tailscale address (`https://<machine>.<tailnet>.ts.net/`), not the LAN IP.

- **iPhone (Safari, iOS 16.4+):** Share → **Add to Home Screen**.
- **Android (Chrome):** Settings → **Install app**, or the browser menu → **Install app**.

The installed app keeps working offline (a service worker caches it). It updates itself the next time it is opened online.

## Reminders (push notifications)

Settings → **Reminders**:

1. **Turn on notifications** for this device (on iPhone this only works in the installed app, opened from the Home Screen).
2. **Send test** to check it arrives.
3. **+ Add reminder**: time, title, optional message and the days to repeat on.

Reminders are stored on the server and sent to every device that turned notifications on, so they arrive even when the app is closed. The server checks every 15 seconds and still sends a reminder up to 5 minutes late if it was briefly down. Each reminder keeps the time zone of the device that saved it.

Server data lives outside the project in `~/.local/share/home-workout/` (`state.json` for reminders and subscribed devices, `vapid_private.pem` for the push signing key; override with `HOME_WORKOUT_DATA`). Push services may ask for a contact; set `HOME_WORKOUT_VAPID_SUBJECT=mailto:you@example.com` in the service if you want one.

## How to use

1. Pick session A, B or C (the app preselects one based on today's date).
2. Tap an exercise to see its animation, technique tips and a **Watch tutorials on YouTube** button.
3. Tap **Start**. For each set: watch the animation, do the set, adjust the count with − / + and tap **Done set**.
4. The app counts down the rest, beeps in the last 3 seconds and vibrates (Android).
5. Timed holds (plank, hollow body, side plank): tap **Start hold**. Side plank times both sides automatically with a 5-second switch.
6. If you leave mid-workout, your progress is kept and the home screen shows a **Resume** button.

In the animation, **solid** limbs are the near side and **faded** limbs the far side. Face-down exercises (Y-T-W, reverse snow angel, prone lat pulldown) are drawn **from above**; a faded shadow means the arms are lifted off the floor. The **0.5×** button slows the animation down.

## Data

- History and settings are stored in the browser (`localStorage`). Computer and phone keep **separate** copies.
- **Settings → Download backup / Import backup** moves history between devices.
- Clearing browser data deletes the history, so download a backup now and then.

## Notes

- **Keep screen on:** browsers only allow this on `localhost` or `https`. When opening via a LAN IP on the phone, temporarily raise the phone's screen timeout (or use the Tailscale HTTPS address).
- **Sound on iPhone:** flip the silent switch off to hear the beeps.

## Project layout

| File | Contents |
|---|---|
| `js/program.js` | The 3 sessions: which exercises, sets, reps/seconds |
| `js/exercises.js` | Animation key poses and English coaching text for each exercise |
| `js/locales/en.js` | English UI text (default and fallback) |
| `js/locales/vi.js` | Vietnamese UI text and exercise translations |
| `js/figure.js` | Stick-figure renderer and motion interpolation |
| `js/app.js` | Screens, timers, history, language switching, reminders UI |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installable app: offline cache, push notifications, icons |
| `serve.py` | Static file server + reminder API |
| `reminders.py` | Reminder storage, scheduler and Web Push delivery |
| `css/style.css` | Black/white + lime `#ceff65` theme (switches to dark mode with the OS). Colours are in `:root` at the top |
| `fonts/` | Oswald (headings) and Be Vietnam Pro (body), self-hosted so the app works offline (SIL OFL) |

Example: change Session A from 3 to 4 sets of Bulgarian split squats in `js/program.js`:

```js
r('bulgarian', 4, 8, 15, 'perLeg'),
```

### Adding or editing text

- UI strings: add the key to `ui` in **both** `js/locales/en.js` and `js/locales/vi.js`, then use `t('key')` in `js/app.js`. Missing keys fall back to English.
- Exercise text: English lives in `js/exercises.js`; translations go under `exercises.<id>` in the locale file (`alias`, `steps` as `[label, holdLabel]` per step in order, `cues`, `note`, `props`).
- A new language: copy `js/locales/vi.js` to `js/locales/<code>.js`, translate it, and add a `<script>` tag for it in `index.html` before `js/app.js`.
