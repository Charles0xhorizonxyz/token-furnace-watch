// Daily post for the Telegram channel and X. Runs the page's own code without a browser (like tools/daily.js), reads
// one day per token, the deposits of the protocols with a deposits card (DefiLlama), and writes one post: notable burn
// days (unusual, burn day, overdue), big deposit moves, and, when a key is available, the net-burn leaders.
// Telegram gets the full post; X gets a version under 280 characters, without a link (X charges more for links).
//
// Run: node tools/social.js [--dry]
//   --dry   print both posts, send nothing
// Env (GitHub secrets / variables; a channel whose settings are missing is skipped):
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT (the group, e.g. @tokenfurnace), TELEGRAM_THREAD (optional: the topic's id,
//   for a group with Topics; without it the post goes to General)
//   X_CLIENT_ID, X_CLIENT_SECRET, X_REFRESH_TOKEN (OAuth 2.0), GH_SECRETS_TOKEN (saves each new refresh token)
//   ALCHEMY_KEY (optional): include the tokens read through a key; without it, only the keyless ones
//   SITE_URL (default https://tokenfurnace.org/)
const fs=require('fs'),path=require('path');
const DRY=process.argv.includes('--dry');
const E=process.env,SITE=(E.SITE_URL||'https://tokenfurnace.org/').replace(/#.*$/,'');
const DAY=864e5;

// ---- the page's code, with just enough of a page to run ----
function loadPage(key){
  const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  const code=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];
  const els={};
  const mk=id=>els[id]||(els[id]=(()=>{const e={id,innerHTML:'',textContent:'',value:'',className:'',dataset:{},hidden:false,attrs:{},style:{},
    setAttribute(a,v){this.attrs[a]=String(v);},getAttribute(a){return this.attrs[a];},removeAttribute(a){delete this.attrs[a];},focus(){},select(){},
    tBodies:[{innerHTML:''}],tHead:{rows:[{cells:[]}]}};return e;})());
  globalThis.document={getElementById:mk};globalThis.window={};
  globalThis.localStorage={_s:{},getItem(k){return this._s[k]||null;},setItem(k,v){this._s[k]=v;},removeItem(k){delete this._s[k];}};
  if(key)localStorage._s['furnacewatch.v1']=JSON.stringify({key}); // read like a visitor with a key; never printed
  const api={};globalThis.__social=api;
  eval(code.trim().replace(/^\{/,'').replace(/\}\s*$/,'')+';Object.assign(__social,{refresh,analyse,reading,dustRule,TOKENS,keyless,dkey,slug,DEP,depModel,fm,fmt,usd});');
  return api;
}

// ---- what happened: readings and deposit moves ----
const firstSentence=s=>String(s).split(/(?<=\.)\s/)[0];
async function collect(api,{withKey}){
  await api.refresh();
  const now=Date.now(),burns=[],ranked=[],latest=[],last={},total={usd:0,n:0};
  for(const t of api.TOKENS){
    if(!withKey&&!api.keyless(t))continue;
    const a=api.analyse(t);if(!a||!a.has)continue;
    if(a.yr!=null&&isFinite(a.yr))ranked.push({t,yr:a.yr});
    const day=api.dkey(now-(t.src==='llama'?2:1)*DAY),R=api.reading(t,a,day); // the same day as the phone readings
    if(R&&R.notable)burns.push({sym:t.sym,label:R.label,text:firstSentence(R.text),slug:api.slug(t),
      kind:R.kind,net:R.net,burned:R.burned,minted:R.minted,mid:R.mid,since:R.since,gap:R.gap,price:a.price||null});
    // for the site's highlights: what burned on that day, and each token's latest burn
    const D=a.D,price=a.price,bd=D[day];
    if(bd&&api.dustRule(D,price,day).real(bd[0])){total.n++;if(price)total.usd+=bd[0]*price;}
    // complete days only: a day still running (today, UTC) understates the burn and can't be set against a usual day
    // dust (a speck sent to the dead address) is not a burn, as in reading()
    const dust=api.dustRule(D,price);
    const ks=Object.keys(D).filter(k=>dust.real(D[k][0])&&k<api.dkey(now)).sort(),lk=ks[ks.length-1];
    if(lk){const ts=a.since!=null?Math.round(now-a.since*DAY):Date.parse(lk+'T23:59:59Z');
      // vs: that burn against the token's usual, in % (the site's green / red marker); null when there is too little history
      const L=api.reading(t,a,lk),base=L&&(L.kind==='burn'?L.burned:L.net),vs=L&&L.mid?Math.round((base-L.mid)/Math.abs(L.mid)*100):null;
      latest.push({sym:t.sym,slug:api.slug(t),amount:D[lk][0],usd:price?D[lk][0]*price:null,day:lk,ts,vs:vs!=null&&isFinite(vs)?vs:null,kind:L?L.kind:null,...(vs!=null&&L.mid<0&&base>0?{nb:true}:{})});last[api.slug(t)]=ts;}
  }
  latest.sort((x,y)=>y.day.localeCompare(x.day)||(y.usd||0)-(x.usd||0));
  ranked.sort((x,y)=>y.yr-x.yr);
  const deposits=[],moves=[];
  for(const [sym,c] of Object.entries(api.DEP)){
    try{const r=await fetch('https://api.llama.fi/protocol/'+encodeURIComponent(c.slug));if(!r.ok)throw new Error('HTTP '+r.status);
      const m=api.depModel(await r.json());if(!m||m.days.length<3)continue;
      const mv=depMove(m),t=api.TOKENS.find(x=>x.sym===sym),sl=t?api.slug(t):sym.toLowerCase();if(mv)deposits.push({sym,title:c.title,slug:sl,...mv});
      const n=m.total.length;moves.push({sym,title:c.title,slug:sl,now:m.total[n-1],prev:m.total[n-2]});
    }catch(e){console.log(sym+' deposits: '+e.message);}
  }
  const bySize=(x,y)=>Math.abs(y.now-y.prev)-Math.abs(x.now-x.prev);moves.sort(bySize);deposits.sort(bySize); // most dollars first
  return {burns,deposits,leaders:withKey?ranked.slice(0,3):[],total,latest,moves,last};
}
// A move worth a line: ±1% on the day (decided by the owner 2026-12-23; it was ±10%). A new 90-day high or low, or a new
// all-time peak, is added when the move is at least 3% (a slow drift sets a "new low" every day and would be noise). m.total ends with "now".
const DEP_MIN=1;
function depMove(m){
  const n=m.total.length,now=m.total[n-1],prev=m.total[n-2],chg=prev>0?(now/prev-1)*100:null;
  const last90=m.total.slice(Math.max(0,n-91),n-1),peak=Math.max(...m.total.slice(0,n-1));
  const why=[],big=chg!=null&&Math.abs(chg)>=3;
  if(!big);
  else if(now>peak)why.push('new all-time high');
  else if(last90.length>=30&&now>Math.max(...last90))why.push('new 90-day high');
  else if(last90.length>=30&&now<Math.min(...last90))why.push('new 90-day low');
  if(chg!=null&&Math.abs(chg)>=DEP_MIN)why.unshift((chg>0?'+':'−')+Math.abs(chg).toFixed(Math.abs(chg)<10?1:0)+'% in a day');
  return why.length?{now,prev,chg,why}:null;
}

// ---- the posts ----
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const LBL={'unusually high':'Unusually high burn','unusually low':'Unusually low burn','burn day':'Burn day','overdue':'Overdue'};
// A token's hashtag (#PUMP): on X and Telegram it links to every post about it.
const tag=sym=>'#'+String(sym).replace(/[^A-Za-z0-9_]/g,'');
// One X line per notable burn, with its figures: "#PUMP: unusually high burn, 1.21B burned ($3.0M), 3.1× a typical day".
// short=true leaves out the comparison, for days when the full lines don't fit in 280 characters.
function xBurn(b,{usd,fm},short){
  const head=tag(b.sym)+': '+(LBL[b.label]||b.label).toLowerCase(),$=v=>b.price?' ('+usd(Math.abs(v)*b.price)+')':'';
  if(b.kind==='gap')return b.since!=null?head+', last burn '+b.since+' days ago'+(b.gap&&!short?', usually every '+Math.round(b.gap):''):head;
  if(b.kind==='burn'&&b.burned>0)return head+', '+fm(b.burned)+' burned'+$(b.burned);
  if(b.kind!=='steady'||b.net==null)return head; // an older record without figures
  const amt=b.net<0?fm(-b.net)+' net minted':fm(b.net)+(b.minted>0?' net':'')+' burned';
  let cmp='';if(!short&&b.mid!=null){const r=b.mid>0&&b.net>0?b.net/b.mid:0;
    cmp=r>=2?', '+(r>=10?Math.round(r):r.toFixed(1))+'× a typical day':' vs '+(b.mid<0?fm(-b.mid)+' net minted':fm(b.mid))+' on a typical day';}
  return head+', '+amt+$(b.net)+cmp;
}
function compose(d,{date,usd,fm=v=>String(Math.round(v))}){
  // "$9.96M held, −$1.49M (−13%) in a day": the balance, then the move in dollars, so a drop never reads as the balance
  const moves=x=>x.why.map(w=>/ in a day$/.test(w)&&x.prev>0?(x.now>=x.prev?'+':'−')+usd(Math.abs(x.now-x.prev))+' ('+w.replace(/ in a day$/,'')+') in a day':w);
  const head='🔥 Token Furnace · '+date;
  // Telegram: everything; every link goes straight to the token's page on the site
  const tg=[ '<b>'+esc(head)+'</b>',''];
  tg.push('<b>Burns</b>');
  if(d.burns.length)for(const b of d.burns)tg.push('• <a href="'+esc(SITE+'#'+b.slug)+'">'+esc(b.sym)+'</a>: '+esc(LBL[b.label]||b.label)+'. '+esc(b.text));
  else tg.push('Quiet day: every token burned within its usual range.');
  tg.push('','<b>Deposits</b>');
  if(d.deposits.length)for(const x of d.deposits)tg.push('• <a href="'+esc(SITE+'#'+x.slug)+'">'+esc(x.title)+'</a>: '+esc(usd(x.now))+' held, '+esc(moves(x).join(', ')));
  else tg.push('No big moves (all within ±'+DEP_MIN+'% on the day).');
  if(d.leaders.length)tg.push('','<b>Net burn per year</b>',d.leaders.map((l,i)=>(i+1)+'. '+esc(l.t.sym)+' '+l.yr.toFixed(1)+'%').join(' · '));
  const tags=[...new Set([...d.burns.map(b=>b.sym),...d.deposits.map(x=>x.sym),...d.leaders.map(l=>l.t.sym)].map(tag))];
  if(tags.length)tg.push('',tags.join(' '));
  // no site footer and no link card (decided by the owner 2026-12-21): the post ends with its hashtags
  // X: the same, short, each token as a hashtag; no link (the profile carries it). Deposits share one line: the day's
  // change in dollars and %. Too long: comparisons go first, then the deposit dollars, then the smallest moves, then burns
  const dep=(x,short)=>{const m=moves(x)[0].replace(/ in a day$/,'');return tag(x.sym)+' '+(short?(m.match(/\(([^)]+)\)$/)||[,m])[1]:m);};
  const build=(nb,nd,shortB,shortD)=>{const xl=[head,...d.burns.slice(0,nb).map(b=>xBurn(b,{usd,fm},shortB))];
    if(nd)xl.push('Deposits, 24h: '+d.deposits.slice(0,nd).map(x=>dep(x,shortD)).join(' · '));
    if(!d.burns.length&&!d.deposits.length)xl.push('Quiet day: burns within their usual range, no big deposit moves.');
    if(d.leaders.length)xl.push('Net burn/yr: '+d.leaders.map(l=>tag(l.t.sym)+' '+l.yr.toFixed(1)+'%').join(' · '));
    return xl.join('\n');};
  let nb=d.burns.length,nd=d.deposits.length,x=build(nb,nd);
  if(xLen(x)>280)x=build(nb,nd,true);
  if(xLen(x)>280)x=build(nb,nd,true,true);
  while(xLen(x)>280&&(nd||nb)){if(nd>1||!nb)nd--;else if(nb>1)nb--;else nd?nd--:nb--;x=build(nb,nd,true,true);}
  return {telegram:tg.join('\n'),x};
}
// X counts most emoji and CJK as 2 characters; everything else here is 1
const xLen=s=>[...s].reduce((n,c)=>n+(c.codePointAt(0)>0x2fff?2:1),0);

