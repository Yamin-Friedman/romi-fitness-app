# האימונים של רומי

A small Hebrew workout planner and log for two people, with the cats Mika and Elphie.
Web app (installable to the home screen) on GitHub Pages, data and sign-in in Firebase,
push reminders sent by a scheduled GitHub Actions job.

- `index.html`: the app. Built by `src/build.py` from the original Claude artifact page plus `src/notify-ui.js`.
- `shim.js`: sign-in screen and the Firebase layer (Firestore, auth, push token).
- `sw.js`: service worker that shows notifications.
- `config.js`: public Firebase web config + VAPID key.
- `scripts/notify.mjs`: decides and sends notifications (tests: `node scripts/test-plan.mjs`).
- `.github/workflows/notify.yml`: runs it every 10 minutes. Needs the `FIREBASE_SERVICE_ACCOUNT` secret.
- `firestore.rules.example`: access rules; the real ones (with the two emails) live only in the Firebase console.

No workout data is stored in this repo.
