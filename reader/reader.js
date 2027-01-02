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
const selected = rawBook ? { key: rawBook, title: rawBook.replace(/-/g," ").replace(/\b\w/g,c=>c.toUpperCase()) } : null;
let flip = null, objectUrl = null, soundEnabled = true;
let zoom = 1, fullscreenFit = 1, panX = 0, panY = 0;
let pointerPanning = false, touchPanning = false;
const zoomLevelEl = document.getElementById("zoom-level");
const zoomInBtn = document.getElementById("zoom-in");
const zoomOutBtn = document.getElementById("zoom-out");
const zoomResetBtn = document.getElementById("zoom-reset");
const turnPrevBtn = document.getElementById("turn-prev");
const turnNextBtn = document.getElementById("turn-next");
const MIN_ZOOM = 1, MAX_ZOOM = 2.4, ZOOM_STEP = 0.2;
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
  if (turnPrevBtn) turnPrevBtn.disabled = index === 0;
  if (turnNextBtn) turnNextBtn.disabled = index >= total - 1;
}
function applyZoom() {
  const scale = (document.fullscreenElement ? fullscreenFit : 1) * zoom;
  bookEl.style.transformOrigin = "center center";
  // Zoom always grows from the centre; pan offsets are applied in screen pixels.
  bookEl.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
  stage.classList.toggle("is-zoomed", zoom > 1.001);
  stage.classList.toggle("is-panning", pointerPanning || touchPanning);
  if (zoomLevelEl) zoomLevelEl.textContent = `${Math.round(zoom * 100)}%`;
  if (zoomOutBtn) zoomOutBtn.disabled = zoom <= MIN_ZOOM;
  if (zoomInBtn) zoomInBtn.disabled = zoom >= MAX_ZOOM;
}
function fitBookInFullscreen() {
  if (!document.fullscreenElement) {
    fullscreenFit = 1;
    applyZoom();
    return;
  }
  const baseWidth = bookEl.offsetWidth;
  const baseHeight = bookEl.offsetHeight;
  const availableWidth = Math.max(100, window.innerWidth - 36);
  const availableHeight = Math.max(100, window.innerHeight - 100);
  if (!baseWidth || !baseHeight) return;
  fullscreenFit = Math.min(availableWidth / baseWidth, availableHeight / baseHeight);
  applyZoom();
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
    const isPhone = window.matchMedia("(max-width: 700px)").matches;
    const pageWidth = isPhone
      ? Math.max(280, Math.min(520, window.innerWidth - 28))
      : Math.max(300, Math.min(440, Math.floor((window.innerWidth - 44) / 2)));
    const pageHeight = Math.round(pageWidth * firstHeight / firstWidth);
    bookEl.style.width = `${pageWidth}px`; bookEl.style.height = `${pageHeight}px`;
    bookEl.style.display = "block"; loadingEl.hidden = true;
    flip = new St.PageFlip(bookEl, {
      width: pageWidth, height: pageHeight, size: "stretch",
      minWidth: 280, maxWidth: 520, minHeight: 300, maxHeight: 900,
      showCover: true, mobileScrollSupport: true, drawShadow: true,
      flippingTime: 850, usePortrait: true, maxShadowOpacity: 0.45, autoSize: true
    });
    flip.loadFromHTML(bookEl.querySelectorAll(".page"));
    flip.on("flip", () => { playPageSound(); updateControls(); });
    updateControls(); applyZoom(); statusEl.textContent = `${pdf.numPages} pages loaded.`;
  } catch (error) {
    console.error("Flipbook loading error:", error);
    showError("Could not display this book. Please refresh and try again.");
    statusEl.textContent = error && error.message ? error.message : "PDF loading failed.";
  }
}
async function start() {
  if (!selected) { showError("Book not recognized. Please open it from My Books."); return; }
  document.getElementById("book-title").textContent = selected.title;
  const token = readerSession();
  if (!token) {
    location.replace("../login.html?next=" + encodeURIComponent("reader/index.html?book=" + rawBook));
    return;
  }
  try {
    loadingEl.textContent = "Verifying your book access…";
    const response = await fetch(window.STA_CATALOG_API.replace(/\/$/,"") + "/api/read-book?book=" + encodeURIComponent(selected.key), {
      method: "GET", headers: { "Authorization": "Bearer " + token }
    });
    if (!response.ok) {
      let message = "Your book could not be opened.";
      try { const data = await response.json(); if (data.message) message = data.message; } catch (_) {}
      if (response.status === 401) {
        clearReaderSession();
        location.replace("../login.html?next=" + encodeURIComponent("reader/index.html?book=" + rawBook));
        return;
      }
      throw new Error(message);
    }
    const realTitle = response.headers.get("X-Book-Title");
    if (realTitle) document.getElementById("book-title").textContent = realTitle;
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
function setZoom(value) {
  zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(value * 10) / 10));
  if (zoom <= 1) { panX = 0; panY = 0; }
  applyZoom();
}
zoomInBtn?.addEventListener("click", () => setZoom(zoom + ZOOM_STEP));
zoomOutBtn?.addEventListener("click", () => setZoom(zoom - ZOOM_STEP));
zoomResetBtn?.addEventListener("click", () => setZoom(1));
// Dedicated page-turn buttons remain usable even while the book is zoomed.
turnPrevBtn?.addEventListener("click", () => flip?.flipPrev());
turnNextBtn?.addEventListener("click", () => flip?.flipNext());

