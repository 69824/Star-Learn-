# STAR LEARN — Stage 2: Student registration and login

## Files
- `register.html` — student registration page
- `login.html` — Student ID login page
- `auth.css` — shared responsive styling
- `firebase-config.js` — Firebase project configuration (placeholders)
- `auth.js` — Firebase Authentication and Firestore account logic
- `firestore.rules` — starter security rules

## Important setup
1. Create a NEW Firebase project named `star-learn` (do not reuse JÀNGORA).
2. In Firebase Console, enable Authentication → Sign-in method → Email/Password.
3. Create a Firestore database.
4. Register a Web App in the Firebase project and copy its config into `firebase-config.js`.
5. Publish the rules in `firestore.rules` in Firestore → Rules.
6. Serve the files from a local web server for testing. ES modules and Firebase imports may not work by opening the HTML files directly with `file://`.

## Student login design
Students enter a Student ID and password. Firebase Authentication uses a generated internal email address behind the scenes; students do not need personal email addresses.

## Security and launch notes
- Never put Firebase Admin SDK credentials or service-account keys in these files.
- Admin privileges must be assigned securely using Firebase Admin SDK in a trusted server environment, not from browser JavaScript.
- Payment approval must only be performed by a trusted admin process. Students cannot edit their payment status or subscription status under the supplied Firestore rules.
- This is a development starter, not production-ready until Firebase is configured, security rules are deployed and tested, password recovery and admin provisioning are completed.
