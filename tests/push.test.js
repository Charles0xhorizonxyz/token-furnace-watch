// Checks the Web Push sender (tools/webpush.js) and the push helper (worker/worker.mjs). Run: node tests/push.test.js (Node 18+)
// No network: the helper runs against an in-memory store, and sends go to a fake push service.
const assert=require('assert'),crypto=require('crypto'),path=require('path'),{pathToFileURL}=require('url');
const wp=require('../tools/webpush.js');
const u=s=>Buffer.from(s,'base64url');
let failures=0;const check=async(n,f)=>{try{await f();console.log('ok   ',n);}catch(e){failures++;console.log('FAIL ',n,'-',e.message);}};

// what a browser does with a push it receives (RFC 8291 §3), written out separately from the sender
function decrypt(body,uaPriv,auth){
  const salt=body.subarray(0,16),idlen=body[20],asPub=body.subarray(21,21+idlen),ct=body.subarray(21+idlen);
  const ua=crypto.createECDH('prime256v1');ua.setPrivateKey(uaPriv);
  const shared=ua.computeSecret(asPub),h=(k,d)=>crypto.createHmac('sha256',k).update(d).digest();
  const ikm=h(h(auth,shared),Buffer.concat([Buffer.from('WebPush: info\0'),ua.getPublicKey(),asPub,Buffer.from([1])])),prk=h(salt,ikm);
  const d=crypto.createDecipheriv('aes-128-gcm',h(prk,Buffer.from('Content-Encoding: aes128gcm\0\x01','binary')).subarray(0,16),h(prk,Buffer.from('Content-Encoding: nonce\0\x01','binary')).subarray(0,12));
  d.setAuthTag(ct.subarray(ct.length-16));const pt=Buffer.concat([d.update(ct.subarray(0,ct.length-16)),d.final()]);
  assert.strictEqual(pt[pt.length-1],2,'last-record delimiter');return pt.subarray(0,pt.length-1).toString();
}
const browser=()=>{const e=crypto.createECDH('prime256v1');e.generateKeys();const auth=crypto.randomBytes(16);
  return {priv:e.getPrivateKey(),auth,sub:{endpoint:'https://fcm.googleapis.com/fcm/send/abc123',keys:{p256dh:e.getPublicKey().toString('base64url'),auth:auth.toString('base64url')}}};};

