const READER_API_URL = "https://storyteller-login-intrface.thestorytelleranshuman.workers.dev/";
const READER_SESSION_KEY = "sta_session";

function readerSession() {
  return sessionStorage.getItem(READER_SESSION_KEY) || "";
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
    method: "POST",
    headers,
    body: JSON.stringify({action, ...payload})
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
  if (!value) return "account.html";
  try {
    const u = new URL(value, window.location.origin);
    if (u.origin !== window.location.origin) return "account.html";
    return u.pathname.replace(/^\//, "") + u.search + u.hash;
  } catch (_) { return "account.html"; }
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
    sessionStorage.removeItem(READER_SESSION_KEY);
    const next = window.location.pathname.split("/").pop() + window.location.search;
    window.location.replace("login.html?next=" + encodeURIComponent(next));
    return null;
  }
}
