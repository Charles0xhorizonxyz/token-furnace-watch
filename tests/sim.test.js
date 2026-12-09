// Simulated end-to-end test for Token Furnace Watch. Run: node tests/sim.test.js  (Node 18+)
// Loads the <script> from index.html, mocks the DOM and every network call, then checks the main behaviours.
const fs=require('fs'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const code=scripts[scripts.length-1][1];
const els={};
const mk=id=>els[id]||(els[id]=(()=>{const e={id,innerHTML:'',textContent:'',value:'',className:'',dataset:{},disabled:false,open:false,h:{},scrollIntoView(){},focus(){},
  tBodies:[{innerHTML:''}],tHead:{rows:[{cells:['rank','sym','chain','yr','trend','net30','b30','m30','n1y','gap','since','st'].map(k=>({dataset:{k},attrs:{},setAttribute(a,v){this.attrs[a]=v},removeAttribute(a){delete this.attrs[a]},querySelector(){return {focus(){}}}}))}]}};
  for(const ev of ['onclick','oninput','onkeydown'])Object.defineProperty(e,ev,{set(f){e.h[ev]=f},get(){return e.h[ev]}});return e;})());
global.document={getElementById:mk};global.window={};global.localStorage={_s:{},getItem(k){return this._s[k]||null},setItem(k,v){this._s[k]=v}};
const now=Date.now(),DAY=864e5;let badNet=new Set(['polygon']);
const fillsArr=[];for(let t=now-14*DAY;t<now;t+=30*60e3)fillsArr.push({coin:'@107',side:'B',sz:'200',px:'60',time:t,hash:'0x'+t.toString(16)});
global.fetch=async(u,o)=>{u=String(u);const b=o&&o.body?JSON.parse(o.body):{};
 if(u.includes('coingecko'))return {ok:true,json:async()=>[{id:'pump-fun',current_price:0.0025,circulating_supply:350e9,total_supply:818e9},{id:'bonk',current_price:0.00000195,circulating_supply:88e12,total_supply:88e12},{id:'pancakeswap-token',current_price:1.35,circulating_supply:334e6,total_supply:6.04e9}]};
 if(u.includes('coins.llama.fi')){const pr=[];for(let t=now-370*DAY;t<now;t+=DAY)pr.push({timestamp:Math.floor(t/1000),price:u.includes('pump')?0.0025:u.includes('0x0e09')?1.35:0.000002});return {ok:true,json:async()=>({coins:{x:{prices:pr}}})};}
 if(u.includes('llama.fi/summary')){const ch=[];for(let t=now-400*DAY;t<now-DAY;t+=DAY)ch.push([Math.floor(t/1000),u.includes('pump')?(t>now-30*DAY?600000:400000):u.includes('pancakeswap')?60000:20000]);return {ok:true,json:async()=>({totalDataChart:ch})};}
 if(u.includes('hyperliquid')){let r;
  if(b.type==='spotClearinghouseState')r={balances:[{coin:'HYPE',total:'50000000'}]};
  else if(b.type==='tokenDetails')r={totalSupply:'998581514',circulatingSupply:'300668374',markPx:'60'};
  else if(b.type==='candleSnapshot'){r=[];for(let t=now-380*DAY;t<now;t+=DAY)r.push({t,o:'60',h:'60',l:'60',c:'60'});}
  else if(b.type==='userFillsByTime')r=fillsArr.filter(f=>f.time>=b.startTime).slice(0,2000);
  return {ok:true,json:async()=>r};}
 if(u.includes('alchemy')){const net=u.split('//')[1].split('.')[0];
  if([...badNet].some(n=>net.startsWith(n)))return {ok:false,status:403,json:async()=>({error:{message:'network not enabled'}})};
  if(b.method==='getSlot')return {ok:true,status:200,json:async()=>({result:123})};
  if(b.method==='getTokenSupply')return {ok:true,status:200,json:async()=>({result:{value:{uiAmountString:'817000000000'}}})};
  if(b.method==='eth_blockNumber')return {ok:true,status:200,json:async()=>({result:'0x10'})};
  // simple burns: one burn of 1000 tokens per week to dead
  const p=b.params[0];if(p.fromAddress){if(p.order==='asc'||!p.contractAddresses[0].startsWith('0x1f98'))return {ok:true,status:200,json:async()=>({result:{transfers:[]}})};const tr=[];for(let t=now-2*DAY;t>now-400*DAY;t-=7*DAY)tr.push({blockNum:'0x'+Math.floor(t/1e6).toString(16),hash:'0xm'+t,from:'0x0000000000000000000000000000000000000000',to:'0xfarm',rawContract:{value:'0x'+(990n*10n**18n).toString(16),decimal:'0x12'},metadata:{blockTimestamp:new Date(t).toISOString()}});return {ok:true,status:200,json:async()=>({result:{transfers:tr}})};}
  if(!p.toAddress.endsWith('dead')||p.order==='asc')return {ok:true,status:200,json:async()=>({result:{transfers:[]}})};
  const tr=[];for(let t=now-DAY;t>now-400*DAY;t-=7*DAY)tr.push({blockNum:'0x'+Math.floor(t/1e6).toString(16),hash:'0x'+t,from:'0xabc',to:'0x000000000000000000000000000000000000dead',rawContract:{value:'0x'+(1000n*10n**18n).toString(16),decimal:'0x12'},metadata:{blockTimestamp:new Date(t).toISOString()}});
  return {ok:true,status:200,json:async()=>({result:{transfers:tr}})};}
 if(u.includes('dexscreener'))return {ok:true,json:async()=>([])};
 const d=b.params[0].data;let r='0x0';if(d==='0x313ce567')r='0x12';else if(d==='0x18160ddd')r='0x'+(10n**27n).toString(16);else if(d.startsWith('0x70a08231'))r='0x'+(10n**25n).toString(16);
 return {json:async()=>({result:r})};};
eval(code.trim().replace(/^\{/,'').replace(/\}\s*$/,'')+';globalThis.__S=()=>S;globalThis.__refresh=refresh;globalThis.__an=analyse;globalThis.__T=TOKENS;globalThis.__check=checkNets;');
const rowsTxt=()=>els.lb.tBodies[0].innerHTML.split('</tr>').filter(x=>x.includes('<td')).map(r=>r.replace(/<span class="src"[^>]*>rev<\/span>/,'[rev]').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());
let failures=0;const check=(name,fn)=>{try{fn();console.log('ok   ',name);}catch(e){failures++;console.log('FAIL ',name,'-',e.message);}};
setTimeout(async()=>{
 await __refresh();
 check('keyless tokens load without a key',()=>{const r=rowsTxt();for(const s of ['PUMP','BONK','CAKE','HYPE'])assert(r.some(x=>x.includes(s)&&/Regular/.test(x)),s);});
 check('EVM tokens wait for a key',()=>assert(rowsTxt().some(x=>x.includes('USUAL')&&x.includes('Needs key'))));
 __S().key='k';els.key.value='k';await els.saveKey.onclick();await new Promise(r=>setTimeout(r,1500));
 check('network check flags the disabled network',()=>{assert(/✗ Polygon/.test(els.nets.innerHTML.replace(/<[^>]+>/g,'')));assert(/Enable Polygon/.test(els.status.textContent)||/Polygon/.test(els.status.textContent));});
 check('PUMP total supply read on-chain once a key is saved',()=>{const S=__S();S.sel=__T.find(t=>t.sym==='PUMP').id;els.lb.onclick({target:{closest:s=>s==='th[data-k]'?null:{dataset:{id:S.sel}}}});assert(/Total supply \(on-chain\)/.test(els.detail.innerHTML));});
 check('CAKE uses revenue data and stays in single digits',()=>{const a=__an(__T.find(t=>t.sym==='CAKE'));assert(a.yr>0&&a.yr<20,'yr='+a.yr);});
 check('fragile flag shows when mints and burns nearly cancel',()=>assert((els.lb.tBodies[0].innerHTML.match(/class="warn"/g)||[]).length>=1));
 const click=k=>els.lb.onclick({target:{closest:s=>s==='th[data-k]'?{dataset:{k},querySelector(){return {focus(){}}}}:null}});
 check('every column sorts both ways without errors',()=>{for(const k of ['rank','sym','chain','yr','trend','net30','b30','m30','n1y','gap','since','st']){click(k);click(k);}});
 check('sort by token name A→Z',()=>{click('rank');click('sym');const syms=rowsTxt().map(r=>r.split(' ')[1]);assert.deepStrictEqual(syms,[...syms].sort());});
 check('aria-sort set on the active header only',()=>{const on=els.lb.tHead.rows[0].cells.filter(c=>c.attrs['aria-sort']);assert(on.length===1&&on[0].dataset.k==='sym');});
 check('search filters by chain',()=>{els.q.oninput({target:{value:'solana'}});const syms=rowsTxt().map(r=>r.split(' ')[1]).sort();assert.deepStrictEqual(syms,['BONK','PUMP']);});
 check('search with no match shows a message',()=>{els.q.oninput({target:{value:'zzz'}});assert(/No token matches/.test(els.lb.tBodies[0].innerHTML));els.q.oninput({target:{value:''}});});
 check('no undefined/NaN rendered',()=>{assert(!/undefined|NaN/.test(els.lb.tBodies[0].innerHTML));assert(!/undefined|NaN/.test(els.detail.innerHTML));});
 check('every revenue-based token is labelled as an estimate on the board',()=>{const r=rowsTxt();
  for(const t of __T.filter(t=>t.src==='llama'))assert(r.some(x=>x.includes(t.sym)&&x.includes('estimated from revenue')),t.sym);
  assert(r.some(x=>x.includes('HYPE')&&x.includes('partly estimated from revenue')),'HYPE');
  for(const t of __T.filter(t=>t.src!=='llama'&&t.chain!=='hl'))assert(r.some(x=>x.includes(t.sym)&&!x.includes('estimated')),t.sym+' wrongly labelled');});
 check('revenue-based token detail labels its figures as estimates',()=>{const S=__S();for(const t of __T.filter(t=>t.src==='llama')){S.sel=t.id;els.lb.onclick({target:{closest:s=>s==='th[data-k]'?null:{dataset:{id:S.sel}}}});
  const n=(els.detail.innerHTML.match(/estimated from revenue/gi)||[]).length;assert(n>=4,t.sym+' labels='+n);}});
 check('key note says the key goes only to Alchemy and suggests a domain restriction',()=>{assert(/sent only to Alchemy/.test(html));assert(/restrict the key to this site's domain/.test(html));});
 check('storage stays small',()=>assert(localStorage._s['furnacewatch.v1'].length<500000,'bytes='+localStorage._s['furnacewatch.v1'].length));
 console.log(failures?failures+' check(s) failed':'All checks passed');process.exit(failures?1:0);
},20);
