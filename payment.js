
import { auth, db } from "./firebase-config.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  doc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const form = document.querySelector("#paymentForm");
const studentIdInput = document.querySelector("#studentId");
const transactionInput = document.querySelector("#transactionId");
const submitButton = document.querySelector("#submitPayment");
const message = document.querySelector("#paymentMessage");

let currentStudent = null;

function showMessage(text, color = "red") {
  message.textContent = text;
  message.style.color = color;
}

function setFormEnabled(enabled) {
  studentIdInput.disabled = !enabled;
  transactionInput.disabled = !enabled;
  submitButton.disabled = !enabled;
}

setFormEnabled(false);

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    currentStudent = null;
    showMessage("Please sign in to your STAR LEARN account before making a payment.");
    setFormEnabled(false);
    return;
  }

  try {
    const profileSnap = await getDoc(doc(db, "students", user.uid));

    if (!profileSnap.exists()) {
      throw new Error("Student profile not found.");
    }

    const profile = profileSnap.data();

    if (profile.role !== "student") {
      throw new Error("This page is for student accounts only.");
    }

    currentStudent = {
      uid: user.uid,
      studentId: profile.studentId
    };

    studentIdInput.value = profile.studentId;
    studentIdInput.readOnly = true;

    showMessage("Welcome, " + profile.fullName + ". You can submit your Wave payment reference.", "green");
    setFormEnabled(true);

  } catch (error) {
    showMessage(error.message || "Unable to load your student account.");
    setFormEnabled(false);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentStudent || !auth.currentUser) {
    showMessage("Please sign in again before submitting payment.");
    return;
  }

  const transactionReference = transactionInput.value.trim();

  if (transactionReference.length < 4 || transactionReference.length > 100) {
    showMessage("Please enter a valid Wave transaction reference.");
    return;
  }

  setFormEnabled(false);

  try {
    const pendingQuery = query(
      collection(db, "starLearnPayments"),
      where("uid", "==", currentStudent.uid),
      where("status", "==", "pending")
    );

    const pendingPayments = await getDocs(pendingQuery);

    if (!pendingPayments.empty) {
      showMessage("You already have a payment awaiting verification. Please wait for the administrator.");
      setFormEnabled(true);
      return;
    }

    await addDoc(collection(db, "starLearnPayments"), {
      uid: currentStudent.uid,
      studentId: currentStudent.studentId,
      transactionReference: transactionReference,
      amount: 300,
      currency: "GMD",
      status: "pending",
      createdAt: serverTimestamp()
    });

    showMessage(
      "Payment reference submitted successfully! Your payment is now awaiting verification.",
      "green"
    );

    transactionInput.value = "";

  } catch (error) {
    console.error(error);
    showMessage(
      "Payment submission failed. Please check your connection or contact STAR LEARN support."
    );
  } finally {
    setFormEnabled(true);
  }
});
