
import { auth, db } from "./firebase-config.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  writeBatch,
  serverTimestamp,
  Timestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const message = document.querySelector("#dashboardMessage");
const studentsTable = document.querySelector("#studentsTable");
const paymentsTable = document.querySelector("#paymentsTable");

const totalStudents = document.querySelector("#totalStudents");
const activeStudents = document.querySelector("#activeStudents");
const pendingPayments = document.querySelector("#pendingPayments");

const logoutButton = document.querySelector("#logoutButton");
const refreshButton = document.querySelector("#refreshButton");

let administratorVerified = false;

function showMessage(text) {
  message.textContent = text;
}

function addCell(row, value) {
  const cell = document.createElement("td");
  cell.textContent = value ?? "—";
  row.appendChild(cell);
}

function showEmptyRow(table, columns, text) {
  const row = document.createElement("tr");
  const cell = document.createElement("td");

  cell.colSpan = columns;
  cell.textContent = text;

  row.appendChild(cell);
  table.appendChild(row);
}

async function loadDashboard() {
  if (!administratorVerified) return;

  showMessage("Loading STAR LEARN records...");

  studentsTable.replaceChildren();
  paymentsTable.replaceChildren();

  try {
    const [studentSnapshot, paymentSnapshot] = await Promise.all([
      getDocs(collection(db, "students")),
      getDocs(
        query(
          collection(db, "starLearnPayments"),
          where("status", "==", "pending")
        )
      )
    ]);

    const students = studentSnapshot.docs.map(item => item.data());

    totalStudents.textContent = students.length;

    const activeCount = students.filter(student =>
      student.paymentStatus === "approved" &&
      student.subscriptionStatus === "active"
    ).length;

    activeStudents.textContent = activeCount;
    pendingPayments.textContent = paymentSnapshot.size;

    if (students.length === 0) {
      showEmptyRow(studentsTable, 5, "No registered students yet.");
    } else {
      students.forEach(student => {
        const row = document.createElement("tr");

        addCell(row, student.studentId);
        addCell(row, student.fullName);
        addCell(row, student.grade);
        addCell(row, student.paymentStatus);
        addCell(row, student.subscriptionStatus);

        studentsTable.appendChild(row);
      });
    }

    if (paymentSnapshot.empty) {
      showEmptyRow(paymentsTable, 5, "No pending payments.");
    } else {
      paymentSnapshot.docs.forEach(paymentDocument => {
        const payment = paymentDocument.data();
        const row = document.createElement("tr");

        addCell(row, payment.studentId);
        addCell(row, payment.transactionReference);
        addCell(row, "D" + payment.amount);
        addCell(row, payment.status);

        const actions = document.createElement("td");

        const approveButton = document.createElement("button");
        approveButton.textContent = "Approve";
        approveButton.style.background = "#dcfce7";
        approveButton.style.color = "#166534";
        approveButton.style.marginRight = "6px";

        approveButton.addEventListener("click", () => {
          reviewPayment(paymentDocument.id, "approved", approveButton, rejectButton);
        });

        const rejectButton = document.createElement("button");
        rejectButton.textContent = "Reject";
        rejectButton.style.background = "#fee2e2";
        rejectButton.style.color = "#991b1b";

        rejectButton.addEventListener("click", () => {
          reviewPayment(paymentDocument.id, "rejected", approveButton, rejectButton);
        });

        actions.appendChild(approveButton);
        actions.appendChild(rejectButton);
        row.appendChild(actions);

        paymentsTable.appendChild(row);
      });
    }

    showMessage("Dashboard loaded successfully.");

  } catch (error) {
    console.error(error);
    showMessage(
      "Unable to load records. Check your Firebase connection and permissions."
    );
  }
}

async function reviewPayment(paymentId, decision, approveButton, rejectButton) {
  if (!administratorVerified || !auth.currentUser) {
    showMessage("Administrator access is required.");
    return;
  }

  const confirmed = window.confirm(
    decision === "approved"
      ? "Have you verified this D300 payment in your Wave account? Approve it now?"
      : "Are you sure you want to reject this payment?"
  );

  if (!confirmed) return;

  approveButton.disabled = true;
  rejectButton.disabled = true;

  try {
    const paymentRef = doc(db, "starLearnPayments", paymentId);
    const paymentSnapshot = await getDoc(paymentRef);

    if (!paymentSnapshot.exists()) {
      throw new Error("Payment record not found.");
    }

    const payment = paymentSnapshot.data();

    if (payment.status !== "pending") {
      throw new Error("This payment has already been reviewed.");
    }

    const batch = writeBatch(db);

    if (decision === "approved") {
      const studentRef = doc(db, "students", payment.uid);
      const studentSnapshot = await getDoc(studentRef);

      if (!studentSnapshot.exists()) {
        throw new Error("The student's account could not be found.");
      }

      const student = studentSnapshot.data();

      if (student.studentId !== payment.studentId) {
        throw new Error("Student ID does not match the payment record.");
      }

      if (
        payment.amount !== 300 ||
        payment.currency !== "GMD"
      ) {
        throw new Error("The payment amount or currency is incorrect.");
      }

      if (
        student.paymentStatus === "approved" &&
        student.subscriptionStatus === "active"
      ) {
        throw new Error("This student already has an active subscription. Review the account before approving another payment.");
      }

      const startTime = serverTimestamp();

      // Expiry is calculated as 30 days from the administrator's
      // approval action. The start time is recorded by Firestore.
      const expiryTime = Timestamp.fromDate(
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      );

      batch.update(paymentRef, {
        status: "approved",
        reviewedAt: serverTimestamp(),
        reviewedBy: auth.currentUser.uid
      });

      batch.update(studentRef, {
        paymentStatus: "approved",
        subscriptionStatus: "active",
        subscriptionStartedAt: startTime,
        subscriptionExpiresAt: expiryTime
      });

    } else {
      batch.update(paymentRef, {
        status: "rejected",
        reviewedAt: serverTimestamp(),
        reviewedBy: auth.currentUser.uid
      });
    }

    await batch.commit();

    showMessage(
      decision === "approved"
        ? "Payment approved. Student subscription activated."
        : "Payment rejected successfully."
    );

    await loadDashboard();

  } catch (error) {
    console.error(error);

    showMessage(
      "Payment review failed: " + (error.message || "Please try again.")
    );

    approveButton.disabled = false;
    rejectButton.disabled = false;
  }
}

onAuthStateChanged(auth, async user => {
  if (!user) {
    window.location.href = "admin-login.html";
    return;
  }

  try {
    const token = await user.getIdTokenResult(true);

    if (token.claims.admin !== true) {
      await signOut(auth);
      window.location.href = "admin-login.html";
      return;
    }

    administratorVerified = true;
    await loadDashboard();

  } catch (error) {
    console.error(error);
    showMessage("Administrator verification failed. Please sign in again.");
  }
});

refreshButton.addEventListener("click", loadDashboard);

logoutButton.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "admin-login.html";
});
