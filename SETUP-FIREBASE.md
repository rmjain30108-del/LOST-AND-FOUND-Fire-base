# CampusFound Firebase setup

This build uses Firebase Authentication + Cloud Firestore. A Firebase Cloud Function performs characteristic matching securely on the server.

## A. Create the Firebase project

1. Open https://console.firebase.google.com/ and create/select the project that will own CampusFound.
2. Add a **Web app** (`</>`). Give it a name such as `CampusFound Web`.
3. Copy the web configuration shown by Firebase.
4. Open `js/firebase-config.js` and replace the placeholder values for `apiKey`, `authDomain`, `projectId`, and `appId` with your project's values. Do not put a service-account key or private key in this file.

The Firebase web config and web API key are client identifiers, not server secrets. Security must come from Authentication and the Firestore rules in this project.

## B. Enable email/password authentication

1. In Firebase Console, open **Authentication → Sign-in method** (or **Sign-in providers**).
2. Enable **Email/Password** and save.
3. Open **Authentication → Settings → Authorized domains**.
4. Add `localhost` for local testing and `rmjain30108-del.github.io` for the current GitHub Pages website. If your repository or GitHub username changes, add the hostname of the new Pages site.

CampusFound uses email/password sign-in, account creation and password reset. After the first sign-in, a student profile form asks for full name, division, roll number and student ID.

## C. Create Firestore

1. Open **Firestore Database → Create database**.
2. Choose **Production mode**.
3. For an India-hosted project, `asia-south1` (Mumbai) is a suitable location for the Cloud Function included here. Choose the Firestore location carefully; the database location cannot be changed later.
4. From the project root, deploy the supplied rules:

```powershell
firebase deploy --only firestore:rules
```

The rules are in `firestore.rules`. They ensure:

- a signed-in user can read campus listing summaries;
- only the owner can update their report;
- the student profile and raw report characteristics are private to their owner;
- only the matching Cloud Function creates match notifications;
- a notification can be read and marked as read only by the lost-report owner;
- claim requests can be read by the claimant and the report owner.

## D. Set up the Firebase CLI and Cloud Function

The server-side matching function reads the raw characteristic values from private `reportDetails` documents. It compares the seven fields and writes a Firestore notification when four or more values match. The values are not exposed in public report documents.

1. Install Node.js 22 on your development computer.
2. Open PowerShell in the project root (the folder containing `firebase.json`).
3. Install the Firebase CLI and sign in:

```powershell
npm install -g firebase-tools
firebase login
```

4. Link this folder to your Firebase project:

```powershell
firebase use --add
```

Choose your CampusFound project and make it the default project. This creates a local `.firebaserc` file; do not commit a different project's ID accidentally.

5. Install the function dependencies:

```powershell
cd functions
npm install
cd ..
```

6. Deploy the Firestore rules and server-side matching function:

```powershell
firebase deploy --only firestore:rules,functions
```

The function is named `matchCampusReport` and runs in `asia-south1`.

### Billing notice — read before deploying Functions

Firebase currently requires the **Blaze pay-as-you-go plan** to deploy Cloud Functions. Cloud Functions may incur charges depending on usage. Do not add a payment method or change the project's billing plan by yourself. Ask the Firebase project owner, a parent/guardian, or your college's IT administrator to review and approve the billing requirement first. The Firebase Authentication and Firestore portions can be configured and tested separately before the function is deployed. Firebase's official pricing and Functions FAQ explain this requirement:

- https://firebase.google.com/docs/functions/faq-and-troubleshooting
- https://firebase.google.com/docs/projects/billing/firebase-pricing-plans

If you do not have an approved billing-enabled project, do not deploy the Cloud Function. In that case, reports can sync through Firestore, but automatic secure cross-account matching notifications will not be generated yet.

## E. Run locally

From the project root, run:

```powershell
python -m http.server 5500
```

Open http://localhost:5500. Do not open `index.html` directly with a `file://` URL because browser ES modules and Firebase imports need an HTTP(S) origin.

## F. Publish the frontend on GitHub Pages

1. Commit and push the project files, including `js/firebase-config.js` (with your web config), `firestore.rules`, `firebase.json`, and the `functions` folder.
2. In GitHub, open **Settings → Pages** and confirm `main` / `/(root)`.
3. In Firebase Authentication authorized domains, add the GitHub Pages hostname (host only; do not add the `/CampusFound-` path).
4. Open your GitHub Pages URL and test with two different student accounts in two separate browser profiles.

GitHub Pages serves the frontend only. Authentication, database rules and Cloud Functions run in Firebase.

## G. Test the cross-account matching flow

1. Create Student A's account and complete the profile.
2. In a separate browser profile, create Student B's account and complete the profile.
3. Student A publishes a Lost report and fills at least 5 of the 7 characteristics.
4. Student B publishes a Found report in the same category and enters at least 4 matching values (both forms still require at least 5 fields).
5. The Cloud Function compares the private details and writes a notification to Student A's account when 4+ fields match.
6. Student A sees the new notification in the bell panel while signed in and the site is open.

Notifications are real-time in-app notifications while the website is open. Push notifications while the site is closed are not enabled in this package; that needs an additional Firebase Cloud Messaging service-worker and sender setup.

## Data model

- `users/{uid}` — private student profile (including student ID).
- `reports/{reportId}` — campus-visible listing summary; does not contain the characteristic answers.
- `reportDetails/{reportId}` — raw 5–7 characteristics; readable only by the report owner and server Admin SDK.
- `notifications/{lostId_foundId}` — private match notification for the owner of the Lost report.
- `claims/{claimId}` — claim request visible to the claimant and report owner.

Do not place private keys, service-account JSON files, passwords or billing credentials in the website repository.
