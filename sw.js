// Token Furnace Watch service worker: shows the daily readings sent by the site (Web Push). It caches nothing.
// A notification opens the page it names, and only pages of this site.
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{};}catch(x){d={body:e.data?e.data.text():''};}
  e.waitUntil(self.registration.showNotification(String(d.title||'Token Furnace Watch'),{
    body:String(d.body||''),tag:d.tag?'tfw-'+String(d.tag):undefined,icon:'icons/icon-192.png',badge:'icons/badge-96.png',
    data:{url:String(d.url||'./')}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const scope=self.registration.scope;let url=scope;
  try{const u=new URL((e.notification.data&&e.notification.data.url)||'./',scope);if(u.href.startsWith(scope))url=u.href;}catch(x){}
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{
    const w=ws.find(c=>c.url.startsWith(scope));
    if(w)return w.navigate(url).then(c=>(c||w).focus()).catch(()=>w.focus());
    return self.clients.openWindow(url);
  }));
});
