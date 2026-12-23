// FluidLibrary service worker: offline app shell + background updates.
// Your library never passes through here; it lives encrypted in IndexedDB.
const VERSION = "__VERSION__";
const CACHE = "fl-" + VERSION;
const FILES = __FILES__;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("fl-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("message", (e) => {
  if (e.data === "skipWaiting") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/v1/")) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => caches.match("./"))),
  );
});

self.addEventListener("push", (e) => {
  const d = e.data ? e.data.json() : { title: "FluidLibrary", body: "" };
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, icon: "./icons/icon-192.png", tag: d.tag || "fl" }));
});

// Tapping a reading reminder opens the book; its buttons are handled by the page that set it.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const d = e.notification.data || {};
  const action = e.action || "read";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((w) => {
    if (w[0]) {
      if (d.fl === "remind") w[0].postMessage({ fl: "remind", action, id: d.id, book: d.book });
      return action === "read" ? w[0].focus() : undefined;
    }
    if (action === "read") return self.clients.openWindow(d.book ? "./#book-" + d.book : "./");
  }));
});
