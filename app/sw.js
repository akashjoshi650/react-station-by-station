// Service worker: caches the whole guide so it works offline.
const PREFIX = "react-stations-";
const CACHE = PREFIX + "aff36276bd";
const FILES = [
  "./",
  "app.js",
  "chapters/async-redux.html",
  "chapters/caching.html",
  "chapters/choosing-tools.html",
  "chapters/clean-and-safe-code.html",
  "chapters/context.html",
  "chapters/first-app.html",
  "chapters/forms-and-zod.html",
  "chapters/forms.html",
  "chapters/hooks-toolbox.html",
  "chapters/how-react-works.html",
  "chapters/javascript.html",
  "chapters/job-ready.html",
  "chapters/next-js.html",
  "chapters/patterns.html",
  "chapters/performance.html",
  "chapters/react-19.html",
  "chapters/react-query.html",
  "chapters/redux-basics.html",
  "chapters/redux-toolkit.html",
  "chapters/router.html",
  "chapters/rsc.html",
  "chapters/server-actions.html",
  "chapters/server-or-useeffect.html",
  "chapters/start-here.html",
  "chapters/state.html",
  "chapters/tailwind.html",
  "chapters/testing.html",
  "chapters/thinking-in-react.html",
  "chapters/tools-and-deploy.html",
  "chapters/typescript.html",
  "chapters/useeffect.html",
  "chapters/usereducer.html",
  "chapters/wild-oasis.html",
  "code.css",
  "demos.js",
  "fonts/figtree.woff2",
  "fonts/jbmono-400.woff2",
  "fonts/jbmono-600.woff2",
  "icons/apple-touch-icon.png",
  "icons/favicon-64.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "index.html",
  "manifest.json",
  "manifest.webmanifest",
  "pwa.js",
  "search.json",
  "style.css"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))   // only our own old caches
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  // Pages: try the network first (to pick up updates), fall back to the cached app shell.
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("./", { ignoreSearch: true })));
    return;
  }

  // Everything else: cache first, then network (and remember it).
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
    )
  );
});
