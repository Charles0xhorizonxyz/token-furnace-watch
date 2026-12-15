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
//   X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET
//   ALCHEMY_KEY (optional): include the tokens read through a key; without it, only the keyless ones
//   SITE_URL (default https://tokenfurnace.org/)
const fs=require('fs'),path=require('path'),crypto=require('crypto');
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
  eval(code.trim().replace(/^\{/,'').replace(/\}\s*$/,'')+';Object.assign(__social,{refresh,analyse,reading,TOKENS,keyless,dkey,slug,DEP,depModel,fm,fmt,usd});');
  return api;
}

// ---- what happened: readings and deposit moves ----
const firstSentence=s=>String(s).split(/(?<=\.)\s/)[0];
async function collect(api,{withKey}){
  await api.refresh();
  const now=Date.now(),burns=[],ranked=[];
  for(const t of api.TOKENS){
    if(!withKey&&!api.keyless(t))continue;
    const a=api.analyse(t);if(!a||!a.has)continue;
    if(a.yr!=null&&isFinite(a.yr))ranked.push({t,yr:a.yr});
    const day=api.dkey(now-(t.src==='llama'?2:1)*DAY),R=api.reading(t,a,day); // the same day as the phone readings
    if(R&&R.notable)burns.push({sym:t.sym,label:R.label,text:firstSentence(R.text),slug:api.slug(t)});
  }
  ranked.sort((x,y)=>y.yr-x.yr);
  const deposits=[];
  for(const [sym,c] of Object.entries(api.DEP)){
    try{const r=await fetch('https://api.llama.fi/protocol/'+encodeURIComponent(c.slug));if(!r.ok)throw new Error('HTTP '+r.status);
      const m=api.depModel(await r.json());if(!m||m.days.length<3)continue;
      const mv=depMove(m);if(mv)deposits.push({sym,title:c.title,...mv});
    }catch(e){console.log(sym+' deposits: '+e.message);}
  }
  return {burns,deposits,leaders:withKey?ranked.slice(0,3):[]};
}
// A move worth a line: ±10% on the day; or a new 90-day high or low, or a new all-time peak, reached by a move of at
// least 3% on the day (a slow drift sets a "new low" every day and would be noise). m.total ends with "now".
function depMove(m){
  const n=m.total.length,now=m.total[n-1],prev=m.total[n-2],chg=prev>0?(now/prev-1)*100:null;
  const last90=m.total.slice(Math.max(0,n-91),n-1),peak=Math.max(...m.total.slice(0,n-1));
  const why=[],big=chg!=null&&Math.abs(chg)>=3;
  if(!big);
  else if(now>peak)why.push('new all-time high');
  else if(last90.length>=30&&now>Math.max(...last90))why.push('new 90-day high');
  else if(last90.length>=30&&now<Math.min(...last90))why.push('new 90-day low');
  if(chg!=null&&Math.abs(chg)>=10)why.unshift((chg>0?'+':'−')+Math.abs(chg).toFixed(0)+'% in a day');
  return why.length?{now,chg,why}:null;
}

