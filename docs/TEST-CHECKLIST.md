# Manual testing checklist

## Firebase configuration
- [ ] Replace placeholders in `js/firebase-config.js` with the Firebase Web App configuration.
- [ ] Enable Email/Password Authentication.
- [ ] Add localhost and the GitHub Pages hostname to Authorized domains.
- [ ] Create Firestore and deploy `firestore.rules`.
- [ ] Deploy `functions/matchCampusReport` after the project owner has approved the billing requirement.

## Authentication and profile
- [ ] Create a student account with email/password.
- [ ] Confirm first sign-in asks for full name, division, roll number and student ID.
- [ ] Refresh and confirm a complete profile returns to the dashboard.
- [ ] Sign out and sign back in.
- [ ] Test password reset.
- [ ] Use a second browser profile to create a second student account.

## Listings and shared data
- [ ] Submit a Lost report with 5 characteristics and confirm the form rejects fewer than 5.
- [ ] Submit a Found report with 5 characteristics.
- [ ] Confirm reports appear in Browse for both signed-in accounts without a manual refresh.
- [ ] Confirm student ID, email, roll number and raw characteristic answers are not shown in public listing details.
- [ ] Search and filter listings.
- [ ] Mark an owned report as returned and confirm the update syncs.

## Matching and notifications
- [ ] Submit opposite report types in the same category with 4 matching values; confirm a private notification is created for the Lost report owner.
- [ ] Confirm notification includes found item title, finder name, location and match count.
- [ ] Confirm notification does not reveal the raw characteristic values.
- [ ] Confirm only 3 matching values does not create a notification.
- [ ] Confirm a different category does not create a notification.
- [ ] Confirm two reports from the same account do not notify that account about its own report pair.
- [ ] Confirm new in-app notifications appear in real time while the owner is signed in and the page is open.

## Claims and privacy
- [ ] Submit a claim from the second account.
- [ ] Confirm only the report owner can review that report's claims.
- [ ] Confirm the claimant can see their own claim record only through allowed flows.
- [ ] Confirm student profiles and raw report details cannot be read by a different account.
- [ ] Review Firestore Rules in the Firebase Rules simulator or Emulator Suite before public use.

## Responsive and deployment checks
- [ ] Check desktop and mobile layouts.
- [ ] Confirm the deployed GitHub Pages site uses HTTPS and is listed as an Authorized domain.
- [ ] Confirm the Cloud Function is deployed to the same/nearby region as Firestore.
- [ ] Note: push notifications while the site is closed are not configured; this build provides live in-app notifications while signed in and the page is open.
