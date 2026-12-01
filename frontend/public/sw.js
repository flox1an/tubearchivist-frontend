// Never cache responses: API data, media and the current Vite bundles must stay fresh.
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.mode !== 'navigate' ||
    url.origin !== self.location.origin ||
    /^\/(api|media|admin|static)(\/|$)/.test(url.pathname)
  ) return;

  event.respondWith(fetch(request).catch(() => new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#0a0d13"><title>TubeArchivist — Offline</title>
<style>body{background:#0a0d13;color:#fff;font:1rem system-ui,sans-serif;line-height:1.5;margin:0;padding:2rem}main{max-width:36rem;margin:10vh auto}a{color:#ffc53d}</style></head>
<body><main><h1>You're offline</h1><p>Connect to the internet to use TubeArchivist. Your server and saved media need to be reachable.</p><p><a href="">Try again</a></p></main></body></html>`, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })));
});
