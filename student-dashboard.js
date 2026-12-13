
import { auth, db } from "./firebase-config.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  doc,
  getDoc,
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const pageMessage = document.querySelector("#pageMessage");

const studentName = document.querySelector("#studentName");
const studentId = document.querySelector("#studentId");
const studentGrade = document.querySelector("#studentGrade");
const subscriptionStatus = document.querySelector("#subscriptionStatus");
const expiryDate = document.querySelector("#expiryDate");
const accessMessage = document.querySelector("#accessMessage");

const subjectButtons = document.querySelectorAll(".subject-access");
const logoutButton = document.querySelector("#logoutButton");

// PROGRESS ELEMENTS
const completedLessons = document.querySelector("#completedLessons");
const totalAttempts = document.querySelector("#totalAttempts");
const bestScore = document.querySelector("#bestScore");
const latestScore = document.querySelector("#latestScore");
const lessonProgressList = document.querySelector("#lessonProgressList");

let learningAccess = false;

function showMessage(text) {
  pageMessage.textContent = text;
}

function formatDate(timestamp) {
  if (!timestamp || typeof timestamp.toDate !== "function") {
    return "Not available";
  }

  return timestamp.toDate().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

function updateSubjectButtons() {
  subjectButtons.forEach(button => {
    button.disabled = !learningAccess;

    if (!learningAccess) {
      button.classList.add("locked");
    } else {
      button.classList.remove("locked");
    }
  });
}

// LESSON NAMES
function getLessonName(lessonId) {
  const lessonNames = {
    "whole-numbers": "Whole Numbers",
    "factors-and-multiples": "Factors and Multiples",
    "fractions": "Fractions",
    "decimals": "Decimals",
    "percentages": "Percentages"
  };

  return lessonNames[lessonId] || lessonId
    .replace(/-/g, " ")
    .replace(/\b\w/g, letter => letter.toUpperCase());
}

// LOAD STUDENT PROGRESS FROM FIRESTORE
async function loadStudentProgress(userId) {

  completedLessons.textContent = "0";
  totalAttempts.textContent = "0";
  bestScore.textContent = "—";
  latestScore.textContent = "—";

  lessonProgressList.innerHTML = `
    <div class="progress-empty">
      Loading your lesson results...
    </div>
  `;

  try {

    const progressCollection = collection(
      db,
      "students",
      userId,
      "lessonProgress"
    );

    const progressSnapshot = await getDocs(progressCollection);

    if (progressSnapshot.empty) {

      lessonProgressList.innerHTML = `
        <div class="progress-empty">
          You have not completed any mini-tests yet.
          Start with the Whole Numbers lesson in Mathematics
          to begin recording your progress.
        </div>
      `;

      return;
    }

    let completedCount = 0;
    let attemptsCount = 0;
    let highestScore = 0;
    let latestRecord = null;

    const progressRecords = [];

    progressSnapshot.forEach(documentSnapshot => {

      const progress = documentSnapshot.data();

      const record = {
        id: documentSnapshot.id,
        ...progress
      };

      progressRecords.push(record);

      if (progress.completed === true) {
        completedCount++;
      }

      attemptsCount += Number(progress.attempts) || 0;

      highestScore = Math.max(
        highestScore,
        Number(progress.bestScore) || 0
      );

      if (
        !latestRecord ||
        (
          progress.updatedAt &&
          typeof progress.updatedAt.toMillis === "function" &&
          (
            !latestRecord.updatedAt ||
            typeof latestRecord.updatedAt.toMillis !== "function" ||
            progress.updatedAt.toMillis() >
              latestRecord.updatedAt.toMillis()
          )
        )
      ) {
        latestRecord = progress;
      }
    });

    // UPDATE SUMMARY CARDS
    completedLessons.textContent = completedCount;
    totalAttempts.textContent = attemptsCount;

    bestScore.textContent =
      progressRecords.length ? `${highestScore}/5` : "—";

    latestScore.textContent =
      latestRecord
        ? `${latestRecord.latestScore}/5`
        : "—";

    // SORT LESSONS BY MOST RECENT UPDATE
    progressRecords.sort((a, b) => {
      const dateA =
        a.updatedAt && typeof a.updatedAt.toMillis === "function"
          ? a.updatedAt.toMillis()
          : 0;

      const dateB =
        b.updatedAt && typeof b.updatedAt.toMillis === "function"
          ? b.updatedAt.toMillis()
          : 0;

      return dateB - dateA;
    });

    // DISPLAY INDIVIDUAL LESSON RESULTS
    lessonProgressList.innerHTML = progressRecords.map(progress => {

      const lessonName = getLessonName(progress.id);

      const score = Number(progress.latestScore) || 0;
      const attempts = Number(progress.attempts) || 0;

      const status = progress.completed
        ? "Completed"
        : "In progress";

      const updatedDate = formatDate(progress.updatedAt);

      return `
        <div class="lesson-progress-item">
          <div>
            <strong>${lessonName}</strong>
            <p style="margin:6px 0;color:#64748b;font-size:13px;">
              ${status} · ${attempts} attempt(s)
            </p>
            <p style="margin:0;color:#64748b;font-size:12px;">
              Last attempted: ${updatedDate}
            </p>
          </div>

          <div class="progress-score">
            Latest: ${score}/5
            <br>
            Best: ${Number(progress.bestScore) || 0}/5
          </div>
        </div>
      `;
    }).join("");

  } catch (error) {

    console.error("Student progress error:", error);

    lessonProgressList.innerHTML = `
      <div class="progress-empty">
        We could not load your learning progress.
        Please refresh the page and try again.
      </div>
    `;
  }
}

// CHECK LOGIN AND SUBSCRIPTION
onAuthStateChanged(auth, async user => {

  if (!user) {
    window.location.href = "login.html";
    return;
  }

  try {

    const profileSnapshot = await getDoc(
      doc(db, "students", user.uid)
    );

    if (!profileSnapshot.exists()) {
      throw new Error("Your student profile could not be found.");
    }

    const profile = profileSnapshot.data();

    if (profile.role !== "student") {
      await signOut(auth);
      window.location.href = "login.html";
      return;
    }

    studentName.textContent = profile.fullName || "Student";
    studentId.textContent = profile.studentId || "—";
    studentGrade.textContent = profile.grade || "—";

    const expiry = profile.subscriptionExpiresAt;

    const expiryIsValid =
      expiry && typeof expiry.toDate === "function";

    const isActive =
      profile.paymentStatus === "approved" &&
      profile.subscriptionStatus === "active" &&
      expiryIsValid &&
      expiry.toDate().getTime() > Date.now();

    if (isActive) {

      learningAccess = true;

      subscriptionStatus.textContent = "Active";
      subscriptionStatus.className = "status-active";

      expiryDate.textContent = formatDate(expiry);

      accessMessage.textContent =
        "Your subscription is active. You can access your learning subjects.";

      showMessage("Welcome to STAR LEARN, " + profile.fullName + "!");

      // LOAD PROGRESS ONLY FOR THE SIGNED-IN STUDENT
      await loadStudentProgress(user.uid);

    } else {

      learningAccess = false;

      subscriptionStatus.textContent =
        expiryIsValid && expiry.toDate().getTime() <= Date.now()
          ? "Expired"
          : "Inactive";

      subscriptionStatus.className = "status-expired";

      expiryDate.textContent = expiryIsValid
        ? formatDate(expiry)
        : "Not available";

      accessMessage.textContent =
        "Your learning access is currently locked. Please renew your subscription or contact STAR LEARN administration.";

      showMessage("Your subscription is not currently active.");

      lessonProgressList.innerHTML = `
        <div class="progress-empty">
          Activate your subscription to access your learning dashboard.
        </div>
      `;
    }

    updateSubjectButtons();

  } catch (error) {

    console.error(error);

    showMessage(
      error.message || "Unable to load your student dashboard."
    );

    learningAccess = false;
    updateSubjectButtons();
  }
});

// SUBJECT BUTTONS
subjectButtons.forEach(button => {

  button.addEventListener("click", () => {

    if (!learningAccess) return;

    const subject = button.dataset.subject;

    if (subject === "Mathematics") {

      window.location.href = "mathematics.html";

    } else {

      alert("Science lessons are coming soon!");
    }
  });
});

// LOGOUT
logoutButton.addEventListener("click", async () => {

  await signOut(auth);

  window.location.href = "login.html";
});