// Zoom stays centred. PC uses mouse drag; phones use a true two-pointer
// gesture so PageFlip cannot mistake a two-finger move for a page turn.
let mouseStart = null;
const activeTouches = new Map();
let multiTouchActive = false;
let pinchStartDistance = 0, pinchStartZoom = 1, lastTouchMid = null;
function pointerMidpoint(points) {
  const values = [...points.values()];
  return { x: (values[0].x + values[1].x) / 2,
           y: (values[0].y + values[1].y) / 2 };
}
function pointerDistance(points) {
  const values = [...points.values()];
  return Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y);
}
function blockGestureEvent(event) {
  if (event.cancelable) event.preventDefault();
  event.stopImmediatePropagation();
}
// Capture at document level before the flipbook library receives the gesture.
document.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || !stage.contains(event.target)) return;
  activeTouches.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (activeTouches.size === 2) {
    multiTouchActive = true;
    pinchStartDistance = Math.max(1, pointerDistance(activeTouches));
    pinchStartZoom = zoom;
    lastTouchMid = pointerMidpoint(activeTouches);
    touchPanning = zoom > 1.001;
    stage.classList.add('is-gesture-active');
    blockGestureEvent(event);
    applyZoom();
  } else if (multiTouchActive) {
    blockGestureEvent(event);
  }
}, { capture: true, passive: false });

document.addEventListener('pointermove', event => {
  if (event.pointerType !== 'touch' || !activeTouches.has(event.pointerId)) return;
  if (!multiTouchActive) {
    activeTouches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    return;
  }
  blockGestureEvent(event);
  activeTouches.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (activeTouches.size < 2) return;
  const mid = pointerMidpoint(activeTouches);
  if (zoom > 1.001 && lastTouchMid) {
    panX += mid.x - lastTouchMid.x;
    panY += mid.y - lastTouchMid.y;
  }
  lastTouchMid = mid;
  const distance = pointerDistance(activeTouches);
  setZoom(pinchStartZoom * distance / pinchStartDistance);
}, { capture: true, passive: false });

function finishMultiTouch(event) {
  if (event.pointerType !== 'touch' || !activeTouches.has(event.pointerId)) return;
  if (multiTouchActive) blockGestureEvent(event);
  activeTouches.delete(event.pointerId);
  // Keep the multi-touch lock until EVERY finger is lifted. If it is
  // released as soon as the first finger comes up, PageFlip can interpret
  // the remaining finger's pointerup as a page-turn gesture.
  if (activeTouches.size === 0) {
    multiTouchActive = false;
    pinchStartDistance = 0;
    lastTouchMid = null;
    touchPanning = false;
    stage.classList.remove('is-gesture-active');
    applyZoom();
  }
}
document.addEventListener('pointerup', finishMultiTouch, { capture: true, passive: false });
document.addEventListener('pointercancel', finishMultiTouch, { capture: true, passive: false });

// Desktop: click-and-drag in any direction while zoomed.
stage.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || zoom <= 1.001 || event.target.closest('.zoom-controls')) return;
  event.preventDefault();
  event.stopPropagation();
  mouseStart = { x: event.clientX, y: event.clientY, panX, panY };
  pointerPanning = true;
  stage.setPointerCapture?.(event.pointerId);
  applyZoom();
}, true);
stage.addEventListener('pointermove', event => {
  if (!mouseStart || event.pointerType !== 'mouse') return;
  panX = mouseStart.panX + event.clientX - mouseStart.x;
  panY = mouseStart.panY + event.clientY - mouseStart.y;
  event.preventDefault();
  event.stopPropagation();
  applyZoom();
}, true);
function finishPointerPan() {
  mouseStart = null;
  pointerPanning = false;
  applyZoom();
}
stage.addEventListener('pointerup', finishPointerPan);
stage.addEventListener('pointercancel', finishPointerPan);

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