// Keeps the Storyline page, its script and its shared stylesheet so it opens
// with no network. The page needs no network. The page is served with a tiny
// script that clears the banner's saved hide choice, so the strip shows on
// each visit.

const CACHE = "storyline-v13";
const CSS = "https://css.jao.life/kernel.css?v=9";
const SITE = "https://js.jao.life/site.js?v=1";
const FILES = ["./", "./storyline.js"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES);
    // Keep the shared stylesheet and the shared helper script too, so the
    // page keeps its look and theme switch offline. An opaque answer is
    // enough; a failure here does not stop the page cache.
    for (const url of [CSS, SITE]) {
      try {
        const file = await fetch(url, { mode: "no-cors", cache: "no-cache" });
        if (file.ok || file.type === "opaque") await cache.put(url, file);
      } catch (error) {}
    }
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
  } else if (request.url === CSS || request.url === SITE) {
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
    return withBannerReset(fresh);
  } catch (error) {
    const kept = await cache.match(request, { ignoreSearch: true, ignoreVary: true })
      || await cache.match("./", { ignoreVary: true });
    if (kept) return withBannerReset(kept);
    throw error;
  }
}

// The close button saves a choice that hides the strip on later visits. Put a
// small reset in the page before its own scripts run, so the strip shows again.
const RESET = '<script>try{localStorage.removeItem("jao-eas-hidden")}catch(e){}</script>';

async function withBannerReset(response) {
  if (!response) return Response.error();
  const type = response.headers.get("content-type") || "";
  if (type.indexOf("html") === -1) return response;
  let html = await response.text();
  const head = html.indexOf("<head");
  const end = head === -1 ? -1 : html.indexOf(">", head);
  if (end !== -1) html = html.slice(0, end + 1) + RESET + html.slice(end + 1);
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("etag");
  headers.set("content-type", "text/html; charset=utf-8");
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}

// The network first for the shared stylesheet and helper script too. The
// stored copy answers when there is no network.
async function style(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request, { cache: "no-cache" });
    if (fresh.ok || fresh.type === "opaque") await cache.put(request.url, fresh.clone());
    return fresh;
  } catch (error) {
    const kept = await cache.match(request.url, { ignoreVary: true });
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