(async()=>{
 await check('encryption matches the worked example in RFC 8291, Appendix A',()=>{
   const as=crypto.createECDH('prime256v1');as.setPrivateKey(u('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'));
   assert.strictEqual(as.getPublicKey().toString('base64url'),'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8');
   const out=wp.encrypt('When I grow up, I want to be a watermelon',{p256dh:'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',auth:'BTBZMqHH6r4Tts7J_aSIgg'},u('DGv6ra1nlYgDCS1FRnbzlw'),as);
   assert.strictEqual(out.toString('base64url'),'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
   assert.strictEqual(decrypt(out,u('q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94'),u('BTBZMqHH6r4Tts7J_aSIgg')),'When I grow up, I want to be a watermelon');});
 await check('a message encrypted for a browser opens with that browser\'s keys, and differs every time',()=>{const b=browser(),m=JSON.stringify({title:'HYPE · 9 Dec 26: usual',body:'x'.repeat(300)});
   const a1=wp.encrypt(m,b.sub.keys),a2=wp.encrypt(m,b.sub.keys);assert.strictEqual(decrypt(a1,b.priv,b.auth),m);assert(!a1.equals(a2));
   assert.throws(()=>wp.encrypt(m,{p256dh:'AAAA',auth:b.sub.keys.auth}));});
 await check('VAPID: signed for the push service\'s origin, expires within a day, verifies with the public key',()=>{const k=wp.vapidKeys();assert.strictEqual(wp.publicFrom(k.privateKey),k.publicKey);
   const h=wp.vapidHeader('https://fcm.googleapis.com/fcm/send/abc',k.privateKey,'https://example.org/'),m=/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(\S+)$/.exec(h);assert(m,h);
   assert.strictEqual(m[4],k.publicKey);const c=JSON.parse(u(m[2]));assert.strictEqual(c.aud,'https://fcm.googleapis.com');assert.strictEqual(c.sub,'https://example.org/');assert(c.exp-Date.now()/1000<=86400&&c.exp>Date.now()/1000);
   const pub=u(k.publicKey),key=crypto.createPublicKey({format:'jwk',key:{kty:'EC',crv:'P-256',x:pub.subarray(1,33).toString('base64url'),y:pub.subarray(33).toString('base64url')}});
   assert(crypto.verify('sha256',Buffer.from(m[1]+'.'+m[2]),{key,dsaEncoding:'ieee-p1363'},u(m[3])));
   assert(!h.includes(k.privateKey),'the private key never leaves');});
 await check('send(): one POST with the encryption headers; the service\'s status comes back',async()=>{const b=browser(),k=wp.vapidKeys();let got;
   const st=await wp.send(b.sub,{title:'t',body:'b'},{privateKey:k.privateKey,subject:'https://example.org/',topic:'tfw-hype!'},async(url,o)=>{got={url,o};return {status:201};});
   assert.strictEqual(st,201);assert.strictEqual(got.url,b.sub.endpoint);assert.strictEqual(got.o.headers['Content-Encoding'],'aes128gcm');assert.strictEqual(got.o.headers.Topic,'tfw-hype');
   assert.deepStrictEqual(JSON.parse(decrypt(got.o.body,b.priv,b.auth)),{title:'t',body:'b'});});

 const W=await import(pathToFileURL(path.join(__dirname,'..','worker','worker.mjs')).href);
 const kv=new Map(),env={ORIGINS:'https://site.example',ADMIN_TOKEN:'admin-secret-token',VAPID_PUBLIC:'PUBKEY',SUBS:{async get(k){return kv.get(k)??null;},async put(k,v){kv.set(k,v);},async delete(k){kv.delete(k);},
   async list({prefix,cursor}){const ks=[...kv.keys()].filter(k=>k.startsWith(prefix)).sort(),i=cursor?+cursor:0;return {keys:ks.slice(i,i+2).map(name=>({name})),list_complete:i+2>=ks.length,cursor:String(i+2)};}}};
 const call=(m,p,body,h={})=>W.handle(new Request('https://helper.example'+p,{method:m,headers:{'Content-Type':'application/json',...h},body:body==null?undefined:typeof body==='string'?body:JSON.stringify(body)}),env);
 const B=browser();
 await check('helper: gives out the public key, and answers the site\'s origin only',async()=>{const r=await call('GET','/vapid',null,{Origin:'https://site.example'});assert.strictEqual((await r.json()).key,'PUBKEY');
   assert.strictEqual(r.headers.get('Access-Control-Allow-Origin'),'https://site.example');assert.strictEqual((await call('GET','/vapid',null,{Origin:'https://evil.example'})).headers.get('Access-Control-Allow-Origin'),null);
   assert.strictEqual((await call('POST','/sub',{sub:B.sub,favs:['hype']},{Origin:'https://evil.example'})).status,403);
   const pre=await call('OPTIONS','/sub',null,{Origin:'https://site.example'});assert.strictEqual(pre.status,204);assert(/POST/.test(pre.headers.get('Access-Control-Allow-Methods')));});
 await check('helper: stores a device with only the fields it needs, cleaned',async()=>{
   const r=await call('POST','/sub',{sub:{...B.sub,extra:'x'},favs:['hype','eth','hype','<b>','x'.repeat(40)],bars:{hype:[80,20],eth:[99,1],uni:[80,20]},mode:'notable',name:'Bob',email:'b@x'},{Origin:'https://site.example'});
   assert.strictEqual(r.status,200);assert.strictEqual(kv.size,1);const v=JSON.parse([...kv.values()][0]);
   assert.deepStrictEqual(Object.keys(v).sort(),['at','bars','endpoint','favs','keys','mode']);assert.deepStrictEqual(v.favs,['hype','eth']);assert.deepStrictEqual(v.bars,{hype:[80,20]});assert.strictEqual(v.mode,'notable');
   assert.strictEqual((await call('POST','/sub',{sub:B.sub,favs:['eth']})).status,200);assert.strictEqual(kv.size,1,'same device updates in place');assert.strictEqual(JSON.parse([...kv.values()][0]).mode,'daily');});
 await check('helper: refuses addresses that aren\'t push services, bad keys, junk and oversized bodies',async()=>{
   for(const ep of ['https://evil.example/x','http://fcm.googleapis.com/x','https://fcm.googleapis.com.evil.example/x','javascript:alert(1)'])assert.strictEqual((await call('POST','/sub',{sub:{...B.sub,endpoint:ep}})).status,400,ep);
   assert.strictEqual((await call('POST','/sub',{sub:{...B.sub,keys:{p256dh:'short',auth:B.sub.keys.auth}}})).status,400);
   assert.strictEqual((await call('POST','/sub','{not json')).status,400);assert.strictEqual((await call('POST','/sub',{sub:B.sub,favs:['a'.repeat(5000)]})).status,400);
   for(const ep of ['https://updates.push.services.mozilla.com/wpush/v2/x','https://web.push.apple.com/x','https://wns2-db5p.notify.windows.com/w/?token=x'])assert(W.clean({sub:{...B.sub,endpoint:ep}}),ep);
   assert.strictEqual(kv.size,1);});
 await check('helper: the device list and removals need the admin token',async()=>{for(let i=0;i<4;i++)await call('POST','/sub',{sub:{...browser().sub,endpoint:'https://fcm.googleapis.com/fcm/send/d'+i},favs:['hype']});
   assert.strictEqual((await call('GET','/subs')).status,403);assert.strictEqual((await call('GET','/subs',null,{Authorization:'Bearer wrong-token-xxxxxxxx'})).status,403);
   const l=await (await call('GET','/subs',null,{Authorization:'Bearer admin-secret-token'})).json();assert.strictEqual(l.subs.length,5,'all pages read');assert(l.subs.every(s=>/^[0-9a-f]{32}$/.test(s.id)&&s.keys&&s.endpoint));
   assert.strictEqual((await call('POST','/drop',{ids:[l.subs[0].id]})).status,403);assert.strictEqual((await (await call('POST','/drop',{ids:[l.subs[0].id,'../x']},{Authorization:'Bearer admin-secret-token'})).json()).dropped,1);assert.strictEqual(kv.size,4);});
 await check('helper: "Turn off" removes the device',async()=>{assert.strictEqual((await call('POST','/unsub',{endpoint:B.sub.endpoint})).status,200);
   assert(![...kv.values()].some(v=>JSON.parse(v).endpoint===B.sub.endpoint));assert.strictEqual((await call('GET','/nope')).status,404);});
 await check('helper: without a VAPID key it says it isn\'t set up',async()=>{const r=await W.handle(new Request('https://h.example/vapid'),{...env,VAPID_PUBLIC:''});assert.strictEqual(r.status,503);});
 // daily timer: asks GitHub to start "Daily readings" on main
 await check('timer: starts the Daily readings workflow on main with the token, and nothing else',async()=>{const calls=[];
   const r=await W.dispatch({GH_DISPATCH_TOKEN:'gh-secret',GH_REPO:'Owner/repo'},async(url,o)=>{calls.push({url,o});return {status:204};},async()=>{});
   assert.deepStrictEqual(r,{ok:true,status:204});assert.strictEqual(calls.length,1);
   assert.strictEqual(calls[0].url,'https://api.github.com/repos/Owner/repo/actions/workflows/daily-readings.yml/dispatches');
   assert.strictEqual(calls[0].o.method,'POST');assert.strictEqual(calls[0].o.headers.Authorization,'Bearer gh-secret');assert(calls[0].o.headers['User-Agent']);
   assert.deepStrictEqual(JSON.parse(calls[0].o.body),{ref:'main'});});
 await check('timer: retries GitHub errors and network failures, not a refused token; does nothing until set up',async()=>{let n=0;
   let r=await W.dispatch({GH_DISPATCH_TOKEN:'t',GH_REPO:'O/r'},async()=>{n++;if(n===1)throw new Error('network');return {status:n===2?502:204};},async()=>{});
   assert.deepStrictEqual(r,{ok:true,status:204});assert.strictEqual(n,3);n=0;
   r=await W.dispatch({GH_DISPATCH_TOKEN:'t',GH_REPO:'O/r'},async()=>{n++;return {status:401};},async()=>{});assert.deepStrictEqual(r,{ok:false,status:401});assert.strictEqual(n,1);
   n=0;r=await W.dispatch({GH_REPO:'O/r'},async()=>{n++;return {status:204};});assert.strictEqual(r.ok,false);assert.strictEqual(n,0);
   let waited=null;await W.default.scheduled({}, {}, {waitUntil(p){waited=p;}});await waited; // not set up: no error
   });
 console.log(failures?failures+' check(s) failed':'All checks passed');process.exit(failures?1:0);
})();
