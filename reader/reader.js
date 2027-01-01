(() => {
"use strict";
const API = "https://storyteller-login-intrface.thestorytelleranshuman.workers.dev/";
const PAGE_SOUND_PATH = "page-turn.mp3";
const bookEl = document.getElementById("book");
const loadingEl = document.getElementById("loading");
const statusEl = document.getElementById("status");
const counterEl = document.getElementById("page-counter");
const prevBtn = document.getElementById("previous-button");
const nextBtn = document.getElementById("next-button");
const stage = document.querySelector(".book-stage");
const soundToggle = document.getElementById("sound-toggle");
const params = new URLSearchParams(location.search);
const rawBook = (params.get("book") || "").toLowerCase().trim();
const bookMap = {
  "the-dream-past": { key: "the-dream-past", title: "The Dream Past" },
  "dream-past": { key: "the-dream-past", title: "The Dream Past" },
  "the dream past": { key: "the-dream-past", title: "The Dream Past" },
  "the-key": { key: "the-key", title: "The Key to Two Universe" },
  "the key": { key: "the-key", title: "The Key to Two Universe" },
  "the key to two universe": { key: "the-key", title: "The Key to Two Universe" }
};
const selected = bookMap[rawBook] || bookMap[rawBook.replace(/\\s+/g, "-")];
let flip = null, objectUrl = null, soundEnabled = true;
const pageSound = new Audio(PAGE_SOUND_PATH);
pageSound.preload = "auto";
pageSound.volume = 0.65;
pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

function showError(message) {
  loadingEl.hidden = false;
  loadingEl.textContent = message;
  counterEl.textContent = "Page — of —";
  prevBtn.disabled = nextBtn.disabled = true;
}
function updateSoundButton() {
  soundToggle.textContent = soundEnabled ? "🔊 Sound: On" : "🔇 Sound: Off";
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
}
function playPageSound() {
  if (!soundEnabled) return;
  try {
    pageSound.pause(); pageSound.currentTime = 0;
    const p = pageSound.play(); if (p && p.catch) p.catch(() => {});
  } catch (_) {}
}
soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  if (!soundEnabled) { pageSound.pause(); pageSound.currentTime = 0; }
  updateSoundButton();
});
updateSoundButton();

function updateControls() {
  if (!flip) return;
  const index = flip.getCurrentPageIndex(), total = flip.getPageCount();
  counterEl.textContent = `Page ${index + 1} of ${total}`;
  prevBtn.disabled = index === 0;
  nextBtn.disabled = index >= total - 1;
}
function fitBookInFullscreen() {
  if (!document.fullscreenElement) {
    bookEl.style.transform = ""; bookEl.style.transformOrigin = ""; return;
  }
  const rect = bookEl.getBoundingClientRect();
  const availableWidth = Math.max(100, window.innerWidth - 32);
  const availableHeight = Math.max(100, window.innerHeight - 32);
  if (!rect.width || !rect.height) return;
  const scale = Math.min(availableWidth / rect.width, availableHeight / rect.height);
  bookEl.style.transformOrigin = "center center";
  bookEl.style.transform = `scale(${scale})`;
}
async function loadPdf(source) {
  loadingEl.hidden = false;
  loadingEl.textContent = "Loading PDF and preparing pages…";
  bookEl.innerHTML = ""; bookEl.style.display = "none";
  prevBtn.disabled = nextBtn.disabled = true; counterEl.textContent = "Loading…";
  try {
    if (flip) { try { flip.destroy(); } catch (_) {} flip = null; }
    const pdf = await pdfjsLib.getDocument(source).promise;
    const pages = []; let firstWidth = 0, firstHeight = 0;
    for (let number = 1; number <= pdf.numPages; number++) {
      const pdfPage = await pdf.getPage(number);
      const viewport = pdfPage.getViewport({ scale: 1.5 });
      if (number === 1) { firstWidth = viewport.width; firstHeight = viewport.height; }
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { alpha: false });
      canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
      await pdfPage.render({ canvasContext: context, viewport }).promise;
      const page = document.createElement("div"); page.className = "page";
      page.appendChild(canvas); pages.push(page);
    }
    pages.forEach(page => bookEl.appendChild(page));
    const pageWidth = Math.max(240, Math.min(440, Math.floor((window.innerWidth - 44) / 2)));
    const pageHeight = Math.round(pageWidth * firstHeight / firstWidth);
    bookEl.style.width = `${pageWidth}px`; bookEl.style.height = `${pageHeight}px`;
    bookEl.style.display = "block"; loadingEl.hidden = true;
    flip = new St.PageFlip(bookEl, {
      width: pageWidth, height: pageHeight, size: "stretch",
      minWidth: 240, maxWidth: 440, minHeight: 300, maxHeight: 620,
      showCover: true, mobileScrollSupport: true, drawShadow: true,
      flippingTime: 850, usePortrait: true, maxShadowOpacity: 0.45, autoSize: true
    });
    flip.loadFromHTML(bookEl.querySelectorAll(".page"));
    flip.on("flip", () => { playPageSound(); updateControls(); });
    updateControls(); statusEl.textContent = `${pdf.numPages} pages loaded.`;
  } catch (error) {
    console.error("Flipbook loading error:", error);
    showError("Could not display this book. Please refresh and try again.");
    statusEl.textContent = error && error.message ? error.message : "PDF loading failed.";
  }
}
async function start() {
  if (!selected) { showError("Book not recognized. Please open it from My Books."); return; }
  document.getElementById("book-title").textContent = selected.title;
  const token = sessionStorage.getItem("sta_session");
  if (!token) {
    location.replace("../login.html?next=" + encodeURIComponent("reader/index.html?book=" + rawBook));
    return;
  }
  try {
    loadingEl.textContent = "Verifying your book access…";
    const response = await fetch(API + "read-book?book=" + encodeURIComponent(selected.key), {
      method: "GET", headers: { "Authorization": "Bearer " + token }
    });
    if (!response.ok) {
      let message = "Your book could not be opened.";
      try { const data = await response.json(); if (data.message) message = data.message; } catch (_) {}
      if (response.status === 401) {
        sessionStorage.removeItem("sta_session");
        location.replace("../login.html?next=" + encodeURIComponent("reader/index.html?book=" + rawBook));
        return;
      }
      throw new Error(message);
    }
    const blob = await response.blob();
    if (!blob.size) throw new Error("The book file is empty.");
    objectUrl = URL.createObjectURL(blob);
    await loadPdf(objectUrl);
  } catch (error) {
    console.error("Book access error:", error);
    showError(error.message || "Could not open the book.");
  }
}
prevBtn.addEventListener("click", () => flip?.flipPrev());
nextBtn.addEventListener("click", () => flip?.flipNext());
document.addEventListener("keydown", event => {
  if (!flip) return;
  if (event.key === "ArrowLeft") flip.flipPrev();
  if (event.key === "ArrowRight") flip.flipNext();
});
document.getElementById("fullscreen-button").addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) await stage.requestFullscreen();
    else await document.exitFullscreen();
  } catch (_) { statusEl.textContent = "Fullscreen is not available in this browser."; }
});
document.addEventListener("fullscreenchange", () =>
  requestAnimationFrame(() => requestAnimationFrame(fitBookInFullscreen)));
window.addEventListener("resize", () => {
  if (document.fullscreenElement) fitBookInFullscreen();
});
window.addEventListener("beforeunload", () => { if (objectUrl) URL.revokeObjectURL(objectUrl); });
start();
})();