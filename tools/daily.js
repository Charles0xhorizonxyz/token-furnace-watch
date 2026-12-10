// Daily phone readings. Runs the page's own code without a browser and without a key, reads one day for every token
// that loads without a key (HYPE, PUMP, BONK, CAKE, ETH), then sends each device that turned readings on its own
// notifications: its favourites, labelled with its own bars, every day or only on unusual days.
// The readings and the notification text come from index.html (reading(), labelFor(), pushNotes()), so phone and site agree.
//
// Run: node tools/daily.js [--dry] [--only=hype,eth] [--local=<file>]
//   --dry    print the readings (and, with a helper, what each device would get) without sending
//   --only   limit to some tokens, e.g. for a test
//   --local  use the local preview helper (node tools/serve.js 8080 --push writes <file>)
// Env: SITE_URL (links), PUSH_API (the helper's address), PUSH_ADMIN_TOKEN and VAPID_PRIVATE (GitHub secrets). Node 18+.
const fs=require('fs'),path=require('path'),webpush=require('./webpush.js');
const arg=n=>(process.argv.find(x=>x.startsWith('--'+n+'='))||'').slice(n.length+3);
const DRY=process.argv.includes('--dry');
const ONLY=arg('only').toLowerCase().split(',').filter(Boolean);
const LOCAL=arg('local')?JSON.parse(fs.readFileSync(arg('local'),'utf8')):null;
const SITE=LOCAL?LOCAL.site:process.env.SITE_URL||'https://charles0xhorizonxyz.github.io/token-furnace-watch/';
const API=(LOCAL?LOCAL.api:process.env.PUSH_API||'').replace(/\/$/,'');
const ADMIN=LOCAL?LOCAL.admin:process.env.PUSH_ADMIN_TOKEN||'';
const PRIV=LOCAL?LOCAL.privateKey:process.env.VAPID_PRIVATE||'';
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const code=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];

// just enough of a page for the script to run: every element exists and swallows what is written to it
const els={};
const mk=id=>els[id]||(els[id]=(()=>{const e={id,innerHTML:'',textContent:'',value:'',className:'',dataset:{},hidden:false,attrs:{},style:{},
  setAttribute(a,v){this.attrs[a]=String(v);},getAttribute(a){return this.attrs[a];},removeAttribute(a){delete this.attrs[a];},focus(){},select(){},
  tBodies:[{innerHTML:''}],tHead:{rows:[{cells:[]}]}};return e;})());
globalThis.document={getElementById:mk};
globalThis.window={};
globalThis.localStorage={_s:{},getItem(k){return this._s[k]||null;},setItem(k,v){this._s[k]=v;},removeItem(k){delete this._s[k];}};

const api={};globalThis.__daily=api;
eval(code.trim().replace(/^\{/,'').replace(/\}\s*$/,'')+';Object.assign(__daily,{refresh,analyse,reading,labelFor,pushNotes,TOKENS,pushable,dkey,slug});');

async function helper(p,body){
  const r=await fetch(API+p,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+ADMIN,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  if(!r.ok)throw new Error('helper '+p+' answered '+r.status);return r.json();
}

(async()=>{
  await api.refresh(); // the page starts one refresh by itself; this waits for it
  const now=Date.now(),DAY=864e5,R={};
  for(const t of api.TOKENS.filter(api.pushable).filter(t=>!ONLY.length||ONLY.includes(api.slug(t)))){
    // a fixed day per token, so a reading is never repeated or skipped: DefiLlama-based tokens lag a day
    const day=api.dkey(now-(t.src==='llama'?2:1)*DAY),a=api.analyse(t),x=api.reading(t,a,day);
    if(!x||!a.D[day]){console.log(t.sym+': no data for '+day+', skipped');continue;}
    R[api.slug(t)]=x;console.log(t.sym+' '+day+' | '+x.label+(x.p!=null?' (p'+x.p+')':'')+' | '+x.text);
  }
  if(!API){console.log('no helper set up yet (PUSH_API): readings computed, nothing sent');process.exit(0);}
  if(!DRY&&(!ADMIN||!PRIV)){console.log('PUSH_ADMIN_TOKEN or VAPID_PRIVATE missing: nothing sent');process.exit(1);}
  const {subs}=await helper('/subs');
  let sent=0,failed=0,quiet=0;const gone=[];
  for(const s of subs){
    const list=s.favs.filter(f=>R[f]).map(f=>{const x=R[f],b=s.bars&&s.bars[f]||[75,25];return {t:x.t,R:x,label:api.labelFor(x,b[0],b[1])};})
      .filter(x=>s.mode!=='notable'||x.R.notable);
    if(!list.length){quiet++;continue;}
    for(const n of api.pushNotes(list,SITE)){
      if(DRY){console.log('[dry] device '+s.id.slice(0,6)+'… | '+n.title+' | '+n.body);continue;}
      try{const st=await webpush.send(s,n,{privateKey:PRIV,subject:SITE,topic:'tfw-'+n.tag,urgency:list.some(x=>x.R.notable)?'high':'normal'});
        if(st===404||st===410){gone.push(s.id);break;}if(st<200||st>299)throw new Error('push service '+st);sent++;}
      catch(e){failed++;console.log('device '+s.id.slice(0,6)+'…: send failed, '+e.message);}
    }
  }
  if(gone.length&&!DRY)await helper('/drop',{ids:gone});
  console.log((DRY?'dry run: ':'')+subs.length+' devices, '+sent+' notifications sent, '+quiet+' with nothing today, '+gone.length+' gone and removed, '+failed+' failed');
  process.exit(failed?1:0);
})().catch(e=>{console.log('daily run failed: '+e.message);process.exit(1);});
