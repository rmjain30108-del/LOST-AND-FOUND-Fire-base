# Deployment guide

CampusFound uses a static frontend plus Firebase services.

## Frontend

1. Ensure `index.html` is at the repository root.
2. Push `index.html`, `css`, `js`, `assets`, `firestore.rules`, `firebase.json` and the `functions` directory to the public `main` branch.
3. In GitHub, open **Settings → Pages**.
4. Select **Deploy from a branch**, then `main` and `/(root)`.

## Firebase services

1. Add your Firebase Web App values to `js/firebase-config.js`.
2. Enable Email/Password under Firebase Authentication.
3. Create a Firestore database.
4. Add the GitHub Pages hostname under Authentication → Settings → Authorized domains. Do not include the repository path.
5. Follow `SETUP-FIREBASE.md` to deploy `firestore.rules` and the `matchCampusReport` Cloud Function.

GitHub Pages hosts only the frontend. Firebase Authentication, Firestore and the Cloud Function operate separately.

**Billing and safety:** Cloud Functions deployment requires the Firebase Blaze pay-as-you-go plan. Do not add billing details or change plans yourself. Ask the Firebase project owner, a parent/guardian, or the college IT administrator to review and approve this first. Without the function, login and shared Firestore listings may work, but secure automatic cross-account matching notifications will not be created.

Official guides:
- Firebase web setup: https://firebase.google.com/docs/web/setup
- Firebase Authentication: https://firebase.google.com/docs/auth/web/password-auth
- Firestore rules: https://firebase.google.com/docs/firestore/security/get-started
- Cloud Functions: https://firebase.google.com/docs/functions/get-started
- GitHub Pages: https://docs.github.com/en/pages
