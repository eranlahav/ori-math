// Works with no internet after the first visit: everything is stored at install.
// Network first, so updates show up right away. Change CACHE when the file list changes.
const CACHE = "ori-math-lift-v3";
const FILES = [
  "./",
  "style.css",
  "fonts/alef-hebrew-700-normal.woff2",
  "fonts/alef-latin-700-normal.woff2",
  "fonts/rubik-latin-500-normal.woff2",
  "fonts/rubik-latin-800-normal.woff2",
  "img/diamond.svg",
  "js/app.js",
  "js/figures.js",
  "js/icons.js",
  "js/mine.js",
  "js/sound.js",
  "js/vox.js",
  "js/tasks.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
// only this app's old caches: the other apps of the same site keep theirs
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ori-math") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })
    .catch(() => caches.match(req, { ignoreSearch: true })));
});
