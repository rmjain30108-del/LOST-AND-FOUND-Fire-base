# CampusFound — Characteristic matching

## Report input

Both Lost and Found reports use these seven fields:

1. Colour
2. Brand
3. Model / product type
4. Material
5. Size / dimensions
6. Distinctive visible feature
7. Included accessory / contents

A report must include at least five fields. A possible match requires at least four field values to match after lowercasing and removing punctuation/spacing, and both reports must use the same category.

## Privacy-aware matching design

The public `reports` document does not contain the raw characteristic values. They are stored in `reportDetails/{reportId}`, which Firestore rules allow only the report owner to read. The matching Cloud Function uses the Admin SDK to read the private details and compare them server-side.

When a match is found, the Cloud Function writes a notification to `notifications/{lostReportId_foundReportId}` for the owner of the Lost report. The notification contains the found item name, finder name, found location, and match count. It does not contain the raw characteristic values.

## Delivery

The browser listens to the signed-in user's notification query using Firestore `onSnapshot`, so notifications arrive in the app in real time while the website is open. This package does not configure Firebase Cloud Messaging for notifications while the website is closed.

The Cloud Function requires Firebase Blaze billing to deploy. Review `SETUP-FIREBASE.md` before attempting deployment.
