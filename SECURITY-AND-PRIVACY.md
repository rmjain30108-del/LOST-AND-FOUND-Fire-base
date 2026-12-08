# Security and privacy notes

- Firebase Authentication protects access to the workspace.
- Full name, division, roll number, student ID and email are stored under `users/{uid}`. Firestore rules restrict profile access to the authenticated owner.
- Public report documents contain listing details and the reporter's display name. They do not contain email, student ID, roll number or raw characteristic values.
- The seven characteristic answers are stored in `reportDetails/{reportId}`. Firestore rules allow only the report owner to read those answers. The matching Cloud Function reads them server-side using the Admin SDK.
- Match notifications are readable only by the owner of the Lost report. Client-side notification creation is denied; only the Cloud Function's Admin SDK creates them. The owner can update only the read flag.
- Claim requests are readable by the claimant and the report owner.
- Deploy the supplied Firestore rules before using the app. Never use open rules such as `allow read, write: if true`.
- The Firebase Web App configuration in `js/firebase-config.js` is intended for browser use. Never put a service-account JSON file, private key, password or billing credential in the website repository.
- The app has not undergone a formal security audit. Before campus-wide use, ask the college IT administrator to review access policies, privacy, retention, moderation, consent and applicable institutional requirements.
- Matching only identifies a possible match; it does not prove ownership. Verify a claimant before handing over an item.
