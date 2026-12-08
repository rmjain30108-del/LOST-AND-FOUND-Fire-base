# GitHub Pages deployment

1. Make sure `index.html` is in the repository root.
2. Push the frontend files and the `js`, `css`, `assets` folders to the public `main` branch.
3. In GitHub, open **Settings → Pages**.
4. Select **Deploy from a branch**, then `main` and `/(root)`.
5. In Firebase Authentication → Settings → Authorized domains, add the GitHub Pages hostname (for the current site: `rmjain30108-del.github.io`). Do not include the repository path.
6. Replace the placeholder Firebase values in `js/firebase-config.js` with the configuration from your own Firebase Web App.
7. Follow `SETUP-FIREBASE.md` to deploy the Firestore rules and matching function.

The GitHub Pages site hosts only the static frontend. Firebase Authentication and Firestore are the live services. The matching function runs separately in Firebase Cloud Functions.

**Billing note:** Deploying the Cloud Function requires the Firebase Blaze pay-as-you-go plan. Do not upgrade or add a payment method without approval from the project owner/guardian/college IT administrator. Without the function, Firebase sign-in and shared listings can operate, but secure automatic matching notifications are not active.

Official GitHub guide: https://docs.github.com/en/pages
