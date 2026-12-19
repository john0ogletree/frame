// Keeps the Frame page, its script and its shared stylesheet so it opens
// with no network. The page needs no network.

const CACHE = "frame-v11";
const CSS = "https://css.jao.life/kernel.css";
const FILES = ["./", "./frame.js"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES);
    // Keep the shared stylesheet too, so the page keeps its look offline.
    // An opaque answer is enough; a failure here does not stop the page cache.
    try {
      const style = await fetch(CSS, { mode: "no-cors", cache: "no-cache" });
      if (style.ok || style.type === "opaque") await cache.put(CSS, style);
    } catch (error) {}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (request.mode === "navigate") {
    event.respondWith(page(request));
  } else if (request.url === CSS) {
    event.respondWith(style(request));
  } else if (new URL(request.url).origin === self.location.origin) {
    event.respondWith(asset(request));
  }
});

// The network first, so a new page shows when there is a link. The cache
// second, so the page opens with no link at all.
async function page(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request, { cache: "no-cache" });
    if (fresh.ok) {
      const type = fresh.headers.get("content-type") || "";
      if (type.indexOf("html") !== -1) await cache.put(request.url, fresh.clone());
    }
    return fresh;
  } catch (error) {
    const kept = await cache.match(request, { ignoreSearch: true, ignoreVary: true })
      || await cache.match("./", { ignoreVary: true });
    if (kept) return kept;
    throw error;
  }
}

// The network first for the shared stylesheet too. The stored copy answers
// when there is no network.
async function style(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request, { cache: "no-cache" });
    if (fresh.ok || fresh.type === "opaque") await cache.put(CSS, fresh.clone());
    return fresh;
  } catch (error) {
    const kept = await cache.match(CSS, { ignoreVary: true });
    if (kept) return kept;
    throw error;
  }
}

// The script follows the same rule: the network first, then the stored copy.
async function asset(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request);
    if (fresh.ok) await cache.put(request, fresh.clone());
    return fresh;
  } catch (error) {
    const kept = await cache.match(request);
    if (kept) return kept;
    throw error;
  }
}