// ---- sending ----
// Tries again only when no connection was ever made, so the message can't have arrived: a retry never posts twice.
// A connection lost later may have delivered it: that is reported, not retried. (Telegram missed 2027-01-02: one try, "fetch failed".)
const WAITS=[5000,20000,60000];
function neverConnected(e){const c=e&&e.cause||{},l=[c,...(c.errors||[])];
  return l.some(x=>x.code==='UND_ERR_CONNECT_TIMEOUT'||x.syscall==='connect'||x.syscall==='getaddrinfo');}
async function sendFetch(name,url,opts,waits=WAITS){
  for(let i=0;;i++){try{return await fetch(url,opts);}catch(e){
    const code=e&&e.cause&&e.cause.code||e&&e.name||'unknown',again=neverConnected(e);
    if(!again||i>=waits.length)throw new Error(name+': '+(again?'could not connect after '+(i+1)+' tries':'connection lost, it may or may not have arrived: not tried again')+' ('+code+')');
    console.log(name+': could not connect ('+code+'), trying again in '+waits[i]/1000+' s');await new Promise(r=>setTimeout(r,waits[i]));}}
}
async function sendTelegram(text,waits){
  const r=await sendFetch('Telegram','https://api.telegram.org/bot'+E.TELEGRAM_BOT_TOKEN+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({chat_id:E.TELEGRAM_CHAT,...(E.TELEGRAM_THREAD?{message_thread_id:Number(E.TELEGRAM_THREAD)}:{}),text,parse_mode:'HTML',
      link_preview_options:{is_disabled:true}})},waits); // no link card under the post
  const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error('Telegram '+r.status+' '+(j.description||''));
}
// X, OAuth 2.0 (apps made since Dec 2026 can't use OAuth 1.0a). The access token lasts ~2 hours, so each run trades the
// refresh token for a fresh one. X answers with a new refresh token too and the old one stops working: save() stores it
// (GitHub secret X_REFRESH_TOKEN) before anything is posted, so the next morning has it even if posting fails.
const X_TOKEN_URL='https://api.x.com/2/oauth2/token',X_POST_URL='https://api.x.com/2/tweets';
async function xAccess({clientId,clientSecret,refresh,save}){
  const r=await sendFetch('X token refresh',X_TOKEN_URL,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',
    Authorization:'Basic '+Buffer.from(clientId+':'+clientSecret).toString('base64')},
    body:new URLSearchParams({grant_type:'refresh_token',refresh_token:refresh,client_id:clientId}).toString()});
  const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.access_token)throw new Error('X token refresh '+r.status+' '+(j.error||'')+' '+(j.error_description||'')+
    ': the refresh token no longer works. Run tools/bot-secrets.ps1 (choice 1) to sign the bot in again.');
  if(j.refresh_token&&j.refresh_token!==refresh)await save(j.refresh_token);
  if(j.scope)console.log('X: token scopes: '+j.scope); // posting needs tweet.write (plus tweet.read, users.read)
  return j.access_token;
}
async function sendX(text,opts){
  const token=await xAccess(opts);
  const r=await sendFetch('X',X_POST_URL,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({text})});
  if(!r.ok)throw new Error('X '+r.status+' '+(await r.text()).slice(0,300)+(r.status===403?' (403: the token may lack tweet.write, see its scopes above; tools/bot-secrets.ps1 choice 1 gets one that has it)':''));
}
// Stores the new refresh token as a GitHub secret (gh is on GitHub's runners). GH_SECRETS_TOKEN: fine-grained, this repo,
// "Secrets: read and write" only. The value goes in on stdin and is masked in the log first.
function saveRefresh(v){
  if(process.env.GITHUB_ACTIONS)console.log('::add-mask::'+v);
  if(!E.GH_SECRETS_TOKEN||!E.GITHUB_REPOSITORY)throw new Error('X: GH_SECRETS_TOKEN missing, so the new refresh token could not be saved; nothing posted');
  const p=require('child_process').spawnSync('gh',['secret','set','X_REFRESH_TOKEN','--repo',E.GITHUB_REPOSITORY],
    {input:v,env:{...process.env,GH_TOKEN:E.GH_SECRETS_TOKEN},encoding:'utf8'});
  if(p.status!==0)throw new Error('X: saving the new refresh token failed ('+((p.stderr||'').trim().slice(0,200))+'); nothing posted. Run tools/bot-secrets.ps1 (choice 1) to sign the bot in again.');
  console.log('X: new refresh token saved');
}

