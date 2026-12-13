// STAR LEARN Firebase setup
// Replace the placeholder values with the config from your NEW STAR LEARN Firebase project.
// Do not reuse the old JÀNGORA project.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCB7IowQKvrHB1qXoVrhQRX0pg0zZ4j2Jw",
  authDomain: "star-preparatory-lower-quiz.firebaseapp.com",
  projectId: "star-preparatory-lower-quiz",
  storageBucket: "star-preparatory-lower-quiz.firebasestorage.app",
  messagingSenderId: "296406888843",
  appId: "1:296406888843:web:d72925f23ce6a7070c3f8e"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Firebase Auth requires an email address. We generate a private internal
// address from the student's ID, so students still log in with their Student ID.
export function studentLoginEmail(studentId) {
  return `${studentId.trim().toLowerCase()}@students.starlearn.invalid`;
}
