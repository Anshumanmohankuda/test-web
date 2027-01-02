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
const zoomTurnPrevBtn = document.getElementById("zoom-turn-prev");
const zoomTurnNextBtn = document.getElementById("zoom-turn-next");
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
function turnPage(direction) {
  if (!flip) return;
  // Keep the zoom level, but centre the newly displayed page after turning.
  panX = 0;
  panY = 0;
  applyZoom();
  if (direction < 0) flip.flipPrev();
  else flip.flipNext();
}
prevBtn.addEventListener("click", () => turnPage(-1));
nextBtn.addEventListener("click", () => turnPage(1));
zoomTurnPrevBtn?.addEventListener("click", event => {
  event.preventDefault(); event.stopPropagation(); turnPage(-1);
});
zoomTurnNextBtn?.addEventListener("click", event => {
  event.preventDefault(); event.stopPropagation(); turnPage(1);
});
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

// Mobile touch handling. While zoomed, capture the complete touch sequence
// before PageFlip. Never let a touchend from a two-finger gesture reach it.
let mouseStart = null;
let multiTouchActive = false;
let touchGestureBlocked = false;
let pinchStartDistance = 0, pinchStartZoom = 1, lastTouchMid = null;

function touchMidpoint(touches) {
  return {
    x: (touches[0].clientX + touches[1].clientX) / 2,
    y: (touches[0].clientY + touches[1].clientY) / 2
  };
}
function touchDistance(touches) {
  return Math.hypot(
    touches[0].clientX - touches[1].clientX,
    touches[0].clientY - touches[1].clientY
  );
}
function blockTouch(event) {
  if (event.cancelable) event.preventDefault();
  event.stopImmediatePropagation();
}
stage.addEventListener("touchstart", event => {
  // Leave the on-screen controls alone: their taps must generate click events.
  if (event.target.closest(".zoom-controls")) return;
  // If already zoomed, book-surface touch input is reserved for pan/zoom.
  if (zoom > 1.001 || event.touches.length >= 2 || multiTouchActive) {
    touchGestureBlocked = true;
    if (event.touches.length >= 2) {
      multiTouchActive = true;
      pinchStartDistance = Math.max(1, touchDistance(event.touches));
      pinchStartZoom = zoom;
      lastTouchMid = touchMidpoint(event.touches);
    }
    stage.classList.add("is-gesture-active");
    blockTouch(event);
  }
}, { capture: true, passive: false });

stage.addEventListener("touchmove", event => {
  if (event.target.closest && event.target.closest(".zoom-controls")) return;
  if (!touchGestureBlocked && !multiTouchActive) return;
  blockTouch(event);
  if (event.touches.length >= 2) {
    const mid = touchMidpoint(event.touches);
    if (zoom > 1.001 && lastTouchMid) {
      panX += mid.x - lastTouchMid.x;
      panY += mid.y - lastTouchMid.y;
    }
    lastTouchMid = mid;
    const distance = touchDistance(event.touches);
    if (pinchStartDistance) setZoom(pinchStartZoom * distance / pinchStartDistance);
  }
}, { capture: true, passive: false });

function endTouchGesture(event) {
  if (!touchGestureBlocked && !multiTouchActive) return;
  blockTouch(event);
  // Keep blocking until the browser reports that every finger is up.
  if (event.touches.length === 0) {
    touchGestureBlocked = false;
    multiTouchActive = false;
    pinchStartDistance = 0;
    lastTouchMid = null;
    stage.classList.remove("is-gesture-active");
    applyZoom();
  } else if (event.touches.length === 1) {
    // Do not hand the remaining finger back to PageFlip. It stays blocked
    // until it too is lifted, preventing a release-triggered page turn.
    multiTouchActive = true;
  }
}
stage.addEventListener("touchend", endTouchGesture, { capture: true, passive: false });
stage.addEventListener("touchcancel", endTouchGesture, { capture: true, passive: false });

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