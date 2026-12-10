// Daily phone readings. Runs the page's own code without a browser and without a key, reads yesterday for every
// token that loads without a key (HYPE, PUMP, BONK, CAKE, ETH) and posts one message per token to its ntfy channel.
// The readings and the message text come from index.html (reading(), pushMessage()), so phone and site agree.
// Run: node tools/daily.js [--dry] [--only=hype,eth]   Env: SITE_URL (links in the message), NTFY_URL (default https://ntfy.sh)
// Node 18+. Needs no secrets.
const fs=require('fs'),path=require('path');
const DRY=process.argv.includes('--dry');
const ONLY=(process.argv.find(x=>x.startsWith('--only='))||'').slice(7).toLowerCase().split(',').filter(Boolean); // e.g. --only=hype for a test
const SITE=process.env.SITE_URL||'https://charles0xhorizonxyz.github.io/token-furnace-watch/';
const NTFY=(process.env.NTFY_URL||'https://ntfy.sh').replace(/\/$/,'');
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
eval(code.trim().replace(/^\{/,'').replace(/\}\s*$/,'')+';__daily.refresh=refresh;__daily.analyse=analyse;__daily.reading=reading;__daily.pushMessage=pushMessage;__daily.TOKENS=TOKENS;__daily.pushable=pushable;__daily.dkey=dkey;');

(async()=>{
  await api.refresh(); // the page starts one refresh by itself; this waits for it
  const now=Date.now(),DAY=864e5;let sent=0,failed=0;
  for(const t of api.TOKENS.filter(api.pushable).filter(t=>!ONLY.length||ONLY.includes(t.sym.toLowerCase()))){
    // a fixed day per token, so a message is never repeated or skipped: DefiLlama-based tokens lag a day
    const day=api.dkey(now-(t.src==='llama'?2:1)*DAY),a=api.analyse(t),R=api.reading(t,a,day);
    if(!R||!a.D[day]){console.log(t.sym+': no data for '+day+', skipped');continue;}
    const m=api.pushMessage(t,R,SITE);
    console.log((DRY?'[dry] ':'')+m.topic+' | '+m.title+' | '+m.message);
    if(DRY)continue;
    try{const r=await fetch(NTFY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(m)});
      if(!r.ok)throw new Error('ntfy '+r.status);sent++;}
    catch(e){failed++;console.log(t.sym+': send failed, '+e.message);}
  }
  console.log(DRY?'dry run, nothing sent':sent+' sent, '+failed+' failed');
  process.exit(failed?1:0);
})().catch(e=>{console.log('daily run failed: '+e.message);process.exit(1);});
