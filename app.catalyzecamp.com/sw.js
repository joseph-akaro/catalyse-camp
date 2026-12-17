// Never store staff data, forms or API responses. Online connection required.
self.addEventListener('fetch',event=>{
 if(event.request.mode!=='navigate'||event.request.method!=='GET')return
 event.respondWith(fetch(event.request).catch(()=>new Response(
  '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Catalyze Africa</title><body style="font:18px/1.6 system-ui;padding:8%;background:#071F34;color:white"><h1>Catalyze Africa</h1><p>You are offline. Check your internet connection and try again.</p><a style="color:#F79430" href="/">Try again</a></body></html>',
  {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})))
})
