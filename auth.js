
import { auth, db, studentLoginEmail } from "./firebase-config.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const message = document.querySelector("[data-message]");

function showMessage(text, type = "info") {
  if (!message) return;
  message.textContent = text;
  message.className = `message ${type}`;
  message.hidden = false;
}

// =====================================
// STUDENT REGISTRATION
// =====================================

const registerForm = document.querySelector("#registerForm");

if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const submit = registerForm.querySelector('button[type="submit"]');
    submit.disabled = true;

    try {
      const fullName = document.querySelector("#fullName").value.trim();
      const studentId = document.querySelector("#studentId").value.trim().toUpperCase();
      const grade = document.querySelector("#grade").value;
      const parentPhone = document.querySelector("#parentPhone").value.trim();
      const password = document.querySelector("#password").value;
      const confirmPassword = document.querySelector("#confirmPassword").value;

      if (password.length < 8) {
        throw new Error("Please use a password with at least 8 characters.");
      }

      if (password !== confirmPassword) {
        throw new Error("The passwords do not match.");
      }

      if (!/^[A-Z0-9-]{4,20}$/.test(studentId)) {
        throw new Error("Use 4–20 letters, numbers or hyphens for the Student ID.");
      }

      const credential = await createUserWithEmailAndPassword(
        auth,
        studentLoginEmail(studentId),
        password
      );

      await setDoc(doc(db, "students", credential.user.uid), {
        studentId,
        fullName,
        grade,
        parentPhone,
        role: "student",
        paymentStatus: "unpaid",
        subscriptionStatus: "inactive",
        createdAt: serverTimestamp()
      });

      showMessage(
        "Account created successfully! Your Student ID is " +
        studentId +
        ". Please sign in to continue to your subscription payment.",
        "success"
      );

      registerForm.reset();
      await signOut(auth);

    } catch (error) {
      const friendly =
        error.code === "auth/email-already-in-use"
          ? "That Student ID is already registered. Please sign in instead."
          : error.code === "auth/weak-password"
          ? "Your password is too weak. Use at least 8 characters."
          : error.message || "Registration could not be completed. Please try again.";

      showMessage(friendly, "error");

    } finally {
      submit.disabled = false;
    }
  });
}

// =====================================
// STUDENT LOGIN
// =====================================

const loginForm = document.querySelector("#loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const submit = loginForm.querySelector('button[type="submit"]');
    submit.disabled = true;

    try {
      const studentId = document.querySelector("#loginStudentId").value.trim().toUpperCase();
      const password = document.querySelector("#loginPassword").value;

      const credential = await signInWithEmailAndPassword(
        auth,
        studentLoginEmail(studentId),
        password
      );

      const profileSnap = await getDoc(
        doc(db, "students", credential.user.uid)
      );

      if (!profileSnap.exists()) {
        await signOut(auth);
        throw new Error("Your student profile could not be found. Please contact STAR LEARN support.");
      }

      const profile = profileSnap.data();

      if (profile.role !== "student") {
        await signOut(auth);
        throw new Error("This login is for student accounts only.");
      }

      // Inactive or unpaid students go to payment.
      if (
        profile.paymentStatus !== "approved" ||
        profile.subscriptionStatus !== "active"
      ) {
        window.location.href = "payment.html";
        return;
      }

      // Active students go to the dashboard.
      window.location.href = "student-dashboard.html";

    } catch (error) {
      const friendly =
        error.code === "auth/invalid-credential" ||
        error.code === "auth/user-not-found"
          ? "Student ID or password is incorrect."
          : error.message || "Login could not be completed. Please try again.";

      showMessage(friendly, "error");

    } finally {
      submit.disabled = false;
    }
  });
}
