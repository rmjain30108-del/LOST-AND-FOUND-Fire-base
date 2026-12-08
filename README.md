# CampusFound — Campus Lost & Found

CampusFound is a responsive campus lost-and-found web application. It uses Firebase Authentication for student accounts and Cloud Firestore for shared item listings, claim requests and live in-app notifications.

## Features

- Email/password sign-up, sign-in and password reset.
- First-login student profile: full name, division, roll number and student ID.
- Private student profile document; student ID and academic identifiers are not placed in public listings.
- Report a lost item or a found item.
- Both report types require 5–7 characteristics from the same seven fields: colour, brand, model/product type, material, size, distinctive visible feature, and accessory/contents.
- Public listings update in real time using Firestore listeners.
- Server-side possible-match detection: a Firebase Cloud Function compares private characteristic fields when four or more exact normalized values match in the same category.
- Match notifications are saved to the lost-item owner's private notification collection and synced in real time while the site is open.
- Notifications identify the found report, finder name, location and number of matching fields, without showing the raw characteristic values.
- Claim requests are stored separately and can be reviewed by the owner of the report.
- Mark an item as returned.
- Responsive desktop and mobile layout.

## Important setup note

This repository is Firebase-ready but is **not connected to your Firebase project until you add your own web configuration** in `js/firebase-config.js`, enable Email/Password Authentication, create Firestore, and deploy the included rules.

The automatic secure matching function is in `functions/`. Cloud Functions deployment requires the Firebase Blaze billing plan. Review `SETUP-FIREBASE.md` and have the project owner/guardian/college IT administrator approve this before deploying. Without the function, Authentication and shared Firestore listings can work, but automatic server-side match notifications will not be generated.

## Run locally

Do not open the HTML file directly using `file://`. Run a local HTTP server from this folder:

```powershell
python -m http.server 5500
```

Then visit `http://localhost:5500`.

## Main project structure

```text
CampusFound/
├── index.html
├── css/styles.css
├── js/
│   ├── app.js
│   ├── firebase-client.js
│   └── firebase-config.js
├── functions/
│   ├── index.js
│   ├── matching.js
│   └── package.json
├── tests/matching.test.js
├── firestore.rules
├── firebase.json
├── SETUP-FIREBASE.md
└── README.md
```

## GitHub Pages

The frontend can be hosted on GitHub Pages. Firebase runs separately and the Pages domain must be added to Firebase Authentication's authorized domains. See `GITHUB-PAGES-DEPLOYMENT.md` and `SETUP-FIREBASE.md`.

## Official references

- Firebase web setup: https://firebase.google.com/docs/web/setup
- Firebase email/password Authentication: https://firebase.google.com/docs/auth/web/password-auth
- Firestore security rules: https://firebase.google.com/docs/firestore/security/get-started
- Cloud Functions: https://firebase.google.com/docs/functions/get-started
