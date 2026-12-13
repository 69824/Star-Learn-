
import { auth } from "./firebase-config.js";

import {
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const form = document.querySelector("#adminLoginForm");
const message = document.querySelector("#message");
const button = document.querySelector("#loginButton");

function showMessage(text, success = false) {
  message.textContent = text;
  message.style.background = success ? "#dcfce7" : "#fee2e2";
  message.style.color = success ? "#166534" : "#991b1b";
  message.classList.remove("hidden");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  button.disabled = true;
  button.textContent = "Checking credentials...";

  try {
    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value;

    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const token = await credential.user.getIdTokenResult(true);

    if (token.claims.admin !== true) {
      await signOut(auth);
      throw new Error("Access denied. This account is not an authorised administrator.");
    }

    showMessage("Administrator verified. Opening dashboard...", true);

    window.location.href = "super-admin.html";

  } catch (error) {
    showMessage(error.message || "Login failed. Please try again.");

    button.disabled = false;
    button.textContent = "Sign In Securely";
  }
});
