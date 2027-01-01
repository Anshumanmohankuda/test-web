const READER_API_URL = "https://storyteller-login-intrface.thestorytelleranshuman.workers.dev/";
const READER_SESSION_KEY = "sta_session";
const READER_REMEMBER_KEY = "sta_remember";

function readerSession() {
  return localStorage.getItem(READER_SESSION_KEY) ||
         sessionStorage.getItem(READER_SESSION_KEY) || "";
}
function saveReaderSession(token, remember) {
  // Keep only one copy so the selected login preference is respected.
  localStorage.removeItem(READER_SESSION_KEY);
  sessionStorage.removeItem(READER_SESSION_KEY);
  if (remember) {
    localStorage.setItem(READER_SESSION_KEY, token);
    localStorage.setItem(READER_REMEMBER_KEY, "1");
  } else {
    sessionStorage.setItem(READER_SESSION_KEY, token);
    localStorage.removeItem(READER_REMEMBER_KEY);
  }
}
function clearReaderSession() {
  localStorage.removeItem(READER_SESSION_KEY);
  localStorage.removeItem(READER_REMEMBER_KEY);
  sessionStorage.removeItem(READER_SESSION_KEY);
}
function readerMessage(text, type = "") {
  const el = document.getElementById("message");
  if (el) {
    el.textContent = text;
    el.className = "message" + (type ? " " + type : "");
    el.style.display = "block";
  }
}
async function readerRequest(action, payload = {}, token = readerSession()) {
  const headers = {"Content-Type": "application/json"};
  if (token) headers.Authorization = "Bearer " + token;
  const response = await fetch(READER_API_URL, {
    method: "POST", headers, body: JSON.stringify({action, ...payload})
  });
  let data;
  try { data = await response.json(); }
  catch (_) { throw new Error("The account service returned an unreadable response."); }
  if (!response.ok || data.success === false) {
    throw new Error(data.message || "The request could not be completed.");
  }
  return data;
}
function safeNextPath(value) {
  if (!value) return "books.html";
  try {
    const u = new URL(value, window.location.origin);
    if (u.origin !== window.location.origin) return "books.html";
    return u.pathname.replace(/^\//, "") + u.search + u.hash;
  } catch (_) { return "books.html"; }
}
async function requireReaderLogin() {
  const token = readerSession();
  if (!token) {
    const next = window.location.pathname.split("/").pop() + window.location.search;
    window.location.replace("login.html?next=" + encodeURIComponent(next));
    return null;
  }
  try {
    const data = await readerRequest("me", {}, token);
    return data.user || data.reader || data;
  } catch (_) {
    clearReaderSession();
    const next = window.location.pathname.split("/").pop() + window.location.search;
    window.location.replace("login.html?next=" + encodeURIComponent(next));
    return null;
  }
}
