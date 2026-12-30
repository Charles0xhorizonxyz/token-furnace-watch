// Simulated end-to-end test for Token Furnace. Run: node tests/sim.test.js  (Node 18+)
// Loads the <script> from index.html, mocks the DOM and every network call, then checks the main behaviours.
const fs=require('fs'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const code=scripts[scripts.length-1][1];
const els={};
const mk=id=>els[id]||(els[id]=(()=>{const e={id,innerHTML:'',textContent:'',value:'',className:'',dataset:{},disabled:false,open:false,h:{},attrs:{},style:{},scrollIntoView(){},focus(){e.focused=true;},
  setAttribute(a,v){this.attrs[a]=String(v)},getAttribute(a){return this.attrs[a]},removeAttribute(a){delete this.attrs[a]},
  tBodies:[{innerHTML:''}],tHead:{rows:[{cells:['rank','sym','chain','yr','trend','net30','b30','m30','n1y','gap','since','st'].map(k=>({dataset:{k},attrs:{},setAttribute(a,v){this.attrs[a]=v},removeAttribute(a){delete this.attrs[a]},querySelector(){return {focus(){}}}}))}]}};
  for(const ev of ['onclick','oninput','onkeydown'])Object.defineProperty(e,ev,{set(f){e.h[ev]=f},get(){return e.h[ev]}});return e;})());
global.document={getElementById:mk};global.window={};global.localStorage={_s:{},getItem(k){return this._s[k]||null},setItem(k,v){this._s[k]=v},removeItem(k){delete this._s[k]}};
const dexHits=[],depHits=[],dead2Hits=[];const now=Date.now(),DAY=864e5,cgHits=[],ultraHits=[],bnbReqs=[],mktHits=[];let mktFail=false,echoUrl=false;let badNet=new Set(['polygon']);
// BNB Chain model: a block every 0.4 s; dead balance grows 60 BNB a day plus a 1.6M Auto-Burn every 91 days
const T0=now-500*DAY,bTs=b=>T0+b*400,bAt=t=>Math.floor((t-T0)/400),burnT=[50,141,232,323,414].map(d=>now-d*DAY);
const deadBal=t=>13e6+60*(t-T0)/DAY+1.6e6*burnT.filter(x=>x<=t).length,wei=v=>'0x'+(BigInt(Math.round(v*1e6))*10n**12n).toString(16);
const bnbOne=x=>{if(x.method==='eth_getBlockByNumber'){const b=x.params[0]==='latest'?bAt(now):parseInt(x.params[0],16);return {number:'0x'+b.toString(16),timestamp:'0x'+Math.floor(bTs(b)/1000).toString(16)};}
  if(x.method==='eth_getBalance')return wei(deadBal(bTs(parseInt(x.params[1],16))));};
const fillsArr=[];for(let t=now-14*DAY;t<now;t+=30*60e3)fillsArr.push({coin:'@107',side:'B',sz:'200',px:'60',time:t,hash:'0x'+t.toString(16)});
global.fetch=async(u,o)=>{u=String(u);const b=o&&o.body?JSON.parse(o.body):{};
 if(u==='https://rpc.hyperliquid.xyz/evm')return {ok:true,json:async()=>({result:wei(332549)})};
 // the morning file for the site's highlights (data/daily.json)
 if(u.startsWith('data/daily.json')){const k=n=>new Date(now-n*DAY).toISOString().slice(0,10);return {ok:true,status:200,json:async()=>({generated:new Date(now).toISOString(),withKey:true,
   latest:[{sym:'HYPE',slug:'hype',amount:24588,usd:1.6e6,day:k(1),ts:now-3600e3},{sym:'OVER',slug:'over',amount:450000,usd:70460,day:k(9),ts:now-9*DAY}],
   moves:[{sym:'AVNT',title:'Veranta USDC vault',slug:'avnt',now:9.96e6,prev:11.45e6},{sym:'ASTER',title:'Aster deposits',slug:'aster',now:4.37e8,prev:4.33e8}],last:{over:now-9*DAY,hype:now-3600e3},
   days:[{day:k(1),date:'16 Dec 2026',total:{usd:2.4e6,n:12},burns:[{sym:'PUMP',slug:'pump',label:'unusually low',text:'130.31M PUMP burned ($235).'},{sym:'BONK',slug:'bonk',label:'unusually low',text:'6.31M BONK burned ($12).'}],
     deposits:[{sym:'AVNT',slug:'avnt',title:'Veranta USDC vault',now:9.96e6,prev:11.45e6,chg:-13,why:['−13% in a day','new 90-day low']}],leaders:[{sym:'PUMP',slug:'pump',yr:19.3}]},
    {day:k(2),date:'15 Dec 2026',total:{usd:1e6,n:3},burns:[],deposits:[],leaders:[]}]})};}
 // DefiLlama protocol figures for the deposits card: Gains (with staking to leave out), Hyperliquid + HLP, Grvt failing
 if(u.startsWith('https://api.llama.fi/protocol/')){const slug=u.split('/protocol/')[1];depHits.push(slug);if(slug==='grvt-bridge')return {ok:false,status:500,json:async()=>({})};
   const pts=[];for(let d=400;d>=0;d--){const ts=Math.floor((now-d*DAY)/1000);pts.push({date:ts,v:slug==='hyperliquid-hlp'?1.4e8:slug==='hyperliquid-bridge'?5.4e9:d<30?2e6:d===300?5e6:1.6e6});}
   const tvl=pts.map(p=>({date:p.date,totalLiquidityUSD:p.v}));
   const tiu=slug==='gains-network'?pts.map(p=>({date:p.date,tokens:{USDC:p.v*0.7,DAI:p.v*0.2,'<img src=x>':p.v*0.1}})):pts.map(p=>({date:p.date,tokens:{USDC:p.v}}));
   const chainTvls=slug==='gains-network'?{Arbitrum:{tvl:tvl.map(p=>({date:p.date,totalLiquidityUSD:p.totalLiquidityUSD*0.75}))},Base:{tvl:tvl.map(p=>({date:p.date,totalLiquidityUSD:p.totalLiquidityUSD*0.25}))},'Arbitrum-staking':{tvl:[{date:pts[400].date,totalLiquidityUSD:9e9}]},staking:{tvl:[{date:pts[400].date,totalLiquidityUSD:9e9}]}}:{'Hyperliquid L1':{tvl}};
   return {ok:true,json:async()=>({name:slug,tvl,tokensInUsd:tiu,chainTvls})};}
 // DefiLlama current prices (fallback when DexScreener has no pair): none in this simulation
 if(u.startsWith('https://coins.llama.fi/prices/current/'))return {ok:true,json:async()=>({coins:u.endsWith('coingecko:overtime')?{'coingecko:overtime':{price:0.15}}:{}})};
 // Dexsport pools history (data/dexsport-pools.json): BNB Chain with two weekly points and today, Base with today only
 if(u.endsWith('data/dexsport-pools.json')){dexHits.push(u);const W=7*86400,m=Math.floor((now/1000-4*86400)/W)*W+4*86400,ts=[m-2*W,m-W,Math.floor(now/1000)];
   return {ok:true,json:async()=>({generated:new Date(now).toISOString(),nowPrices:{},chains:[
    {id:'bsc',name:'BNB Chain',explorer:'https://bscscan.com/address/',rpc:'https://rpc.example/bsc',pools:['0x59fec88dab27afc0836904231cea7a8601343d3a','0xabc6895a47137fcfb6c4dfe974a31e33866dd38b'],weeks:ts,
     tokens:[{s:'USDT',a:'0x55d398326f99059ff775485246999027b3197955',d:18,p:'stable'},{s:'DESU',a:'0x32f1518baace69e85b9e5ff844ebd617c52573ac',d:18,p:'bsc:desu'}],
     amounts:{USDT:[500,1000,1200],DESU:[1e4,2e4,3e4]},usd:{USDT:[500,1000,1200],DESU:[100,200,300]}},
    {id:'base',name:'Base <b>',explorer:'https://basescan.org/address/',rpc:'https://rpc.example/base',noHistory:true,pools:['0xabc6895a47137fcfb6c4dfe974a31e33866dd38b'],weeks:[ts[2]],
     tokens:[{s:'USDC',a:null,d:18,p:'stable'}],amounts:{USDC:[50]},usd:{USDC:[50]}}]})};}
 if(u.startsWith('https://rpc.example/'))return {json:async()=>Array.isArray(b)?b.map(x=>({jsonrpc:'2.0',id:x.id,result:x.method==='eth_getBalance'?'0x'+(60n*10n**18n).toString(16):'0x'+((x.params[0].to.startsWith('0x55d3')?1300n:40000n)*10n**18n).toString(16)})):{}};
 // "check any token" search: CoinGecko search and a coin's contracts
 if(u.includes('/api/v3/search?query=')){const q=decodeURIComponent(u.split('query=')[1]);return {ok:true,json:async()=>({coins:q==='zzzz'?[]:[{id:'dai',symbol:'DAI',name:'Dai',thumb:'https://img.example/dai.png'},{id:'multi',symbol:'MLT',name:'Multi <i>chain</i>',thumb:'javascript:alert(1)'},{id:'native-only',symbol:'NAT',name:'Native'}]})};}
 if(/\/api\/v3\/coins\/(dai|multi|native-only)\?/.test(u)){const id=/coins\/([a-z-]+)\?/.exec(u)[1];
   return {ok:true,json:async()=>({id,name:{dai:'Dai',multi:'Multi',['native-only']:'Native'}[id],platforms:id==='dai'?{ethereum:'0x00000000000000000000000000000000000000CC'}:id==='multi'?{ethereum:'0x'+'1'.padStart(40,'a'),base:'0x'+'2'.padStart(40,'a'),solana:'So1aNa',unknownchain:'0x'+'3'.padStart(40,'a')}:{'':''}})};}
 if(u.includes('coingecko')&&(u.includes('0x320623b8')||u.includes('/coins/reserve-rights-token'))){cgHits.push(u);return {ok:false,status:429,json:async()=>({status:{error_code:429,error_message:'rate limit'}})};}
 if(u.includes('coingecko')&&!u.includes('/coins/markets')){cgHits.push(u);return {ok:true,json:async()=>({id:'mock-coin',image:{small:'https://img.example/x.png'},
   description:{en:'What is Mock? <a href="https://evil.example">Mock</a> is a token. It does things for its users every day. '+'More words here. '.repeat(40)},
   links:{homepage:['javascript:alert(1)','https://example.org/?ref=coingecko&user=x#top'],twitter_screen_name:'mock_x',whitepaper:'javascript:alert(2)'},categories:['Decentralized Exchange (DEX)',null]})};}
 if(u.includes('ultrasound.money')){ultraHits.push(u);if(u.includes('burn-sums'))return {ok:true,json:async()=>({d30:{sum:{eth:6000,usd:1.8e7}}})};
   const sm=[];for(let i=400;i>=0;i--)sm.push({supply:122e6-2700*i,timestamp:new Date(Date.UTC(new Date(now).getUTCFullYear(),new Date(now).getUTCMonth(),new Date(now).getUTCDate())-i*DAY).toISOString()});
   return {ok:true,json:async()=>({since_merge:sm})};}
 if(u.includes('/coins/markets')){mktHits.push(u);if(mktFail)return {ok:false,status:429,json:async()=>({})};}
 if(u.includes('coingecko'))return {ok:true,json:async()=>[{id:'ethereum',current_price:3000,circulating_supply:122e6,total_supply:122e6},{id:'binancecoin',current_price:900,circulating_supply:131.5e6,total_supply:131.5e6},{id:'pump-fun',image:'https://coin-images.coingecko.com/coins/images/1/large/pump.jpg?1',current_price:0.0025,circulating_supply:350e9,total_supply:818e9},{id:'pancakeswap-token',image:'javascript:alert(1)',current_price:1.35,circulating_supply:334e6,total_supply:6.04e9}]};
 if(u.includes('coins.llama.fi')){const pr=[];for(let t=now-370*DAY;t<now;t+=DAY)pr.push({timestamp:Math.floor(t/1000),price:u.includes('pump')?0.0025:u.includes('0x0e09')?1.35:0.000002});return {ok:true,json:async()=>({coins:{x:{prices:pr}}})};}
 if(u.includes('llama.fi/summary')){const ch=[];for(let t=now-400*DAY;t<now-DAY;t+=DAY)ch.push([Math.floor(t/1000),u.includes('pump')?(t>now-30*DAY?600000:400000):u.includes('pancakeswap')?60000:20000]);return {ok:true,json:async()=>({totalDataChart:ch})};}
 if(u.includes('hyperliquid')){let r;
  if(b.type==='spotClearinghouseState')r={balances:[{coin:'HYPE',total:'50000000'}]};
  else if(b.type==='tokenDetails')r={maxSupply:'1000000000',totalSupply:'998581514',circulatingSupply:'300668374',markPx:'60'};
  else if(b.type==='candleSnapshot'){r=[];for(let t=now-380*DAY;t<now;t+=DAY)r.push({t,o:'60',h:'60',l:'60',c:'60'});}
  else if(b.type==='userFillsByTime')r=fillsArr.filter(f=>f.time>=b.startTime).slice(0,2000);
  return {ok:true,json:async()=>r};}
 if(u.includes('alchemy')&&echoUrl)return {ok:false,status:400,json:async()=>({error:{message:'invalid request to '+u}})};
 if(u.includes('alchemy')){const net=u.split('//')[1].split('.')[0];
  if([...badNet].some(n=>net.startsWith(n)))return {ok:false,status:403,json:async()=>({error:{message:'network not enabled'}})};
  if(net.startsWith('bnb')&&(Array.isArray(b)||/^eth_get(Block|Balance)/.test(b.method))){bnbReqs.push(Array.isArray(b)?b.length:1);
    return {ok:true,status:200,json:async()=>Array.isArray(b)?b.map(x=>({jsonrpc:'2.0',id:x.id,result:bnbOne(x)})):{result:bnbOne(b)}};}
  // Linea: transfers come back without a time; burns 1, 8, 15, 22 and 29 days ago, one block every 2 s up to block 5,000,000
  if(net.startsWith('linea')&&b.method==='alchemy_getAssetTransfers'){const p=b.params[0];if(p.order==='asc'||p.fromAddress||!p.toAddress.endsWith('dead'))return {ok:true,status:200,json:async()=>({result:{transfers:[]}})};
    return {ok:true,status:200,json:async()=>({result:{transfers:[1,8,15,22,29].map(d=>({blockNum:'0x'+(5e6-d*43200).toString(16),hash:'0xl'+d,from:'0xabc',to:'0x000000000000000000000000000000000000dead',rawContract:{value:'0x'+(7n*10n**18n).toString(16),decimal:'0x12'}}))}})};}
  if(b.method==='getSlot')return {ok:true,status:200,json:async()=>({result:123})};
  if(b.method==='getTokenSupply')return {ok:true,status:200,json:async()=>({result:{value:{uiAmountString:'817000000000'}}})};
  if(b.method==='eth_blockNumber')return {ok:true,status:200,json:async()=>({result:'0x10'})};
  // simple burns: one burn of 1000 tokens per week to dead
  const p=b.params[0];if(p.fromAddress){if(p.order==='asc'||!p.contractAddresses[0].startsWith('0x1f98'))return {ok:true,status:200,json:async()=>({result:{transfers:[]}})};const tr=[];for(let t=now-2*DAY;t>now-400*DAY;t-=7*DAY)tr.push({blockNum:'0x'+Math.floor(t/1e6).toString(16),hash:'0xm'+t,from:'0x0000000000000000000000000000000000000000',to:'0xfarm',rawContract:{value:'0x'+(990n*10n**18n).toString(16),decimal:'0x12'},metadata:{blockTimestamp:new Date(t).toISOString()}});return {ok:true,status:200,json:async()=>({result:{transfers:tr}})};}
  // SHIB-style burn address: only token 0x00000000000000000000000000000000000000a1 holds a balance there, with one burn of 5,000 three days ago
  if(p.toAddress==='0xdead000000000000000042069420694206942069'){dead2Hits.push(p.contractAddresses[0]);const tr=p.order==='asc'?[]:[{blockNum:'0x'+Math.floor((now-3*DAY)/1e6).toString(16),hash:'0xd2',from:'0xabc',to:'0xdead000000000000000042069420694206942069',rawContract:{value:'0x'+(5000n*10n**18n).toString(16),decimal:'0x12'},metadata:{blockTimestamp:new Date(now-3*DAY).toISOString()}}];return {ok:true,status:200,json:async()=>({result:{transfers:tr}})};}
  if(!p.toAddress.endsWith('dead')||p.order==='asc')return {ok:true,status:200,json:async()=>({result:{transfers:[]}})};
  const tr=[];for(let t=now-DAY;t>now-400*DAY;t-=7*DAY)tr.push({blockNum:'0x'+Math.floor(t/1e6).toString(16),hash:'0x'+t,from:'0xabc',to:'0x000000000000000000000000000000000000dead',rawContract:{value:'0x'+(1000n*10n**18n).toString(16),decimal:'0x12'},metadata:{blockTimestamp:new Date(t).toISOString()}});
  return {ok:true,status:200,json:async()=>({result:{transfers:tr}})};}
 if(u.includes('linea-rpc')&&Array.isArray(b))return {json:async()=>b.map(x=>({jsonrpc:'2.0',id:x.id,result:{timestamp:'0x'+Math.floor((now-(5e6-parseInt(x.params[0],16))*2000)/1000).toString(16)}}))};
 if(u.includes('dexscreener'))return {ok:true,json:async()=>([])};
 if(b.method==='eth_getBalance')return {json:async()=>({result:wei(18.1e6)})};
 // "check any token": 0x…aa has no contract, 0x…bb is a contract without decimals, others are a token "TST" / "Test Token"
 // chain detection: 0x…e1 is a token on Base only, 0x…e2 on Ethereum and Arbitrum
 if(b.method==='eth_getCode'&&(b.params[0]==='0x00000000000000000000000000000000000000e1'||b.params[0]==='0x00000000000000000000000000000000000000e2')){const on=b.params[0]==='0x00000000000000000000000000000000000000e1'?/base-rpc/.test(u):/ethereum-rpc|arbitrum-one-rpc/.test(u);return {json:async()=>({result:on?'0x6080604052':'0x'})};}
 if(b.method==='eth_getCode')return {json:async()=>({result:b.params[0]==='0x00000000000000000000000000000000000000aa'?'0x':b.params[0]==='0x00000000000000000000000000000000000000ee'?'0xef0100'+'5a'.repeat(20):'0x6080604052'})};
 if(b.method==='eth_call'&&b.params[0].to==='0x00000000000000000000000000000000000000bb')return {json:async()=>({error:{message:'execution reverted'}})};
 {const abi=s=>'0x'+(32).toString(16).padStart(64,'0')+s.length.toString(16).padStart(64,'0')+Buffer.from(s).toString('hex').padEnd(64,'0');
  if(b.method==='eth_call'&&b.params[0].data==='0x95d89b41')return {json:async()=>({result:abi('TST')})};
  if(b.method==='eth_call'&&b.params[0].data==='0x06fdde03')return {json:async()=>({result:abi('Test <b>Token</b>')})};}
 const d=b.params[0].data;let r='0x0';if(d==='0x313ce567')r='0x12';else if(d==='0x18160ddd')r='0x'+(10n**27n).toString(16);else if(d==='0x70a08231'+'dead000000000000000042069420694206942069'.padStart(64,'0'))r=b.params[0].to==='0x00000000000000000000000000000000000000a1'?'0x'+(4n*10n**26n).toString(16):'0x0';else if(d.startsWith('0x70a08231'))r='0x'+(10n**25n).toString(16);
 return {json:async()=>({result:r})};};
eval(code.trim().replace(/^\{/,'').replace(/\}\s*$/,'')+';globalThis.__S=()=>S;globalThis.__depModel=depModel;globalThis.__refresh=refresh;globalThis.__an=analyse;globalThis.__T=TOKENS;globalThis.__check=checkNets;globalThis.__go=go;globalThis.__view=()=>view;globalThis.__step=step;globalThis.__order=rankOrder;globalThis.toggleHelp=toggleHelp;globalThis.__renderAll=renderAll;globalThis.__isNew=isNew;globalThis.__burnFig=burnFig;globalThis.__vsChip=vsChip;globalThis.__vsOf=vsOf;globalThis.__dkey=dkey;globalThis.toggleFav=toggleFav;globalThis.__reading=reading;globalThis.__notes=pushNotes;globalThis.__label=labelFor;globalThis.__ckSubmit=ckSubmit;globalThis.__ckPick=pickCoin;globalThis.__reviewUrl=reviewUrl;globalThis.__ckCheck=checkToken;globalThis.__ckIdle=()=>new Promise(ok=>{const w=()=>ckLoading.size?setTimeout(w,5):ok();w();});globalThis.__uncheck=uncheck;globalThis.__abiStr=abiStr;globalThis.__setPending=ids=>{pending=ids==null?null:new Set(ids);};globalThis.__gReset=()=>{geckoCache=null;};');
const rowsTxt=()=>els.lb.tBodies[0].innerHTML.split('</tr>').filter(x=>x.includes('<td')).map(r=>r.replace(/<button class="fav[^>]*>[^<]*<\/button>/g,'').replace(/<span class="src"[^>]*>rev<\/span>/,'[rev]').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());
let failures=0;const check=(name,fn)=>{try{fn();console.log('ok   ',name);}catch(e){failures++;console.log('FAIL ',name,'-',e.message);}};
setTimeout(async()=>{
 await __refresh();
 check('no welcome pop-up: a welcome strip at the top instead, on the board and token pages, not in Settings',()=>{
   assert(!/class="overlay"|role="dialog"/.test(html));assert(/<\/header>\s*<div id="invite" class="card invite" hidden><p><b>Welcome to Token Furnace\.<\/b> Add a free key/.test(html));
   assert.strictEqual(els.invite.hidden,false);__go('#cake');assert.strictEqual(els.invite.hidden,false);__go('#settings');assert.strictEqual(els.invite.hidden,true);__go('#');assert.strictEqual(els.invite.hidden,false);});
 check('board shows the key invitation while no key is set',()=>{assert.strictEqual(els.invite.hidden,false);assert.strictEqual(els.profDot.className,'dot');});
 check('header has no "by 0xhorizon" and the footer links to the website',()=>{assert(!/·\s*by 0xhorizon/i.test(html));assert(/Built by <a href="https:\/\/0xhorizon\.xyz"/.test(html));});
check('the header (beside Settings) links to the Telegram community and to X; Settings links to Telegram',()=>{assert(/<div class="ctl"><a id="tgBtn" class="iconbtn social" href="https:\/\/t\.me\/tokenfurnace"[^>]*aria-label="[^"]+"/.test(html));assert(/<a id="xBtn" class="iconbtn social" href="https:\/\/x\.com\/tokenfurnaceorg"[^>]*>/.test(html));assert(!/<a id="xBtn"[^>]* hidden>/.test(html));assert(!/<footer[^>]*>[^<]*<a href="https:\/\/t\.me/.test(html));assert(/id="communityCard"[^]*?href="https:\/\/t\.me\/tokenfurnace"/.test(html));});
 check('horizontal table scrollbars are hidden, except a thin one on a phone',()=>assert(/\.scroll\{overflow-x:auto;scrollbar-width:none/.test(html)&&/\.scroll::-webkit-scrollbar\{display:none\}/.test(html)&&/@media\(max-width:640px\)\{[^}]*\}[^@]*\.scroll\{scrollbar-width:thin/.test(html)));
check('phone layout: nothing pinned (all columns scroll), filter box on its own line, progress before status, window and swipe notes in the help',()=>{assert(!/position:sticky;left:/.test(html));assert(!/id="winNote"/.test(html)&&/<b>Time window<\/b>: most tokens use 90 days; BNB uses 365/.test(html)&&/swipe the table sideways to see all the columns/.test(html));assert(/\.lbhd #q\{order:3;flex:1 1 100%/.test(html));assert(html.indexOf('id="prog"')<html.indexOf('<div id="status"'));assert(/table\.known\{min-width:640px\}/.test(html));});
 check('Settings replaces Profile in the header; old #profile links still open it',()=>{assert(/<span class="lbl">Settings<\/span>/.test(html)&&!/<span class="lbl">Profile<\/span>/.test(html)&&!/href="#profile"/.test(html));__go('#profile');assert.strictEqual(__view(),'settings');__go('#');});
 check('#settings shows only the settings view',()=>{__go('#settings');assert.strictEqual(__view(),'settings');assert(els.vSettings.hidden===false&&els.vBoard.hidden&&els.vToken.hidden);});
 check('a token address opens its own page with the ranking beside it',()=>{__go('#cake');assert.strictEqual(__view(),'token');assert(els.vToken.hidden===false&&els.vBoard.hidden);
   assert(/CAKE/.test(els.detail.innerHTML));const items=els.railList.innerHTML.match(/class="ri/g)||[];assert.strictEqual(items.length,__T.length);assert(/class="ri sel" href="#cake"/.test(els.railList.innerHTML));});
 check('token page header does not repeat a name equal to the chain',()=>{__go('#hype');assert(!/Hyperliquid\s*·\s*Hyperliquid|<\/span><\/h2><p[^>]*>Hyperliquid ·/.test(els.detail.innerHTML));});
 check('next and previous follow the ranking and wrap around',()=>{const o=__order();__go('#'+o[0].t.sym.toLowerCase());__step(-1);assert.strictEqual(__S().sel,o[o.length-1].t.id);__step(1);assert.strictEqual(__S().sel,o[0].t.id);
   assert(/href="#[a-z]+" aria-label="Previous token/.test(els.tokNav.innerHTML));});
 check('ranking can be filtered from the token page',()=>{els.rq.oninput({target:{value:'pump'}});assert.strictEqual((els.railList.innerHTML.match(/class="ri/g)||[]).length,1);els.rq.oninput({target:{value:''}});});
 check('mobile ranking dock opens and closes',()=>{els.railToggle.onclick();assert(/open/.test(els.rail.className)&&els.railToggle.attrs['aria-expanded']==='true');els.railToggle.onclick();assert.strictEqual(els.rail.className,'rail');});
 await new Promise(r=>setTimeout(r,30));
 check('no Refresh button: data loads with each page load',()=>{assert(!/id="refresh"/.test(html));});
 check('new title, and the "Ranked by" sentence is gone',()=>{assert(/<h1>See what is burnt<\/h1>/.test(html));assert(!/Ranked by/i.test(html));});
 __go('#uni');await new Promise(r=>setTimeout(r,30));
 check('token page shows a CoinGecko profile with website, CoinGecko, explorer and X links',()=>{const d=els.detail.innerHTML;
   for(const s of ['href="https://example.org/"','https://www.coingecko.com/en/coins/mock-coin','Etherscan ↗','https://x.com/mock_x','Profile from CoinGecko','Decentralized Exchange (DEX)'])assert(d.includes(s),s);});
 check('profile homepage drops referral and tracking codes',()=>assert(!/ref=coingecko/.test(els.detail.innerHTML)));
 check('profile page is just the key, with the short wording',()=>{assert(!/Your profile<\/h2>/.test(html));assert(!/There is no account/.test(html));assert(!/Missing ones only hide/.test(html));assert(!/Burn history for/.test(html));});
 check('profile drops unsafe links and the description\'s HTML',()=>{const d=els.detail.innerHTML;assert(!/javascript:/.test(d));assert(!/evil\.example/.test(d));assert(!/>Docs ↗</.test(d));});
 check('profile description is kept short',()=>{const m=els.detail.innerHTML.match(/<p class="pdesc">([^<]*)/);assert(m&&m[1].length<=380,'len='+(m&&m[1].length));});
 check('profile description skips FAQ-style questions',()=>{const m=els.detail.innerHTML.match(/<p class="pdesc">([^<]*)/);assert(m&&!/\?/.test(m[1])&&/^Mock is a token\./.test(m[1]),m&&m[1].slice(0,60));});
 check('profile is fetched once and then reused',()=>{const n=cgHits.filter(u=>u.includes('/coins/uniswap')).length;assert.strictEqual(n,1);});
 __go('#hype');await new Promise(r=>setTimeout(r,30));
 check('HYPE profile comes from its CoinGecko id, with Hypurrscan and DefiLlama links',()=>{assert(cgHits.some(u=>u.includes('/coins/hyperliquid')));assert(/Hypurrscan ↗/.test(els.detail.innerHTML)&&/defillama\.com\/protocol\/hyperliquid/.test(els.detail.innerHTML));});
 __go('#rsr');await new Promise(r=>setTimeout(r,30));
 check('CoinGecko rate limit: token page keeps its figures and says the profile is unavailable',()=>{const d=els.detail.innerHTML;
   assert(/Net burn per year/.test(d)&&/Burn programme:/.test(d),'figures');assert(/Profile unavailable right now\./.test(d),'quiet note');assert(/Etherscan ↗/.test(d),'explorer link still shown');assert(!/coingecko\.com\/en\/coins/.test(d));});
 check('every link that opens a new tab has rel="noopener noreferrer"',()=>{const all=(html+els.detail.innerHTML).match(/<a [^>]*target="_blank"[^>]*>/g)||[];assert(all.length>5);for(const a of all)assert(/rel="noopener noreferrer"/.test(a),a);});
 __go('#uni');__go('#cake');__go('#uni');await new Promise(r=>setTimeout(r,30));
 check('reopening a token page does not fetch its profile again',()=>assert.strictEqual(cgHits.filter(u=>u.includes('/coins/uniswap')).length,1));
 check('unknown address falls back to the board',()=>{__go('#nope');assert.strictEqual(__view(),'board');assert(els.vBoard.hidden===false);});
 check('keyless tokens load without a key',()=>{const r=rowsTxt();for(const s of ['PUMP','CAKE','HYPE'])assert(r.some(x=>x.includes(s)&&/Regular/.test(x)),s);});
 check('EVM tokens wait for a key',()=>assert(rowsTxt().some(x=>x.includes('USUAL')&&x.includes('Needs key'))));
 check('"Needs key" is a link to the key box, and clicking it on the board does not open the token',()=>{
   assert(/<a class="tag t-mute keytag" href="#key"[^>]*>Needs key<\/a>/.test(els.lb.tBodies[0].innerHTML));const before=__view();
   els.lb.onclick({target:{closest:sel=>sel==='a.keytag'?{}:sel==='tr[data-id]'?{dataset:{id:'usual'}}:null}});assert.strictEqual(__view(),before);
   });
 {const kc=document.getElementById('keyCard'),ki=document.getElementById('key');kc.scrolled=false;kc.scrollIntoView=()=>{kc.scrolled=true;};ki.focused=false;}__go('#key');await new Promise(r=>setTimeout(r,5));
 check('#key opens Settings, scrolls to the key box and puts the cursor in it; the welcome button uses it',()=>{assert.strictEqual(__view(),'settings');assert(els.keyCard.scrolled);assert(els.key.focused);
   assert(/id="invite"[^]*?<a class="btnlink primary" href="#key">Set up my key<\/a>/.test(html));});
 __go('#');
 __S().key='k';els.key.value='k';await els.saveKey.onclick();await new Promise(r=>setTimeout(r,1500));
 check('network check flags the disabled network',()=>{assert(/✗ Polygon/.test(els.nets.innerHTML.replace(/<[^>]+>/g,'')));assert(/Enable Polygon/.test(els.status.textContent)||/Polygon/.test(els.status.textContent));});
 check('a saved key hides the invitation and marks the profile',()=>{assert.strictEqual(els.invite.hidden,true);assert.strictEqual(els.profDot.className,'dot ok');assert.strictEqual(els.keyState.textContent,'Saved in this browser');});
 check('PUMP total supply read on-chain once a key is saved',()=>{const S=__S();S.sel=__T.find(t=>t.sym==='PUMP').id;els.lb.onclick({target:{closest:s=>s==='tr[data-id]'?{dataset:{id:S.sel}}:null}});assert(/Total supply \(on-chain\)/.test(els.detail.innerHTML));});
 check('CAKE uses revenue data and stays in single digits',()=>{const a=__an(__T.find(t=>t.sym==='CAKE'));assert(a.yr>0&&a.yr<20,'yr='+a.yr);});
 check('fragile flag shows when mints and burns nearly cancel',()=>assert((els.lb.tBodies[0].innerHTML.match(/class="warn"/g)||[]).length>=1));
 const click=k=>els.lb.onclick({target:{closest:s=>s==='th[data-k]'?{dataset:{k},querySelector(){return {focus(){}}}}:null}});
 check('every column sorts both ways without errors',()=>{for(const k of ['rank','sym','chain','yr','trend','net30','b30','m30','n1y','gap','since','st']){click(k);click(k);}});
 check('sort by token name A→Z',()=>{click('rank');click('sym');const syms=rowsTxt().map(r=>r.split(' ')[1]);assert.deepStrictEqual(syms,[...syms].sort());});
 check('aria-sort set on the active header only',()=>{const on=els.lb.tHead.rows[0].cells.filter(c=>c.attrs['aria-sort']);assert(on.length===1&&on[0].dataset.k==='sym');});
 check('search filters by chain',()=>{els.q.oninput({target:{value:'solana'}});const syms=rowsTxt().map(r=>r.split(' ')[1]).sort();assert.deepStrictEqual(syms,['PUMP']);});
 check('every curated token has a sector, shown in its own column after Chain',()=>{els.q.oninput({target:{value:''}});assert(__T.every(t=>t.sector),'missing: '+__T.filter(t=>!t.sector).map(t=>t.sym));assert(/data-k="chain">[\s\S]*?<\/th><th data-k="sector">/.test(html));__go('#');__renderAll();assert((els.lb.tBodies[0].innerHTML.match(/<td class="sector">/g)||[]).length===__T.length);});
 check('search filters by sector',()=>{els.q.oninput({target:{value:'perps'}});const syms=rowsTxt().map(r=>r.split(' ')[1]).sort();assert.deepStrictEqual(syms,['ASTER','AVNT','GNS','GRVT','HYPE']);els.q.oninput({target:{value:''}});});
 check('search with no match shows a message',()=>{els.q.oninput({target:{value:'zzz'}});assert(/No token matches/.test(els.lb.tBodies[0].innerHTML));els.q.oninput({target:{value:''}});});
 check('no undefined/NaN rendered',()=>{assert(!/undefined|NaN/.test(els.lb.tBodies[0].innerHTML));assert(!/undefined|NaN/.test(els.detail.innerHTML));assert(!/undefined|NaN/.test(els.railList.innerHTML+els.tokNav.innerHTML));});
 check('every revenue-based token is labelled as an estimate on the board',()=>{const r=rowsTxt();
  for(const t of __T.filter(t=>t.src==='llama'))assert(r.some(x=>x.includes(t.sym)&&x.includes('estimated from revenue')),t.sym);
  assert(r.some(x=>x.includes('HYPE')&&x.includes('partly estimated from revenue')),'HYPE');
  for(const t of __T.filter(t=>t.src!=='llama'&&t.chain!=='hl'))assert(r.some(x=>x.includes(t.sym)&&!x.includes('estimated')),t.sym+' wrongly labelled');});
 check('revenue-based token detail labels its figures as estimates',()=>{const S=__S();for(const t of __T.filter(t=>t.src==='llama')){S.sel=t.id;els.lb.onclick({target:{closest:s=>s==='tr[data-id]'?{dataset:{id:S.sel}}:null}});
  const n=(els.detail.innerHTML.match(/estimated from revenue/gi)||[]).length;assert(n>=4,t.sym+' labels='+n);}});
 check('profile states plainly, on its own line, where the key goes',()=>assert(/<p class="note" id="keyPromise"[^>]*>🔒 Your key stays in this browser and is sent only to Alchemy\.<\/p>/.test(html)));
 check('key note says the key goes only to Alchemy and suggests a domain restriction',()=>{assert(/sent only to Alchemy/.test(html));assert(/restrict the key to this site's domain/.test(html));});
 check('key page is three numbered steps, details behind ?',()=>{assert(/<ol class="steps">/.test(html));assert(/Get a free key/.test(html)&&/Paste it/.test(html));assert(/data-help="hKey"/.test(html));assert(/id="hKey" hidden/.test(html));assert(/<b>Ethereum<\/b>: UNI/.test(els.netsHelp.innerHTML));});
 check('saved key ticks off steps 1 and 2',()=>{assert.strictEqual(els.step1.className,'done');assert.strictEqual(els.step2.className,'done');});
 check('long explanations sit behind ? buttons',()=>{assert(/id="hLb" hidden[\s\S]*How this is measured/.test(html));assert(!/<details>/.test(html));assert(/id="hAlso" hidden/.test(html));assert(!/Net burn \/ yr: the last 90 days/.test(html));});
 check('? toggles its panel and remembers it on the token page',()=>{const b={dataset:{help:'hLb'},attrs:{},setAttribute(a,v){this.attrs[a]=v}};document.getElementById('hLb').hidden=true;toggleHelp(b);assert.strictEqual(els.hLb.hidden,false);assert.strictEqual(b.attrs['aria-expanded'],'true');toggleHelp(b);assert.strictEqual(els.hLb.hidden,true);
   __go('#uni');assert(/data-help="hTok"/.test(els.detail.innerHTML));assert(/id="hTok" hidden/.test(els.detail.innerHTML));document.getElementById('hTok').hidden=true;toggleHelp({dataset:{help:'hTok'},setAttribute(){}});__renderAll();assert(!/id="hTok" hidden/.test(els.detail.innerHTML),'kept open on re-render');__go('#cake');assert(/id="hTok" hidden/.test(els.detail.innerHTML),'closed on a new page');});
 check('charts share one header row, no in-chart legend',()=>{assert(/class="charts"[\s\S]*class="chd c1"[\s\S]*class="chd c3"[\s\S]*class="fig c2"[\s\S]*class="fig c4"/.test(els.detail.innerHTML));});
 check('no leftover "press Refresh" wording',()=>assert(!/press Refresh/.test(html)));
 check('table shows project logos from the one markets call; unsafe ones fall back to a letter',()=>{const h=els.lb.tBodies[0].innerHTML;
   assert(/<img class="tlogo" src="https:\/\/coin-images\.coingecko\.com\/coins\/images\/1\/small\/pump\.jpg\?1"[^>]*referrerpolicy="no-referrer"/.test(h),'PUMP logo');
   assert(/<i class="tlogo" data-l="C"/.test(h),'CAKE falls back');assert(!/javascript:/.test(h));
   assert(cgHits.length<=20,'no per-token logo calls');assert(JSON.parse(localStorage._s['furnacewatch.v1']).logos['pump-fun']);});
 check('every token has a CoinGecko id for its logo',()=>assert(__T.every(t=>t.cg||t.gecko)));
 check('ETH: net burn from total supply, negative while issuance outweighs the burn',()=>{const t=__T.find(x=>x.sym==='ETH'),a=__an(t);
   assert(Math.abs(a.yr-(-2700*365/122e6*100))<0.02,'yr='+a.yr);assert(Math.abs(a.b30-6000)<6000*0.05,'b30='+a.b30);assert(a.net30<=-2700*29+1&&a.net30>=-2700*30-1,'net30='+a.net30);
   assert(!__S().key||true);assert(/ETH/.test(rowsTxt().join('|')));});
 check('ETH loads without a key and is not in "Also burning"',()=>{assert(__T.find(x=>x.sym==='ETH').src==='supply');assert(!/<td><b>ETH<\/b><\/td>/.test(html));assert(/ETH<\/b> burns base fees/.test(html));});
 check('BNB: dead-address growth over 365 days, four Auto-Burns plus the fee burn',()=>{const t=__T.find(x=>x.sym==='BNB'),a=__an(t),want=(4*1.6e6+60*365)/131.5e6*100;
   assert(Math.abs(a.yr-want)/want<0.02,'yr '+a.yr+' vs '+want);assert(Math.abs(a.b30-1800)<120,'b30 '+a.b30);assert.strictEqual(a.m30,0);assert.strictEqual(a.trend,null);assert.strictEqual(a.st[0],'Regular');
   const big=Object.values(a.D).filter(d=>d[0]>1e4).length;assert.strictEqual(big,4,'auto-burn days '+big);});
 check('BNB reads in batches of at most 10 and is not in "Also burning"',()=>{assert(bnbReqs.length>0&&Math.max(...bnbReqs)<=10);assert(!/<td><b>BNB<\/b><\/td>/.test(html));assert(/<b>BNB<\/b> burns in two ways/.test(html));});
 {const n=bnbReqs.length;await __refresh();check('BNB refresh only reads the new days',()=>{const extra=bnbReqs.slice(n).reduce((s,x)=>s+x,0);assert(extra<=4,'extra calls '+extra);});
  check('BNB keeps its yearly figure after a refresh (no double counting)',()=>{const a=__an(__T.find(x=>x.sym==='BNB')),want=(4*1.6e6+60*365)/131.5e6*100;assert(Math.abs(a.yr-want)/want<0.02,'yr '+a.yr);});}
 check('every token page explains its level and trend',()=>{for(const t of __T){__go('#'+t.sym.toLowerCase());const d=els.detail.innerHTML;const m=d.match(/<div class="why">([\s\S]*?)<\/div>/);
   assert(m,t.sym+' has no explanation');assert(/Level<\/span><b>-?[\d.]+% a year/.test(m[1]),t.sym+' level');assert(/Trend<\/span>/.test(m[1]),t.sym+' trend');assert(!/undefined|NaN/.test(m[1]),t.sym+': '+m[1].slice(0,200));}});
 check('BNB explanation names its Auto-Burns and why there is no trend',()=>{__go('#bnb');const d=els.detail.innerHTML;assert(/4 large burns/.test(d)&&/a 30-day window holds either one or none/.test(d));});
 check('UNI explanation explains weekly burns that a 30-day window catches',()=>{__go('#uni');const d=els.detail.innerHTML;assert(/Spread over \d+ days with burns|burns make up most/.test(d),d.match(/<div class="why">[\s\S]*?<\/div>/)[0]);});
 check('one CoinGecko markets call serves all tokens on a page load',()=>assert.strictEqual(mktHits.length,1,'calls '+mktHits.length));
 {mktFail=true;__gReset();const n=mktHits.length;await __refresh();
  check('CoinGecko rate limit: ETH, BNB and CAKE keep their figures from the last good reply',()=>{assert(mktHits.length>n);for(const s of ['ETH','BNB','CAKE']){const a=__an(__T.find(x=>x.sym===s));assert(a.yr!=null&&a.circ>0,s);}});
  check('figures from the saved CoinGecko reply say so, with their age, on the board and the page',()=>{__go('#');__renderAll();const rows=rowsTxt();
    for(const s of ['ETH','BNB','CAKE','PUMP'])assert(rows.some(r=>r.includes(' '+s+' ')&&/from saved data, \d+ h old/.test(r)),s);
    assert(!rows.some(r=>/ UNI /.test(r)&&/saved data/.test(r)),'UNI is not from CoinGecko');
    __go('#cake');assert((els.detail.innerHTML.match(/from saved data, \d+ h old/g)||[]).length>=2);});
  mktFail=false;__gReset();await __refresh();
  check('fresh CoinGecko data drops the "saved data" label',()=>{__go('#');__renderAll();assert(!rowsTxt().some(r=>/saved data/.test(r)));});}
 check('BNB shows "365-day average" on the board and its page, and the board help explains the 90/365 split',()=>{__go('#');__renderAll();assert(rowsTxt().some(r=>/ BNB /.test(r)&&/365-day average/.test(r)));
   assert(!rowsTxt().some(r=>/ UNI /.test(r)&&/365-day/.test(r)));assert(/most tokens use 90 days; BNB uses 365 because it burns quarterly\./.test(html));__go('#bnb');assert(/365-day average/.test(els.detail.innerHTML));});
 check('Profile warns that BNB history uses more Alchemy allowance',()=>assert(/BNB's history uses more of your Alchemy allowance on first load\./.test(html)));
 check('every token page names its data source; ETH names ultrasound.money',()=>{for(const t of __T){__go('#'+t.sym.toLowerCase());assert(/Data source:<\/b> \S/.test(els.detail.innerHTML),t.sym);}
   __go('#eth');assert(/Data source:<\/b> total supply from ultrasound\.money/.test(els.detail.innerHTML));});
 {const S=__S(),old=S.key;S.key='SECRET-key_123abc';echoUrl=true;await __refresh();const shown=els.status.textContent;echoUrl=false;S.key=old;
  check('a failed Alchemy call never shows the key, even when the error echoes the request address',()=>{assert(/invalid request/.test(shown),shown.slice(0,120));assert(!shown.includes('SECRET-key_123abc')&&!shown.includes(encodeURIComponent('SECRET-key_123abc')),shown.slice(0,200));assert(/\[your key\]/.test(shown));});}
 check('favourites: star on the board, saved in this browser, shown on the token page, rail and settings',()=>{__go('#');__renderAll();assert(/data-fav="uni" aria-pressed="false"/.test(els.lb.tBodies[0].innerHTML));
   toggleFav('uni');toggleFav('bnb');toggleFav('nope');assert.deepStrictEqual(__S().favs,['uni','bnb']);assert.deepStrictEqual(JSON.parse(localStorage._s['furnacewatch.v1']).favs,['uni','bnb']);
   assert(/data-fav="uni" aria-pressed="true"/.test(els.lb.tBodies[0].innerHTML));__go('#uni');assert(/class="fav faved" data-fav="uni"/.test(els.detail.innerHTML));assert(/UNI<\/b><i class="fv"/.test(els.railList.innerHTML));
   __go('#settings');assert(/href="#uni"/.test(els.favList.innerHTML)&&/href="#bnb"/.test(els.favList.innerHTML));assert.strictEqual(els.favCount.textContent,'2 tokens');assert(/#watch=uni,bnb$/.test(els.favLink.value));});
 check('favourites come first in the ranking beside a token page, with a divider, and ‹ › follow that order',()=>{__go('#bnb');const L=els.railList.innerHTML,ids=[...L.matchAll(/href="#([a-z]+)" data-id/g)].map(m=>m[1]);
   const favIdx=['uni','bnb'].map(s=>ids.indexOf(s)).sort((a,b)=>a-b);assert.deepStrictEqual(favIdx,[0,1],ids.join(','));assert.strictEqual((L.match(/class="rsep"/g)||[]).length,1);
   assert(L.indexOf('class="rsep"')>L.indexOf('href="#'+ids[1]+'"')&&L.indexOf('class="rsep"')<L.indexOf('href="#'+ids[2]+'"'));
   __go('#'+ids[1]);__step(1);assert.strictEqual(__S().sel,__T.find(t=>t.sym.toLowerCase()===ids[2]).id);__go('#'+ids[0]);__step(-1);assert.strictEqual(__S().sel,__T.find(t=>t.sym.toLowerCase()===ids[ids.length-1]).id);});
 check('favourites sit at the top of the board in the chosen sort, with a divider after them',()=>{__go('#');__renderAll();const syms=rowsTxt().map(r=>r.split(' ')[1]);assert.deepStrictEqual(syms.slice(0,2).sort(),['BNB','UNI'],syms.join(','));
   assert.strictEqual((els.lb.tBodies[0].innerHTML.match(/ lastfav/g)||[]).length,1);assert(!/id="favOnly"/.test(html));const r=__an(__T.find(t=>t.sym==='BNB')),u=__an(__T.find(t=>t.sym==='UNI'));assert.deepStrictEqual(syms.slice(0,2),r.yr>u.yr?['BNB','UNI']:['UNI','BNB']);});
 check('clicking a star does not open the token',()=>{const before=__view();els.lb.onclick({target:{closest:s=>s==='[data-fav]'?{dataset:{fav:'uni'}}:s==='tr[data-id]'?{dataset:{id:'eth:native'}}:null}});assert.strictEqual(__view(),before);});
 check('a shared link offers its list without changing yours until asked; bad symbols are dropped',()=>{__go('#watch=hype,eth,zzz,hype');assert.strictEqual(__view(),'board');assert.strictEqual(els.shareIn.hidden,false);assert.strictEqual(els.shareList.innerHTML,'HYPE, ETH');assert.deepStrictEqual(__S().favs,['uni','bnb']);
   els.shareAdd.onclick();assert.deepStrictEqual(__S().favs,['uni','bnb','hype','eth']);assert.strictEqual(els.shareIn.hidden,true);
   __go('#watch=desu');els.shareReplace.onclick();assert.deepStrictEqual(__S().favs,['desu']);__go('#watch=gns');els.shareIgnore.onclick();assert.deepStrictEqual(__S().favs,['desu']);});
 {const T=s=>__T.find(t=>t.sym===s),keepFavs=__S().favs;__S().favs=['hype','uni','eth'];__renderAll();
  check('readings: favourites get a card on the board with a label, and no rating buttons anywhere',()=>{assert.strictEqual(els.readings.hidden,false);const h=els.readings.innerHTML;
    for(const s of ['HYPE','UNI','ETH'])assert(h.includes('href="#'+s.toLowerCase()+'"'),s);assert(!/data-rate|👍|😐|👎/.test(h));__go('#hype');assert(!/data-rate|👍/.test(els.detail.innerHTML));assert(!/👍|😐|👎|data-rate/.test(html));__go('#');assert(/class="tag t-/.test(h));assert(!/undefined|NaN/.test(h));});
  check('readings: steady burners get a percentile against the previous 90 days',()=>{const R=__reading(T('HYPE'),__an(T('HYPE')));assert(R&&R.p>=0&&R.p<=100,JSON.stringify(R&&R.p));
    assert(['unusually high','unusually low','above usual','below usual','usual'].includes(R.label));assert(/previous \d+ days; a typical day (burns|adds)/.test(R.text));});
  check('readings: an occasional burner reports a burn day or how long since the last burn',()=>{const R=__reading(T('UNI'),__an(T('UNI')));assert(R,'no reading');assert(['burn day','no burn','overdue'].includes(R.label),R.label);});
  check('readings from revenue estimates say so (site and phone)',()=>{const R=__reading(T('PUMP'),__an(T('PUMP')));assert(/Figures estimated from revenue\.$/.test(R.text),R.text);assert(/estimated from revenue/.test(__notes([{t:T('PUMP'),R,label:R.label}],'https://x/')[0].body));
    assert(/Figures partly estimated from revenue\.$/.test(__reading(T('HYPE'),__an(T('HYPE'))).text));assert(!/estimated/.test(__reading(T('ETH'),__an(T('ETH'))).text));});
  check('readings: no reading without history',()=>assert.strictEqual(__reading(T('HYPE'),{has:false}),null));
  check('readings use fixed bars: above usual from the 75th percentile, below usual from the 25th',()=>{const R=__reading(T('HYPE'),__an(T('HYPE')));
    assert.strictEqual(R.label,R.p>=97?'unusually high':R.p<=3?'unusually low':R.p>=75?'above usual':R.p<=25?'below usual':'usual');});
  check('phone notification: one per token for 1-2 favourites, with the label, the reading and a link to the token page',()=>{const R=__reading(T('HYPE'),__an(T('HYPE'))),E=__reading(T('ETH'),__an(T('ETH')));
    const n=__notes([{t:T('HYPE'),R,label:R.label},{t:T('ETH'),R:E,label:E.label}],'https://x.example/tfw/#board');assert.strictEqual(n.length,2);
    assert(n[0].title.startsWith('HYPE · ')&&n[0].title.endsWith(': '+R.label));assert.strictEqual(n[0].body,R.text);assert.strictEqual(n[0].url,'https://x.example/tfw/#hype');assert.strictEqual(n[1].tag,'eth');});
  check('phone notification: three or more favourites arrive as one digest that opens the board',()=>{const l=['HYPE','ETH','PUMP'].map(s=>{const R=__reading(T(s),__an(T(s)));return {t:T(s),R,label:R.label};});
    const n=__notes(l,'https://x.example/tfw/');assert.strictEqual(n.length,1);assert(/^Your 3 tokens · /.test(n[0].title));assert.strictEqual(n[0].url,'https://x.example/tfw/#');assert.strictEqual(n[0].body,l.map(x=>x.t.sym+' '+x.label).join(' · '));});
  check('a device\'s own bars relabel steady readings; burn days, gaps and extremes stay as they are',()=>{const R=Object.assign({},__reading(T('HYPE'),__an(T('HYPE'))),{kind:'steady',p:85,label:'above usual'});
    assert.strictEqual(__label(R,75,25),'above usual');assert.strictEqual(__label(R,90,25),'usual');assert.strictEqual(__label({...R,p:20},75,25),'below usual');assert.strictEqual(__label({...R,p:20},75,15),'usual');
    assert.strictEqual(__label({...R,p:98,label:'unusually high'},99,25),'unusually high');assert.strictEqual(__label({...R,kind:'burn',label:'burn day'},99,1),'burn day');
    assert(['steady','burn','gap'].includes(__reading(T('UNI'),__an(T('UNI'))).kind));assert.strictEqual(__reading(T('HYPE'),__an(T('HYPE'))).kind,'steady');});
  check('Settings: the phone card points at the live helper; a browser without notifications is told so, with no buttons',()=>{assert(/const PUSH_HELPER='https:\/\/furnace-watch-push\.0xhorizon-tools\.workers\.dev';/.test(html));
    __go('#settings');assert(/can't show notifications/.test(els.pushMsg.textContent),els.pushMsg.textContent);assert.strictEqual(els.pushCtl.hidden,true);
    assert.strictEqual(els.pushSyms.textContent.split(', ').sort().join(','),'CAKE,ETH,HYPE,PUMP');assert.strictEqual(els.pushState.textContent,'Off');assert(!/ntfy/i.test(html.replace(/<script>[\s\S]*<\/script>/,'')),'no ntfy left on the page');});
  __S().favs=[];__renderAll();
  check('no favourites, no readings card',()=>assert.strictEqual(els.readings.hidden,true));__S().favs=keepFavs;}
 check('Status sits right after Token, on the board header and in every row',()=>{assert(/data-k="sym">[\s\S]*?<\/th><th data-k="st">/.test(html));__go('#');__renderAll();
   assert(els.lb.tBodies[0].innerHTML.split('</tr>').filter(x=>x.includes('<td')).every(r=>/<td class="tok">[\s\S]*?<\/td>\s*<td><span class="tag t-/.test(r)));});
 {const g=__T.find(t=>t.sym==='GRVT'),c=__S().cache[g.id];delete __S().cache[g.id];
  check('loading: a token still on its way shows grey placeholders and a turning ring, and the board counts what is ready',()=>{__setPending([g.id]);__go('#');__renderAll();const row=els.lb.tBodies[0].innerHTML.split('</tr>').find(r=>r.includes('data-id="'+g.id+'"'));
    assert(/class="sk"/.test(row)&&/class="spin"/.test(row)&&/Loading…/.test(row),row.slice(0,300));assert.strictEqual(els.prog.hidden,false);assert(/: \d+ of \d+ tokens ready$/.test(els.progTxt.textContent),els.progTxt.textContent);
    const other=els.lb.tBodies[0].innerHTML.split('</tr>').find(r=>r.includes('data-id="'+__T.find(t=>t.sym==='HYPE').id+'"'));assert(!/class="sk"|class="spin"/.test(other));});
  check('loading: a token that failed to load says so instead of looking empty',()=>{__setPending([]);__renderAll();const row=els.lb.tBodies[0].innerHTML.split('</tr>').find(r=>r.includes('data-id="'+g.id+'"'));
    assert(/Not loaded/.test(row)&&!/class="sk"/.test(row));assert.strictEqual(els.prog.hidden,true);});
  check('loading: before the first refresh, tokens that need a key say so, without placeholders',()=>{const k=__S().key;__S().key='';__setPending(null);__renderAll();const row=els.lb.tBodies[0].innerHTML.split('</tr>').find(r=>r.includes('data-id="'+g.id+'"'));
    assert(/Needs key/.test(row)&&!/class="sk"|class="spin"/.test(row),row.slice(0,300));__S().key=k;__setPending([]);});
  __S().cache[g.id]=c;__renderAll();}
 check('HYPE\'s fund purchases table shows the latest 25',()=>{__go('#hype');const d=els.detail.innerHTML,t=d.slice(d.indexOf('Latest purchases by the fund'));assert(/latest 25 shown/.test(t));assert.strictEqual((t.match(/<tr><td>\d{4}-/g)||[]).length,25);
   __go('#uni');assert(/latest (\d+) shown/.test(els.detail.innerHTML)&&+/latest (\d+) shown/.exec(els.detail.innerHTML)[1]>25);});
 {const S=__S(),keep={favs:S.favs,key:S.key};S.key='SECRET-key_123abc';S.favs=['hype','eth'];
  check('the favourites card offers a QR code of the share link (never the key) for moving the list to a phone',()=>{__go('#settings');assert(/#watch=hype,eth$/.test(els.favLink.value));assert(!els.favLink.value.includes('SECRET'));
    assert(/id="favQr"/.test(html)&&!/id="syncCard"/.test(html));});
  check('links from the earlier "other devices" card still bring their favourites, offered like a shared list',()=>{S.favs=['uni'];__go('#sync=f:hype,eth,zzz;r:hype.2026-12-01.g80');
    assert.strictEqual(els.shareIn.hidden,false);assert.strictEqual(els.shareList.innerHTML,'HYPE, ETH');assert.deepStrictEqual(S.favs,['uni']);els.shareReplace.onclick();assert.deepStrictEqual(S.favs,['hype','eth']);assert.strictEqual(S.key,'SECRET-key_123abc');});
  Object.assign(S,keep);__renderAll();}
 check('BNB page lists each Auto-Burn and shows the dead-address balance',()=>{__go('#bnb');const d=els.detail.innerHTML;assert.strictEqual((d.match(/<b>Auto-Burn<\/b>/g)||[]).length,4);assert(/In the dead address/.test(d)&&/18\.10M/.test(d));assert(/365-day average/.test(d));});
 {const n=ultraHits.length;await __refresh();check('ETH supply series is fetched at most every 6 hours',()=>assert.strictEqual(ultraHits.length,n));}
 check('ETH page shows the daily supply table and labels the address as the native coin',()=>{__go('#eth');assert(/Daily supply change/.test(els.detail.innerHTML));assert(/native coin/.test(els.detail.innerHTML));assert(/Net change is exact/.test(els.detail.innerHTML));});
 {const S=__S(),keepKey=S.key,A='0x00000000000000000000000000000000000000cc',id='chk:eth:'+A;S.key='SECRET-key_123abc';
  await __ckCheck('eth','0x123');const m1=els.ckMsg.textContent;await __ckCheck('eth','0x00000000000000000000000000000000000000aa');const m2=els.ckMsg.textContent;
  await __ckCheck('eth','0x00000000000000000000000000000000000000BB');const m3=els.ckMsg.textContent;
  await __ckCheck('eth','0x00000000000000000000000000000000000000ee');const m4=els.ckMsg.textContent;
  check('check any token: a wallet with an EIP-7702 delegation is called a wallet, not a contract',()=>{assert(/This is a wallet/.test(m4),m4);assert.deepStrictEqual(S.checked,[]);});
  check('check any token: a bad address, an empty address and a non-token each get a plain message, and nothing is saved',()=>{assert(/isn't a contract address/.test(m1),m1);assert(/No contract at this address on Ethereum/.test(m2),m2);assert(/doesn't look like an ERC-20/.test(m3),m3);assert.deepStrictEqual(S.checked,[]);});
  await __ckCheck('eth','0x1f9840a85d5af5bf1d1762f925bdaddc4201f984');
  check('check any token: a curated token\'s address opens its board page instead',()=>{assert.strictEqual(__view(),'token');assert.strictEqual(S.sel,__T.find(t=>t.sym==='UNI').id);assert.deepStrictEqual(S.checked,[]);});
  await __ckCheck('eth','  '+A.toUpperCase().replace('0X','0x')+' ');await __ckIdle();
  check('check any token: a token is read on-chain, saved, and gets its own page with its burns',()=>{assert.deepStrictEqual(S.checked[0],{chain:'eth',addr:A,sym:'TST',name:'Test <b>Token</b>'});assert.strictEqual(S.sel,id);assert.strictEqual(__view(),'token');
    const d=els.detail.innerHTML;assert(/Checked token, not on the board/.test(d));assert(/TST <span>Test &lt;b&gt;Token&lt;\/b&gt;<\/span>/.test(d),'name escaped');assert(/Latest burns/.test(d)&&/burn transfers in the last year/.test(d));assert(/data-fav="eth:0x0{38}cc"/.test(d.split('</h2>')[0]),'star');
    assert(S.cache[id]&&Object.keys(S.cache[id].days).length>10);assert(/href="#check=eth:0x0{38}cc"/.test(els.ckList.innerHTML));});
  check('check any token: never ranked, never on the board or in the ranking beside a page',()=>{__go('#');__renderAll();assert(!rowsTxt().some(r=>/ TST /.test(r)));assert.strictEqual(__order().length,__T.length);__go('#check=eth:'+A);assert(!/TST/.test(els.railList.innerHTML));});
  check('check any token: the share link reopens it; an unknown link checks it first',()=>{__go('#uni');__go('#check=eth:'+A);assert.strictEqual(S.sel,id);assert.strictEqual(__view(),'token');});
  {const keepF=S.favs.slice();S.favs=['uni'];toggleFav('eth:'+A);
   check('check any token: ☆ adds a checked token to favourites and its reading card, but not to the share link',()=>{assert(S.favs.includes('eth:'+A));__go('#');__renderAll();assert(/href="#check=eth:0x0{38}cc"/.test(els.readings.innerHTML));
     __go('#settings');assert(/href="#check=eth:0x0{38}cc"/.test(els.favList.innerHTML));assert(/#watch=uni$/.test(els.favLink.value),els.favLink.value);assert(!rowsTxt().some(r=>/ TST /.test(r)),'still not on the board');});
   check('check any token: "Ask for a review" opens a prefilled GitHub request with public figures only',()=>{__go('#check=eth:'+A);const m=/href="(https:\/\/github\.com\/Charles0xhorizonxyz\/token-furnace-watch\/issues\/new\?[^"]+)"/.exec(els.detail.innerHTML);assert(m,'no review link');
     const url=m[1].replace(/&amp;/g,'&'),q=new URL(url).searchParams;assert.strictEqual(q.get('title'),'Review request: TST on Ethereum');const body=q.get('body');
     for(const x of ['Contract: '+A,'Chain: Ethereum','#check=eth:'+A,'Net burn / yr (unchecked):','Burn transfers in the last year:'])assert(body.includes(x),x);assert(!url.includes('SECRET'),'no key');});
   S.favs=keepF;}
  check('check any token: an old-style bytes32 name is read too',()=>{assert.strictEqual(__abiStr('0x'+Buffer.from('MKR').toString('hex').padEnd(64,'0')),'MKR');assert.strictEqual(__abiStr('0x'),'');});
  await __ckCheck('polygon','0x00000000000000000000000000000000000000dd');await __ckIdle();const pt=S.checked.find(c=>c.chain==='polygon');
  check('check any token: a network the key doesn\'t cover says so, without showing the key',()=>{const s=els.status.textContent;assert(/TST/.test(s)&&/Polygon|enable|network/i.test(s),s);assert(!s.includes('SECRET-key_123abc'));});
  check('check any token: Remove forgets it, its saved data and its ☆',()=>{S.favs.push('eth:'+A);__uncheck(id);assert(!S.favs.includes('eth:'+A));assert(!S.checked.some(c=>c.addr===A));assert(!S.cache[id]);assert(!/0x0{38}cc/.test(els.ckList.innerHTML));__uncheck('chk:polygon:'+pt.addr);assert.deepStrictEqual(S.checked,[]);});
  for(let i=0;i<12;i++){await __ckCheck('base','0x'+String(i+1).padStart(40,'e'));await __ckIdle();}
  check('check any token: at most 10 kept, the oldest dropped with its data',()=>{assert.strictEqual(S.checked.length,10);assert.strictEqual(S.checked[0].addr,'0x'+'12'.padStart(40,'e'));assert(!S.checked.some(c=>c.addr==='0x'+'1'.padStart(40,'e')));});
  for(const c of S.checked.slice())__uncheck('chk:'+c.chain+':'+c.addr);
  els.q.value='zzzz';await __ckSubmit();const s0=els.ckMsg.textContent;els.q.value='dai';await __ckSubmit();const r1=els.ckRes.innerHTML;
  check('check any token: a name finds candidates through CoinGecko (unsafe pictures dropped, names escaped); nothing found says so',()=>{assert(/Nothing found for "zzzz"/.test(s0),s0);
    assert(/data-ckcoin="dai"/.test(r1)&&/data-ckcoin="multi"/.test(r1));assert(!/javascript:/.test(r1));assert(/Multi &lt;i&gt;chain&lt;\/i&gt;/.test(r1));});
  await __ckPick('multi');const r2=els.ckRes.innerHTML,pm2=els.ckMsg.textContent;await __ckPick('native-only');const pm3=els.ckMsg.textContent;
  check('check any token: a token on several chains offers the supported ones; one with no contract here says so',()=>{assert(/several chains/.test(pm2),pm2);assert(/data-ckchain="eth"/.test(r2)&&/data-ckchain="base"/.test(r2));assert(!/solana|unknownchain|So1aNa/.test(r2));
    assert(/no token contract on the 17 chains checked here/.test(pm3),pm3);});
  await __ckPick('dai');await __ckIdle();
  check('check any token: picking a token on one chain checks it straight away',()=>{assert(S.checked.some(c=>c.addr===A&&c.chain==='eth'));assert.strictEqual(S.sel,id);});
  for(const c of S.checked.slice())__uncheck('chk:'+c.chain+':'+c.addr);
  S.key='';await __ckCheck('base','0x'+'ff'.padStart(40,'0'));
  check('check any token: without a key it asks for one',()=>assert(/add it in Settings/.test(els.ckMsg.textContent)));
  for(const c of S.checked.slice())__uncheck('chk:'+c.chain+':'+c.addr);S.key=keepKey;__go('#');}
 check('tokens without a deposits protocol show no deposits card and fetch nothing',()=>{assert(/Latest burns/.test((__go('#uni'),els.detail.innerHTML)));const n0=depHits.length;__go('#uni');assert(!/id="dep"/.test(els.detail.innerHTML));assert.strictEqual(depHits.length,n0);});
 __go('#gns');await new Promise(r=>setTimeout(r,60));
 check('GNS page shows its vaults from DefiLlama: today, 30-day change, peak, chains; staking left out; names escaped',()=>{const d=els.detail.innerHTML;
   assert(/Gains Network vaults/.test(d));assert(/Held now<\/span><b>\$2(\.0+)?M</.test(d),(d.match(/Held now[^]{0,120}/)||[''])[0]);
   assert(/▲ \+25\.0% vs 30 days ago/.test(d));assert(/Peak<\/span><b>\$5(\.0+)?M</.test(d));
   assert(/Largest chain<\/span><b>Arbitrum</.test(d)&&/of 2 chains/.test(d));assert(!/\$9(\.0+)?B/.test(d),'staking is not counted');
   assert(/&lt;IMG SRC=X&gt;/.test(d)&&!/<img src=x>/i.test(d));assert(/defillama\.com\/protocol\/gains-network/.test(d));});
 check('the deposits card fetches its protocol once',()=>{__go('#');__go('#gns');assert.strictEqual(depHits.filter(x=>x==='gains-network').length,1);});
 check('two DefiLlama points on the same day (midnight and now) are not added together in the chart',()=>{const d0=Math.floor(now/1000/86400)*86400;
   const m=__depModel({tvl:[{date:d0-86400,totalLiquidityUSD:100},{date:d0,totalLiquidityUSD:100},{date:d0+3600,totalLiquidityUSD:110}],
     tokensInUsd:[{date:d0-86400,tokens:{USDC:100}},{date:d0,tokens:{USDC:100}},{date:d0+3600,tokens:{USDC:110}}],chainTvls:{}});
   assert.deepStrictEqual(m.total,[100,110]);assert.deepStrictEqual(m.stack[0][1],[100,110]);});
 __go('#hype');await new Promise(r=>setTimeout(r,60));
 check('HYPE page: the fund\'s purchases come last, under the deposits card, in a short scrolling box',()=>{const d=els.detail.innerHTML,i=d.indexOf('Hyperliquid deposits'),j=d.indexOf('Latest purchases by the fund');
   assert(i>0&&j>i,i+' '+j);assert(/<div class="scroll short"><table><thead><tr><th>Date \(UTC\)/.test(d.slice(j)));});
 check('HYPE page: bridge deposits, with the HLP vault shown on its own',()=>{const d=els.detail.innerHTML;assert(/Hyperliquid deposits/.test(d));
   assert(/Held now<\/span><b>\$5\.4(0+)?B</.test(d),(d.match(/Held now[^]{0,80}/)||[''])[0]);assert(/In the HLP vault<\/span><b>\$140(\.0+)?M</.test(d),(d.match(/HLP vault<[^]{0,80}/)||[''])[0]);assert(/<b>Hyperliquid</.test(d));});
 __go('#grvt');await new Promise(r=>setTimeout(r,60));
 check('when DefiLlama fails the card says so and the page still works',()=>{const d=els.detail.innerHTML;assert(/Grvt deposits/.test(d)&&/aren't available right now/.test(d));assert(/Circulating supply/.test(d));});
 __go('#');
 check('other token pages have no Dexsport pools card and load no pool data',()=>{__go('#uni');assert(!/Dexsport deposit pools/.test(els.detail.innerHTML));});
 __go('#desu');await new Promise(r=>setTimeout(r,60));
 check('DESU page shows the Dexsport pools card, DESU left out by default, today read live',()=>{const d=els.detail.innerHTML;
   assert(/Dexsport deposit pools/.test(d));assert.strictEqual(dexHits.length,1,'the history file is fetched once');
   assert(/Held now, without DESU<\/span><b>\$2\.7K</.test(d),d.match(/Held now[^]{0,120}/)[0]); // live: 1,300 USDT in each of the two pools + 60 USDC on Base
   assert(/In DESU<\/span><b>\$800</.test(d)); // 40,000 DESU in each pool at the stored $0.01
   assert(/Base &lt;b&gt;/.test(d)&&!/Base <b>/.test(d));assert(/href="https:\/\/bscscan\.com\/address\/0x59fec88dab27afc0836904231cea7a8601343d3a"/.test(d));
   assert(/read live at/.test(d));});
 check('"Include DESU" adds it to the totals',()=>{els.dexBtns.onclick({target:{closest:()=>({dataset:{desu:''}})}});assert(/Held now<\/span><b>\$3\.5K</.test(els.detail.innerHTML));
   els.dexBtns.onclick({target:{closest:()=>({dataset:{desu:''}})}});});
 __go('#');
 {const S=__S(),t={id:'test:cov',sym:'COV',chain:'eth',addr:'0x'+'0e'.repeat(20)},D={};
  for(let i=0;i<365;i++)D[new Date(now-i*DAY).toISOString().slice(0,10)]=[10,i<9?5:0,1];
  S.cache[t.id]={days:D,txs:[],last:{},cover:{b0:now-365*DAY,bdead:now-7*DAY,m0:now-9*DAY},synced:now};const a=__an(t);delete S.cache[t.id];
  check('when one query hit the page cap sooner, 30-day figures and the daily rate only use days every query covers',()=>{
   assert(Math.abs(a.w30-7)<0.01&&Math.abs(a.win-7)<0.01,'w30='+a.w30);assert.strictEqual(a.b30,70);assert.strictEqual(a.m30,35);assert.strictEqual(a.net30,35);assert(Math.abs(a.perDay-1)<0.01,'perDay='+a.perDay);});}
 {const S=__S(),keepKey=S.key,A='0x00000000000000000000000000000000000000a1';S.key=S.key||'test-key';const before=dead2Hits.length;
  check('tokens without a balance at the other burn addresses never query them',()=>assert.strictEqual(before,0,dead2Hits.join()));
  await __ckCheck('eth',A);await __ckIdle();const d=els.detail.innerHTML,c=S.cache['chk:eth:'+A];
  check('a token holding tokens at the SHIB burn address: that balance leaves circulating supply, and transfers to it count as burned',()=>{
   assert(/In dead addresses<\/span><b>410(\.0+)?M</.test(d),(d.match(/In dead[^]{0,80}/)||[''])[0]); // 10M at 0x…dEaD + 400M at the other address
   assert(/Circulating supply<\/span><b>590(\.0+)?M</.test(d),(d.match(/Circulating supply[^]{0,80}/)||[''])[0]);
   assert(dead2Hits.includes(A));assert(Object.values(c.days).some(v=>v[0]===5000),'the 5,000 burn is counted');});
  __uncheck('chk:eth:'+A);S.key=keepKey;__go('#');}
 {const S=__S(),keepKey=S.key;S.key='detect-test-key-0123456789';
  els.q.value=' 0x00000000000000000000000000000000000000E1 ';await __ckSubmit();await __ckIdle();const sel1=S.sel,checked1=S.checked.map(c=>c.chain+':'+c.addr);
  els.q.value='0x00000000000000000000000000000000000000e2';await __ckSubmit();const m2=els.ckMsg.textContent,r2=els.ckRes.innerHTML;
  els.q.value='0x00000000000000000000000000000000000000aa';await __ckSubmit();const m3=els.ckMsg.textContent;
  els.q.value='0x00000000000000000000000000000000000000ee';await __ckSubmit();const m4=els.ckMsg.textContent;
  check('a pasted address is found on its chain by itself: one chain checks it straight away',()=>{assert.strictEqual(sel1,'chk:base:0x00000000000000000000000000000000000000e1');assert(checked1.includes('base:0x00000000000000000000000000000000000000e1'),checked1.join());});
  check('an address that is a token on several chains offers one button per chain',()=>{assert(/several chains/.test(m2),m2);
    assert(/data-ckchain="eth" data-ckaddr="0x00000000000000000000000000000000000000e2"/.test(r2)&&/data-ckchain="arb"/.test(r2)&&!/data-ckchain="base"/.test(r2),r2);});
  check('an address with no token anywhere, or a wallet, says so',()=>{assert(/No token at this address on Ethereum, Base/.test(m3),m3);assert(/This is a wallet/.test(m4),m4);});
  __uncheck('chk:base:0x00000000000000000000000000000000000000e1');S.key=keepKey;__go('#');}
 {const S=__S(),keepKey=S.key,A='0x00000000000000000000000000000000000000e3';S.key='linea-test-key-0123456789';
  await __ckCheck('linea',A);await __ckIdle();const c=S.cache['chk:linea:'+A]||{days:{}};const want=[1,8,15,22,29].map(d=>new Date(now-d*DAY).toISOString().slice(0,10));
  check('a chain whose transfers come without a time (Linea): each burn is dated from its block through the public node',()=>{
    for(const k of want)assert(c.days[k]&&c.days[k][0]===7,k+' '+JSON.stringify(c.days[k]));assert.strictEqual(Object.values(c.days).reduce((a,v)=>a+v[0],0),35);});
  __uncheck('chk:linea:'+A);__go('#settings');const sp=els.setupPrompt.value;S.key=keepKey;
  check('Settings offers a prompt for a browser assistant: every network named, never the key',()=>{
    for(const n of ['Ethereum','BNB Smart Chain','Solana','Avalanche (C-Chain)','OP Mainnet (Optimism)','Linea','Gnosis'])assert(sp.includes(n),n);
    assert(/don't create, rotate, reveal or copy any API key/.test(sp));assert(!sp.includes('linea-test-key'));if(keepKey&&keepKey.length>=8)assert(!sp.includes(keepKey));});
  __go('#');}
 {const type=v=>{els.q.value=v;els.q.h.oninput({target:els.q});};
  type('pep');const h1=els.ckHint.textContent,g1=els.ckGo.hidden,b1=els.ckBox.hidden;
  type('0x12');const h2=els.ckHint.textContent,g2=els.ckGo.hidden;
  type('0x00000000000000000000000000000000000000e2');await new Promise(r=>setTimeout(r,20));const m3=els.ckMsg.textContent,r3=els.ckRes.innerHTML;
  type('');const b4=els.ckBox.hidden,m4=els.ckMsg.textContent;
  check('Check any token lives in the filter box: no separate section, its help in the leaderboard help',()=>{
    assert(!/id="checkCard"|id="ckAddr"/.test(html));assert(/placeholder="Filter, or find any token by name or address"/.test(html));assert(/<h3>Any other token<\/h3>/.test(html));});
  check('typing a name filters the board and offers to search every token',()=>{assert(/Not on the board\? Search every token for "pep"/.test(h1),h1);assert(!g1&&!b1);});
  check('half an address asks for the whole one',()=>{assert(/whole contract address/.test(h2));assert(g2);});
  check('a whole address is looked up straight away, no button needed',()=>{assert(/several chains/.test(m3),m3);assert(/data-ckchain="eth"/.test(r3));});
  check('clearing the box clears the search',()=>{assert(b4);assert.strictEqual(m4,'');});
  type('');}
 check('a token without a DexScreener pair on its chain (OVER) gets its price from DefiLlama',()=>{__go('#over');const d=els.detail.innerHTML;assert(/Net burned, [^<]*<\/span><b>[^<]*<\/b><i>[^<]*· \$/.test(d),(d.match(/Net burned[^]{0,160}/)||[''])[0]);__go('#');});
 check('highlights above the board: yesterday, latest burns and deposit moves, from the morning file',()=>{__go('#');__renderAll();const h=els.hl.innerHTML;assert(!els.hl.hidden);
   assert(/Yesterday · /.test(h)&&/\$2\.40M/.test(h)&&/burned across 12 tokens/.test(h),h);assert(/href="#pump"><span><b>PUMP<\/b> <span class="hlk down">unusually low<\/span><\/span><span class="r">130\.31M · \$235<\/span>/.test(h),h);
   assert(/Latest burns/.test(h)&&/href="#over"><span><b>OVER<\/b>/.test(h)&&/450\.0K · \$70\.5K · 9 days ago/.test(h),h);
   assert(/Deposit moves · 24h/.test(h)&&/\$9\.96M · <span class="down">−\$1\.49M \(−13%\)<\/span>/.test(h),h);});
 check('HYPE page: burns outside the fund are shown for context, on no other page',()=>{__go('#hype');const h=els.detail.innerHTML;
   assert(/Also burned outside the fund,<\/b> all time: <b[^>]*>1\.42M<\/b> HYPE \(\$85\.1\dM\) on HyperCore[\s\S]*<b[^>]*>332\.5K<\/b> HYPE[\s\S]*None of this is counted/.test(h),(h.match(/Also burned[^]{0,300}/)||[h.length])[0]);
   __go('#uni');assert(!/outside the fund/.test(els.detail.innerHTML));__go('#');});
 check('BONK is off the board, saved days included; an empty day names the threshold it used',()=>{assert(!__T.some(t=>t.sym==='BONK'));assert(!/BONK/.test(els.hl.innerHTML),els.hl.innerHTML);
   __go('#daily');assert(/all within ±10% on the day/.test(els.dPast.innerHTML),'days before 23 Dec 2026 used 10%');els.hlPastX.onclick();__go('#bonk');assert.strictEqual(__view(),'board','an old link to its page opens the board');__go('#');});
 check('favourites come first in the highlights, with a star and a "Your tokens" line',()=>{const f=__S().favs.slice();__S().favs=['over'];__renderAll();const h=els.hl.innerHTML;
   assert(h.indexOf('<b>OVER</b>')<h.indexOf('<b>HYPE</b>'));assert(/<b>OVER<\/b><span class="favmark"/.test(h));assert(/Your tokens:<\/b> <a href="#over">OVER<\/a> 450\.0K/.test(h));__S().favs=f;__renderAll();});
 check('the Yesterday card gives the post in short rows, scrolling inside; Past days opens under the cards with the full sentences',()=>{__go('#');__renderAll();const h=els.hl.innerHTML;
   assert(/href="#avnt"><span><b>AVNT<\/b> <span class="hlk">deposits<\/span><\/span><span class="r">\$9\.96M · <span class="down">−\$1\.49M \(−13%\)<\/span>/.test(h),h);assert(!/Unusually low burn\./.test(h),'no long sentences in the card');
   assert(/<div class="hlc yd"><h3><span>Yesterday · [^<]+<\/span><button id="hlPastBtn"[^>]*>Past days ▾<\/button><\/h3>[\s\S]*?<div class="hlin">/.test(h),'Past days sits beside the title, rows scroll inside');
   assert(/\.hlc\.yd \.hlin\{flex:1 1 0;contain:size;overflow-y:auto;scrollbar-width:none/.test(html),'the card never sets the row height, and its scrollbar is hidden');
   assert(/<a href="#pump">PUMP<\/a> 19\.3%/.test(h));assert(!/Telegram ↗/.test(h)&&!/X ↗/.test(h),'no Telegram / X links in the card');assert(els.hlPast.hidden);
   els.hlPastBtn.onclick();assert(!els.hlPast.hidden);assert(/<details class="pday"><summary>15 Dec 2026 <span>· \$1\.00M burned<\/span>/.test(els.dPast.innerHTML),els.dPast.innerHTML);assert(/: \$[\d.]+[KMB]? held, /.test(els.dPast.innerHTML)||/Quiet day|No big moves/.test(els.dPast.innerHTML));
   els.hlPastX.onclick();assert(els.hlPast.hidden);
   __go('#daily');assert.strictEqual(__view(),'board');assert(!els.hlPast.hidden,'an old #daily link opens Past days');els.hlPastX.onclick();__go('#');});
 check('Yesterday rows read the figures the morning job now saves, and fall back to the sentence for older days',()=>{
   assert.strictEqual(__burnFig({kind:'steady',net:3.35e9,burned:3.35e9,minted:0,price:2e-6}),'3.35B · $6.7K');
   assert.strictEqual(__burnFig({kind:'steady',net:-9200,burned:0,minted:9200,price:0.23}),'9.2K minted · $2.1K');
   assert.strictEqual(__burnFig({kind:'burn',burned:5e7,price:null}),'50.00M');assert.strictEqual(__burnFig({kind:'gap',since:40}),'40 days since the last');
   assert.strictEqual(__burnFig({text:'Supply grew 9.2K FLIP ($2.1K): 0 burned, 9.2K minted.'}),'9.2K minted · $2.1K');
   assert.strictEqual(__burnFig({text:'185.8K CAKE burned ($269.5K).'}),'185.8K · $269.5K');});
 check('Latest burns: each burn says whether it is more or less than usual, in green or red',()=>{
   assert(/<span class="vs up" title="[^"]*more than usual">▲ 2\.1×<\/span>/.test(__vsChip({vs:110,kind:'steady'})));
   assert(/class="vs up"[^>]*>▲ \+40%</.test(__vsChip({vs:40})));assert(/class="vs down"[^>]*>▼ −35%</.test(__vsChip({vs:-35})));
   assert(/class="vs flat"[^>]*>≈ usual</.test(__vsChip({vs:8})));assert.strictEqual(__vsChip({vs:null}),'');
   assert(/class="vs down"[^>]*>▼ net minted</.test(__vsChip({vs:-2287,kind:'steady'})));assert(/▼ −100%/.test(__vsChip({vs:-100})));
   assert(/Against its other burns this year: less than usual/.test(__vsChip({vs:-50,kind:'burn'})));
   __go('#');__renderAll();assert(/Latest burns<\/span><span class="hlvs">vs usual<\/span>/.test(els.hl.innerHTML));
   assert(/<b>HYPE<\/b>(<span class="favmark"[^>]*>★<\/span>)?<span class="vs (up|down|flat)"/.test(els.hl.innerHTML),'worked out in the browser when the file has none');
   const h=__T.find(t=>t.sym==='HYPE'),x={sym:'HYPE',slug:'hype',day:__dkey(Date.now())};assert.strictEqual(__vsOf(x,h,__an(h)),x,'a day still running is never judged');});
 check('a net-burn day for a token that usually mints more says "net burned", not a multiple (USUAL, 29 Dec 2026)',()=>{
   assert(/class="vs up"[^>]*>▲ net burned</.test(__vsChip({vs:1015,kind:'steady',nb:true})));
   const mk=last=>{const D={},now=Date.now();for(let i=2;i<=100;i++)D[__dkey(now-i*86400e3)]=[1000,3000,1];D[__dkey(now-86400e3)]=last;return {has:true,D,cover:now-110*86400e3,gap:1,price:1,trend:null};};
   const t={sym:'TST',chain:'eth',addr:'0x1',id:'eth:0x1'},x={sym:'TST',day:__dkey(Date.now()-86400e3)};
   assert(/net burned/.test(__vsChip(__vsOf(x,t,mk([9000,1000,1])))));assert(!/net burned/.test(__vsChip(__vsOf(x,t,mk([1000,2000,1])))),'still minting: no such label');});
 check('a speck sent to the dead address is not a burn day (dust under 5% of the usual burn); a real burn still is',()=>{
   const D={},now=Date.now(),k=i=>__dkey(now-i*86400e3);for(let i=4;i<=200;i+=4)D[k(i)]=[1000,0,1];D[k(1)]=[0.001,0,1];
   const a={has:true,D,cover:now-210*86400e3,gap:4,price:1,trend:null},t={sym:'TST',chain:'eth',addr:'0x1',id:'eth:0x1'};
   const R=__reading(t,a,k(1));assert(R&&R.label!=='burn day',R&&R.label);assert(!/0\.00 TST burned/.test(R.text),R.text);
   D[k(1)]=[900,0,1];assert.strictEqual(__reading(t,a,k(1)).label,'burn day');});
 check('specks on more days than real burns do not set the usual burn (ASTER, 28 Dec 2026)',()=>{
   const D={},now=Date.now(),k=i=>__dkey(now-i*86400e3);for(let i=2;i<=200;i++)if(i%2===0)D[k(i)]=[0.05,0,1];for(let i=11;i<=200;i+=10)D[k(i)]=[5e6,0,1];D[k(1)]=[5.5e6,0,1];
   const a={has:true,D,cover:now-210*86400e3,gap:10,price:.39,trend:null},t={sym:'TST',chain:'bsc',addr:'0x1',id:'bsc:0x1'},R=__reading(t,a,k(1));
   assert.strictEqual(R.label,'burn day');assert.strictEqual(R.kind,'burn');assert.strictEqual(R.mid,5e6);assert(/of its 19 other burns/.test(R.text),R.text);
   const Q=__reading(t,a,k(2));assert.strictEqual(Q.kind,'gap');assert.strictEqual(Q.since,9);
   for(let i=2;i<=200;i+=2)if(D[k(i)][0]<1)D[k(i)]=[200,0,1];assert.strictEqual(__reading(t,a,k(1)).mid,5e6,'$78 sent by strangers on most days');
   const at=v=>{D[k(1)]=[v,0,1];return __reading(t,a,k(1)).kind;};assert.strictEqual(at(2e5),'gap','4% of the usual burn');assert.strictEqual(at(3e5),'burn','6%');});
 check('one huge one-off burn does not turn the regular burns into dust',()=>{
   const D={},now=Date.now(),k=i=>__dkey(now-i*86400e3);for(let i=1;i<=200;i+=5)D[k(i)]=[18000,0,1];D[k(100)]=[1e8,0,1];
   const R=__reading({sym:'TST',chain:'eth',addr:'0x1',id:'eth:0x1'},{has:true,D,cover:now-210*86400e3,gap:5,price:4,trend:null},k(1));
   assert.strictEqual(R.label,'burn day');assert.strictEqual(R.mid,18000);});
 check('specks do not count for the rhythm, the last burn or the number of burns',()=>{
   const t=__T.find(x=>x.sym==='OVER'),C=__S().cache,old=C[t.id],now=Date.now(),D={},txs=[],k=x=>__dkey(x);
   for(let i=195;i>=0;i--){const x=now-(i+.5)*86400e3,amt=i%40===35?1e9:i%3===0?1e-6:0;if(amt){D[k(x)]=[amt,0,1];txs.push({h:'0x'+i,t:x,amt,from:'0x1'});}}
   C[t.id]={...old,days:D,txs:txs.slice(-60),cover:{a:now-364*86400e3}};
   try{const a=__an(t);assert.strictEqual(a.n1y,5,'n1y '+a.n1y);assert.strictEqual(Math.round(a.gap),40);assert.strictEqual(Math.round(a.since),36);
     C[t.id].txs=txs.filter(x=>x.amt<1);const s=__an(t).since;assert(Math.abs(s-35.5)<=1,'only specks left among the kept transactions: '+s);}finally{C[t.id]=old;}});
 check('"new since your last visit" dots only for tokens that burn now and then, never for daily burners',()=>{assert(!__isNew(__T.find(t=>t.sym==='HYPE'),null));assert(!__isNew(__T.find(t=>t.sym==='PUMP'),null));});
 check('storage stays small',()=>assert(localStorage._s['furnacewatch.v1'].length<500000,'bytes='+localStorage._s['furnacewatch.v1'].length));
 check('"Clear my data" needs two clicks and then removes key, favourites and saved data',()=>{const k=__S().key;els.wipe.onclick();assert.deepStrictEqual(__S().favs,['desu']);assert(/Click again/.test(els.wipe.textContent));
   els.wipe.onclick();assert.deepStrictEqual(__S().favs,[]);assert.strictEqual(__S().key,'');assert(!localStorage._s['furnacewatch.v1']||!JSON.parse(localStorage._s['furnacewatch.v1']).key);});
 check('OVER explains why overtime.io shows a higher, live burned figure',()=>assert(/overtime\.io shows a live estimate that keeps rising between burns/.test(html)));
  check('shared links show the card with the furnace logo (1200x630, file in the repo)',()=>{const m=html.match(/property="og:image" content="https:\/\/tokenfurnace\.org\/([^"]+)"/);assert(m&&fs.existsSync(path.join(__dirname,'..',m[1])));assert(/name="twitter:card" content="summary_large_image"/.test(html));const b=fs.readFileSync(path.join(__dirname,'..',m[1]));assert.strictEqual(b.readUInt32BE(16),1200);assert.strictEqual(b.readUInt32BE(20),630);});
  check('the footer shows the version (four numbers)',()=>assert(/<footer[^>]*>.*<span id="ver">Version \d+\.\d+\.\d+\.\d+<\/span><\/footer>/.test(html)));
console.log(failures?failures+' check(s) failed':'All checks passed');process.exit(failures?1:0);
},20);
