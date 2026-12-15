// Token Furnace Watch push helper (Cloudflare Worker + KV). It only keeps the list of devices that turned
// daily readings on: each entry is an anonymous push address with its keys, the device's favourites, its
// above / below-usual bars and its mode (every day / unusual days). No names, emails, IPs or API keys.
// The daily GitHub job reads the list (with ADMIN_TOKEN), encrypts and sends the readings itself, and
// asks the helper to drop addresses the push services report as gone.
//
//   GET  /vapid        public: the site's VAPID public key, which browsers need to subscribe
//   POST /sub          public: add or update this device   {sub:{endpoint,keys:{p256dh,auth}}, favs, bars, mode}
//   POST /unsub        public: remove this device          {endpoint}
//   GET  /subs         admin:  every device, for the daily job
//   POST /drop         admin:  remove devices by id        {ids:[…]}
//
// Daily timer (wrangler.toml [triggers], 07:15 UTC): asks GitHub to start the "Daily readings" job, because GitHub's own
// schedule started it 15-20 hours late. Needs secret GH_DISPATCH_TOKEN (fine-grained, this repository only, "Actions:
// read and write" only) and var GH_REPO; without them the timer does nothing.
//
// Bindings: KV namespace SUBS; secrets ADMIN_TOKEN, VAPID_PUBLIC, GH_DISPATCH_TOKEN; vars ORIGINS (comma-separated
// allowed origins), GH_REPO.
const PUSH_HOSTS=/^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.apple\.com)\//;
const SYM=/^[a-z0-9]{1,12}$/, MAX_BODY=4096, MAX_FAVS=40;
const enc=new TextEncoder();

async function idOf(endpoint){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(endpoint)));return [...h.slice(0,16)].map(b=>b.toString(16).padStart(2,'0')).join('');}
// compare without leaking how much of the token matched
function same(a,b){a=enc.encode(String(a));b=enc.encode(String(b));if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a[i]^b[i];return d===0;}
const b64uOk=(s,min,max)=>typeof s==='string'&&/^[A-Za-z0-9_-]+=*$/.test(s)&&s.length>=min&&s.length<=max;

// accepts only what the page sends, in the shape it sends it; anything else is refused
export function clean(body){
  const s=body&&body.sub;
  if(!s||typeof s.endpoint!=='string'||s.endpoint.length>1000||!PUSH_HOSTS.test(s.endpoint))return null;
  if(!s.keys||!b64uOk(s.keys.p256dh,80,100)||!b64uOk(s.keys.auth,16,32))return null;
  const favs=Array.isArray(body.favs)?[...new Set(body.favs.filter(x=>typeof x==='string'&&SYM.test(x)))].slice(0,MAX_FAVS):[];
  const bars={};
  if(body.bars&&typeof body.bars==='object')for(const [k,v] of Object.entries(body.bars)){
    if(SYM.test(k)&&favs.includes(k)&&Array.isArray(v)&&v.length===2&&v.every(Number.isInteger)&&v[0]>=50&&v[0]<=97&&v[1]>=3&&v[1]<=50)bars[k]=v;}
  return {endpoint:s.endpoint,keys:{p256dh:s.keys.p256dh,auth:s.keys.auth},favs,bars,mode:body.mode==='notable'?'notable':'daily'};
}

export async function handle(req,env){
  const url=new URL(req.url),path=url.pathname.replace(/^\/api/,'').replace(/\/$/,'')||'/';
  const origins=String(env.ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean),origin=req.headers.get('Origin');
  const cors=origin&&origins.includes(origin)?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{};
  const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...cors}});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400'}});
  const admin=()=>env.ADMIN_TOKEN&&same(req.headers.get('Authorization')||'','Bearer '+env.ADMIN_TOKEN);
  const body=async()=>{const t=await req.text();if(t.length>MAX_BODY)throw new Error('too big');return JSON.parse(t);};
  try{
    if(req.method==='GET'&&path==='/vapid')return env.VAPID_PUBLIC?json({key:env.VAPID_PUBLIC}):json({error:'not set up'},503);
    if(req.method==='POST'&&path==='/sub'){
      if(origin&&!cors['Access-Control-Allow-Origin'])return json({error:'origin'},403);
      const c=clean(await body());if(!c)return json({error:'bad subscription'},400);
      const id=await idOf(c.endpoint);await env.SUBS.put('s:'+id,JSON.stringify({...c,at:Date.now()}));return json({ok:true});}
    if(req.method==='POST'&&path==='/unsub'){
      const b=await body();if(!b||typeof b.endpoint!=='string')return json({error:'bad request'},400);
      await env.SUBS.delete('s:'+await idOf(b.endpoint));return json({ok:true});}
    if(req.method==='GET'&&path==='/subs'){
      if(!admin())return json({error:'forbidden'},403);
      const out=[];let cursor;
      do{const l=await env.SUBS.list({prefix:'s:',cursor});for(const k of l.keys){const v=await env.SUBS.get(k.name);if(v)out.push({id:k.name.slice(2),...JSON.parse(v)});}cursor=l.list_complete?null:l.cursor;}while(cursor);
      return json({subs:out});}
    if(req.method==='POST'&&path==='/drop'){
      if(!admin())return json({error:'forbidden'},403);
      const b=await body(),ids=Array.isArray(b&&b.ids)?b.ids.filter(x=>typeof x==='string'&&/^[0-9a-f]{32}$/.test(x)):[];
      for(const id of ids)await env.SUBS.delete('s:'+id);return json({ok:true,dropped:ids.length});}
    return json({error:'not found'},404);
  }catch(e){return json({error:'bad request'},400);}
}
// Starts the "Daily readings" workflow on main. GitHub answers 204 when it accepted; 5xx or a network error is retried twice.
export async function dispatch(env,fetchFn=fetch,wait=ms=>new Promise(r=>setTimeout(r,ms))){
  if(!env.GH_DISPATCH_TOKEN||!env.GH_REPO)return {ok:false,status:0,why:'not set up'};
  let status=0;
  for(let i=0;i<3;i++){
    if(i)await wait(10000);
    try{const r=await fetchFn('https://api.github.com/repos/'+env.GH_REPO+'/actions/workflows/daily-readings.yml/dispatches',{method:'POST',
      headers:{Authorization:'Bearer '+env.GH_DISPATCH_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'furnace-watch-push','Content-Type':'application/json'},
      body:JSON.stringify({ref:'main'})});status=r.status;}catch(e){status=0;}
    if(status===204)return {ok:true,status};
    if(status&&status<500)break; // 401/403/404/422: retrying won't help
  }
  return {ok:false,status};
}
export default {fetch:handle,
  // a failed start shows as an error in the Worker's logs; GitHub's own (late) schedule still sends the readings then
  scheduled(ev,env,ctx){ctx.waitUntil(dispatch(env).then(r=>{if(!r.ok&&r.why!=='not set up')throw new Error('GitHub did not start Daily readings: HTTP '+r.status);}));}};
