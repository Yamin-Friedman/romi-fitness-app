// Service worker: shows every push as a notification (iOS requires that), opens the app on tap.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));

self.addEventListener('push',e=>{
  let p={};try{p=e.data?e.data.json():{}}catch(err){p={data:{title:'האימונים של רומי',body:e.data?e.data.text():''}}}
  const d=p.data||p.notification||p;
  const title=d.title||'האימונים של רומי';
  e.waitUntil(self.registration.showNotification(title,{
    body:d.body||'',icon:'icons/icon-192.png',badge:'icons/badge-96.png',lang:'he',dir:'rtl',image:d.image||undefined,
    tag:d.tag||undefined,renotify:!!d.tag,data:{url:d.url||'./'}
  }));
});

self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil((async()=>{
    const all=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of all){if(c.url.startsWith(self.registration.scope)){await c.focus();return}}
    await self.clients.openWindow(url);
  })());
});

// No offline cache: the app always loads fresh, and Firestore keeps its own copy of the data.
self.addEventListener('fetch',()=>{});
