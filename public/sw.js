// CM PWA release marker: 5.0.0-beta.2 — bump with each published app release.
// Network-only navigation. Never persist patient pages or authentication callbacks.
self.addEventListener("install",()=>self.skipWaiting())
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()))
self.addEventListener("fetch",event=>{
  const request=event.request
  if(request.method!=="GET" || request.mode!=="navigate" || new URL(request.url).origin!==self.location.origin)return
  event.respondWith(fetch(request).catch(()=>new Response(
    '<!doctype html><html lang="az"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CM</title><main style="font:1.1rem system-ui;padding:12vh 8vw"><h1>CM</h1><p>İnternet bağlantısı yoxdur.</p><button style="padding:1rem" onclick="location.reload()">Yenidən yoxla</button></main></html>',
    {status:503,headers:{"Content-Type":"text/html;charset=utf-8","Cache-Control":"no-store"}}
  )))
})
