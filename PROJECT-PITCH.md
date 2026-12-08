# CampusFound — project pitch

CampusFound is a shared campus lost-and-found application. Students sign in with email and password, complete a private academic profile, and publish Lost or Found reports.

Each report includes at least five of seven structured characteristics. A secure Firebase Cloud Function compares the private characteristics of Lost and Found reports in the same category. When at least four fields match, the owner of the Lost report receives a private in-app notification identifying the found item, finder display name and found location.

CampusFound uses Firebase Authentication for accounts, Cloud Firestore for shared live data, Firestore Security Rules for data access, and Cloud Functions for server-side matching. A possible match is not proof of ownership; claims must be verified before an item is handed over.
