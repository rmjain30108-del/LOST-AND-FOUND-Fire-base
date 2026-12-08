# Project overview — CampusFound

## Problem
Students and staff may not know where to report or search for items lost around campus. Informal messages and asking several departments can make recovery difficult.

## Solution
CampusFound is a responsive campus lost-and-found web application with email/password accounts, private student profiles, shared item reports, claim requests and real-time in-app match notifications.

## Live architecture
- **Frontend:** HTML, CSS and JavaScript, published as a static site through GitHub Pages.
- **Identity:** Firebase Authentication (email/password).
- **Shared records:** Cloud Firestore listeners keep report listings and each signed-in user's notifications up to date.
- **Private student profile:** `users/{uid}` stores name, division, roll number, student ID and email. Firestore rules restrict this document to its owner.
- **Private match details:** the seven submitted characteristic answers are stored in `reportDetails/{reportId}`. The owner can read their own record; the client cannot list the collection.
- **Matching:** a Firebase Cloud Function compares opposite report types in the same category. Four or more equal normalized characteristics produce a private notification for the owner of the Lost report.

## Matching rules
Each Lost and Found report must include at least 5 and no more than 7 of the same seven fields: colour, brand, model/product type, material, size, distinctive visible feature, and accessories/contents. Matching ignores case, spaces and punctuation. A match is a suggestion, not proof of ownership.

## Deployment state
The code package is Firebase-ready, but it is not connected to a Firebase project until the owner adds the Web App configuration, enables Email/Password Authentication, creates Firestore, deploys the supplied rules and deploys the matching Cloud Function. The Cloud Function requires a billing-enabled Firebase plan. Review `SETUP-FIREBASE.md` with the project owner/guardian/college IT administrator before enabling billing.

## Notification scope
Firestore `onSnapshot` listeners deliver in-app updates while the student is signed in and the site is open. Push notifications while the website is closed are not configured in this package.