// ---- the posts ----
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const LBL={'unusually high':'Unusually high burn','unusually low':'Unusually low burn','burn day':'Burn day','overdue':'Overdue'};
function compose(d,{date,usd}){
  const head='🔥 Token Furnace · '+date;
  // Telegram: everything, with links to each token's page
  const tg=[ '<b>'+esc(head)+'</b>',''];
  tg.push('<b>Burns</b>');
  if(d.burns.length)for(const b of d.burns)tg.push('• <a href="'+esc(SITE+'#'+b.slug)+'">'+esc(b.sym)+'</a>: '+esc(LBL[b.label]||b.label)+'. '+esc(b.text));
  else tg.push('Quiet day: every token burned within its usual range.');
  tg.push('','<b>Deposits</b>');
  if(d.deposits.length)for(const x of d.deposits)tg.push('• '+esc(x.title)+': '+esc(usd(x.now))+', '+esc(x.why.join(', ')));
  else tg.push('No big moves (all within ±10% on the day).');
  if(d.leaders.length)tg.push('','<b>Net burn per year</b>',d.leaders.map((l,i)=>(i+1)+'. '+esc(l.t.sym)+' '+l.yr.toFixed(1)+'%').join(' · '));
  tg.push('','<a href="'+esc(SITE)+'">tokenfurnace.org</a> · on-chain data');
  // X: the same, short; no link (the profile carries it); lines dropped from the end until it fits
  const xl=[head];
  for(const b of d.burns)xl.push(b.sym+': '+(LBL[b.label]||b.label).toLowerCase());
  for(const x of d.deposits)xl.push(x.sym+' deposits '+usd(x.now)+', '+x.why[0]);
  if(!d.burns.length&&!d.deposits.length)xl.push('Quiet day: burns within their usual range, no big deposit moves.');
  if(d.leaders.length)xl.push('Net burn/yr: '+d.leaders.map(l=>l.t.sym+' '+l.yr.toFixed(1)+'%').join(' · '));
  let x=xl.join('\n');while(xLen(x)>280&&xl.length>2){xl.splice(xl.length-(d.leaders.length?2:1),1);x=xl.join('\n');}
  return {telegram:tg.join('\n'),x};
}
// X counts most emoji and CJK as 2 characters; everything else here is 1
const xLen=s=>[...s].reduce((n,c)=>n+(c.codePointAt(0)>0x2fff?2:1),0);

// ---- sending ----
async function sendTelegram(text){
  const r=await fetch('https://api.telegram.org/bot'+E.TELEGRAM_BOT_TOKEN+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({chat_id:E.TELEGRAM_CHAT,...(E.TELEGRAM_THREAD?{message_thread_id:Number(E.TELEGRAM_THREAD)}:{}),text,parse_mode:'HTML',disable_web_page_preview:true})});
  const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error('Telegram '+r.status+' '+(j.description||''));
}
// OAuth 1.0a (HMAC-SHA1), as X requires for posting as the account. A JSON body is not part of the signature.
const pct=s=>encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
function oauthSign(method,url,params,consumerSecret,tokenSecret){
  const base=[method.toUpperCase(),pct(url),pct(Object.keys(params).sort().map(k=>pct(k)+'='+pct(params[k])).join('&'))].join('&');
  return crypto.createHmac('sha1',pct(consumerSecret)+'&'+pct(tokenSecret||'')).update(base).digest('base64');
}
async function sendX(text){
  const url='https://api.x.com/2/tweets';
  const o={oauth_consumer_key:E.X_API_KEY,oauth_nonce:crypto.randomBytes(16).toString('hex'),oauth_signature_method:'HMAC-SHA1',
    oauth_timestamp:String(Math.floor(Date.now()/1000)),oauth_token:E.X_ACCESS_TOKEN,oauth_version:'1.0'};
  o.oauth_signature=oauthSign('POST',url,o,E.X_API_SECRET,E.X_ACCESS_SECRET);
  const auth='OAuth '+Object.keys(o).sort().map(k=>pct(k)+'="'+pct(o[k])+'"').join(', ');
  const r=await fetch(url,{method:'POST',headers:{Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({text})});
  if(!r.ok)throw new Error('X '+r.status+' '+(await r.text()).slice(0,200));
}

module.exports={compose,depMove,oauthSign,xLen};

if(require.main===module)(async()=>{
  const key=(E.ALCHEMY_KEY||'').trim(),api=loadPage(key);
  const d=await collect(api,{withKey:!!key});
  const date=new Date(Date.now()-DAY).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const p=compose(d,{date,usd:api.usd});
  console.log('--- Telegram ---\n'+p.telegram+'\n--- X ('+xLen(p.x)+' characters) ---\n'+p.x);
  if(DRY)return;
  let fail=0;
  if(E.TELEGRAM_BOT_TOKEN&&E.TELEGRAM_CHAT){try{await sendTelegram(p.telegram);console.log('Telegram: posted');}catch(e){fail++;console.log(e.message);}}
  else console.log('Telegram: not set up (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT), skipped');
  if(E.X_API_KEY&&E.X_API_SECRET&&E.X_ACCESS_TOKEN&&E.X_ACCESS_SECRET){try{await sendX(p.x);console.log('X: posted');}catch(e){fail++;console.log(e.message);}}
  else console.log('X: not set up (X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET), skipped');
  process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
