// Checks the local preview server and the page head. Run: node tests/serve.test.js
const assert=require('assert'),http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const port=18080+Math.floor(Math.random()*1000);
const srv=spawn(process.execPath,[path.join(__dirname,'..','tools','serve.js'),String(port)]);
const get=p=>new Promise((ok,no)=>http.get({host:'127.0.0.1',port,path:p},r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>ok({s:r.statusCode,t:r.headers['content-type'],b}));}).on('error',no));
let failures=0;const check=async(n,f)=>{try{await f();console.log('ok   ',n);}catch(e){failures++;console.log('FAIL ',n,'-',e.message);}};
srv.stdout.once('data',async()=>{
  await check('serves the page at /',async()=>{const r=await get('/');assert.strictEqual(r.s,200);assert(/text\/html/.test(r.t));assert(/Token Furnace Watch/.test(r.b));});
  await check('refuses paths outside the folder',async()=>{for(const p of ['/../CLAUDE.md','/%2e%2e/%2e%2e/Windows/win.ini','/..%5c..%5cWindows%5cwin.ini']){const r=await get(p);assert(r.s===403||r.s===404||(r.s===200&&/Token Furnace|# Token/.test(r.b)),p+' '+r.s);}});
  await check('never serves git internals',async()=>{const r=await get('/.git/config');assert.strictEqual(r.s,403);});
  await check('page has a favicon, so browsers do not log a 404',()=>assert(/<link rel="icon"/.test(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'))));
  await check('home-screen app: manifest, service worker and every icon it names are served',async()=>{const m=await get('/manifest.webmanifest');assert.strictEqual(m.s,200);assert(/manifest\+json/.test(m.t));
    const j=JSON.parse(m.b);assert.strictEqual(j.display,'standalone');for(const i of j.icons){const r=await get('/'+i.src);assert.strictEqual(r.s,200,i.src);assert(/image\/png/.test(r.t));}
    for(const p of ['/sw.js','/icons/icon-180.png','/icons/badge-96.png'])assert.strictEqual((await get(p)).s,200,p);assert.strictEqual((await get('/api/vapid')).s,404,'no helper without --push');});
  srv.kill();
  // --push: the same helper as on Cloudflare, at /api, with throwaway keys written to a temp file for tools/daily.js --local
  const p2=port+1,s2=spawn(process.execPath,[path.join(__dirname,'..','tools','serve.js'),String(p2),'--push']);let out='';s2.stdout.on('data',d=>out+=d);
  await new Promise(ok=>{const w=()=>/preview:/.test(out)?ok():setTimeout(w,50);w();});
  const g2=(p,o={})=>fetch('http://127.0.0.1:'+p2+p,o);
  await check('--push: the local helper gives out its public key and stores a device',async()=>{const k=await (await g2('/api/vapid')).json();assert(/^B[A-Za-z0-9_-]{86}$/.test(k.key),JSON.stringify(k));
    const file=/--local="([^"]+)"/.exec(out)[1],L=JSON.parse(fs.readFileSync(file,'utf8'));assert.strictEqual(require('../tools/webpush.js').publicFrom(L.privateKey),k.key);
    const e=require('crypto').createECDH('prime256v1');e.generateKeys();
    const r=await g2('/api/sub',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://localhost:'+p2},body:JSON.stringify({sub:{endpoint:'https://fcm.googleapis.com/fcm/send/t',keys:{p256dh:e.getPublicKey().toString('base64url'),auth:require('crypto').randomBytes(16).toString('base64url')}},favs:['hype']})});
    assert.strictEqual(r.status,200);const l=await (await g2('/api/subs',{headers:{Authorization:'Bearer '+L.admin}})).json();assert.strictEqual(l.subs.length,1);assert.deepStrictEqual(l.subs[0].favs,['hype']);});
  s2.kill();console.log(failures?failures+' check(s) failed':'All checks passed');process.exit(failures?1:0);
});
setTimeout(()=>{console.log('FAIL  server did not start');srv.kill();process.exit(1);},5000);