// data/daily.json for the site: today's highlights plus the last 30 days of posts (structured, not HTML).
function dailyFile(prev,d,{day,date,withKey,now=Date.now()}){
  const rec={day,date,depMin:DEP_MIN,total:d.total,burns:d.burns,deposits:d.deposits,leaders:(d.leaders||[]).map(l=>({sym:l.t.sym,slug:l.slug||l.t.sym.toLowerCase(),yr:l.yr}))};
  const days=[rec,...((prev&&prev.days)||[]).filter(x=>x.day!==day)].sort((a,b)=>b.day.localeCompare(a.day)).slice(0,30);
  return {generated:new Date(now).toISOString(),withKey,latest:d.latest.slice(0,12),moves:d.moves,last:d.last,days};
}
module.exports={dailyFile,compose,depMove,xLen,xAccess,sendX,sendTelegram};

if(require.main===module)(async()=>{
  const key=(E.ALCHEMY_KEY||'').trim(),api=loadPage(key);
  const d=await collect(api,{withKey:!!key});
  const date=new Date(Date.now()-DAY).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const p=compose(d,{date,usd:api.usd,fm:api.fm});
  if(E.DAILY_OUT){ // the site's daily highlights (the workflow commits it); written before posting, so a failed post still updates the site
    for(const l of d.leaders)l.slug=api.slug(l.t);
    let prev=null;try{prev=JSON.parse(fs.readFileSync(E.DAILY_OUT,'utf8'));}catch(e){}
    fs.mkdirSync(path.dirname(E.DAILY_OUT),{recursive:true});
    fs.writeFileSync(E.DAILY_OUT,JSON.stringify(dailyFile(prev,d,{day:api.dkey(Date.now()-DAY),date,withKey:!!key}))+'\n');
    console.log('Site highlights written: '+E.DAILY_OUT);
  }
  console.log('--- Telegram ---\n'+p.telegram+'\n--- X ('+xLen(p.x)+' characters) ---\n'+p.x);
  if(DRY)return;
  let fail=0;
  if(E.TELEGRAM_BOT_TOKEN&&E.TELEGRAM_CHAT){try{await sendTelegram(p.telegram);console.log('Telegram: posted');}catch(e){fail++;console.log(e.message);}}
  else console.log('Telegram: not set up (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT), skipped');
  if(E.X_CLIENT_ID&&E.X_CLIENT_SECRET&&E.X_REFRESH_TOKEN){try{await sendX(p.x,{clientId:E.X_CLIENT_ID,clientSecret:E.X_CLIENT_SECRET,
    refresh:E.X_REFRESH_TOKEN.trim(),save:saveRefresh});console.log('X: posted');}catch(e){fail++;console.log(e.message);}}
  else console.log('X: not set up (X_CLIENT_ID, X_CLIENT_SECRET, X_REFRESH_TOKEN), skipped');
  process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
