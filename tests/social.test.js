// Checks the daily social post (tools/social.js): X's OAuth 2.0 token refresh, the 280-character limit, escaping for Telegram,
// and which deposit moves make a line. No network. Run: node tests/social.test.js
const assert=require('assert'),{compose,depMove,xLen,sendX,sendTelegram,dailyFile}=require('../tools/social.js');
let failures=0;const check=(name,fn)=>{try{fn();console.log('ok    '+name);}catch(e){failures++;console.log('FAIL  '+name+' - '+e.message);}};



const usd=v=>'$'+Math.round(v);
const many={burns:Array.from({length:12},(_,i)=>({sym:'TOK'+i,label:'burn day',text:'1,000 TOK burned.',slug:'tok'+i})),
  deposits:[{sym:'ASTER',title:'Aster <deposits>',slug:'aster',now:4e8,chg:-12,why:['−12% in a day']}],leaders:[{t:{sym:'PUMP'},yr:19.3},{t:{sym:'OVER'},yr:16.2},{t:{sym:'CAKE'},yr:8.5}]};
const P=compose(many,{date:'14 Dec 2026',usd});
check('the X post stays within 280 characters, keeps the leaders, and tags each token with a hashtag',()=>{assert(xLen(P.x)<=280,xLen(P.x));assert(/Net burn\/yr: #PUMP 19\.3%/.test(P.x));assert(/^#TOK0: burn day$/m.test(P.x));assert(!/https?:\/\//.test(P.x),'no link');});
check('the Telegram post ends with one hashtag per token, without repeats',()=>{assert(/\n#TOK0 #TOK1 [^\n]*#ASTER #PUMP #OVER #CAKE$/.test(P.telegram));assert.strictEqual((P.telegram.match(/#ASTER\b/g)||[]).length,1);});
check('the Telegram post escapes names and links each token, deposits included, to its page',()=>{assert(/<a href="https:\/\/tokenfurnace\.org\/#aster">Aster &lt;deposits&gt;<\/a>/.test(P.telegram)&&!/<deposits>/.test(P.telegram));assert(/<a href="https:\/\/tokenfurnace\.org\/#tok0">TOK0<\/a>: Burn day/.test(P.telegram));});
{const k=v=>v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(2)+'M':v>=1e3?(v/1e3).toFixed(1)+'K':String(Math.round(v)),$=v=>'$'+k(v);
 const B=(o)=>({slug:'x',text:'.',...o});
 const d={burns:[B({sym:'PUMP',label:'unusually high',kind:'steady',net:1.21e9,burned:1.21e9,minted:0,mid:3.9e8,price:2.5e-5}),
   B({sym:'FLIP',label:'unusually low',kind:'steady',net:2100,burned:2100,minted:0,mid:25000,price:0.23}),
   B({sym:'GNS',label:'unusually low',kind:'steady',net:-50200,burned:1000,minted:51200,mid:8000,price:1.6}),
   B({sym:'DESU',label:'burn day',kind:'burn',net:5e7,burned:5e7,minted:0,price:0.0143}),
   B({sym:'BGB',label:'overdue',kind:'gap',net:0,burned:0,minted:0,since:190,gap:91,price:5})],deposits:[],leaders:[{t:{sym:'DESU'},yr:56.8}]};
 const X=compose({...d,burns:d.burns.slice(0,3)},{date:'18 Dec 2026',usd:$,fm:k}).x+'\n'+compose({...d,burns:d.burns.slice(3)},{date:'18 Dec 2026',usd:$,fm:k}).x;
 check('X lines give the figures, not only "unusually high / low"',()=>{
  assert(/^#PUMP: unusually high burn, 1\.21B burned \(\$30\.3K\), 3\.1× a typical day$/m.test(X),X);
  assert(/^#FLIP: unusually low burn, 2\.1K burned \(\$483\) vs 25\.0K on a typical day$/m.test(X),X);
  assert(/^#GNS: unusually low burn, 50\.2K net minted \(\$80\.3K\) vs 8\.0K on a typical day$/m.test(X),X);
  assert(/^#DESU: burn day, 50\.00M burned \(\$715\.0K\)$/m.test(X),X);
  assert(/^#BGB: overdue, last burn 190 days ago, usually every 91$/m.test(X),X);});
 const many2={burns:Array.from({length:4},(_,i)=>B({sym:'TOK'+i,label:'unusually high',kind:'steady',net:1.21e9,burned:1.21e9,minted:0,mid:3.9e8,price:2.5e-5})),deposits:[],leaders:[{t:{sym:'DESU'},yr:56.8}]};
 const Y=compose(many2,{date:'18 Dec 2026',usd:$,fm:k}).x;
 check('a long day drops the comparisons before dropping any token, and keeps the figures',()=>{assert(xLen(Y)<=280,xLen(Y));assert(/^#TOK3: unusually high burn, 1\.21B burned \(\$30\.3K\)$/m.test(Y),Y);assert(!/typical/.test(Y));assert(/Net burn\/yr/.test(Y));});
}
check('Telegram: no tokenfurnace.org footer, even on a quiet day',()=>{
  assert(!/on-chain data/.test(P.telegram),P.telegram);assert(!/on-chain data/.test(compose({burns:[],deposits:[],leaders:[]},{date:'x',usd}).telegram));});
const quiet=compose({burns:[],deposits:[],leaders:[]},{date:'14 Dec 2026',usd});
check('a quiet day still posts, and says so',()=>{assert(/Quiet day/.test(quiet.telegram)&&/Quiet day/.test(quiet.x));assert(!/Net burn per year/.test(quiet.telegram),'no leaders without a key');});

const series=(arr)=>({days:arr.map((_,i)=>i*86400),total:arr});
check('deposit moves: ±1% in a day, new highs and lows on a 3% move; slow drifts are quiet',()=>{
  const flat=Array(100).fill(100);
  assert.strictEqual(depMove(series([...flat,100.9])),null);assert.deepStrictEqual(depMove(series([...flat,101.1])).why,['+1.1% in a day']);assert.deepStrictEqual(depMove(series([...flat,98])).why,['−2.0% in a day']);
  assert.deepStrictEqual(depMove(series([...flat,88])).why,['−12% in a day','new 90-day low']);
  assert.deepStrictEqual(depMove(series([...flat,150])).why,['+50% in a day','new all-time high']);
  assert.deepStrictEqual(depMove(series([200,...flat,105])).why,['+5.0% in a day','new 90-day high']);assert.deepStrictEqual(depMove(series([...flat,95])).why,['−5.0% in a day','new 90-day low']);});
check('a deposit move shows the balance held and the change in dollars, so a drop never reads as the balance',()=>{
  const p=compose({burns:[],leaders:[],deposits:[{sym:'AVNT',title:'Veranta USDC vault',slug:'avnt',now:9.96e6,prev:11.45e6,chg:-13,why:['−13% in a day','new 90-day low']}]},{date:'17 Dec 2026',usd:v=>'$'+(v/1e6).toFixed(2)+'M'});
  assert(p.telegram.includes('$9.96M held, −$1.49M (−13%) in a day, new 90-day low'),p.telegram);
  assert(p.x.includes('Deposits, 24h: #AVNT −$1.49M (−13%)'),p.x);});
check('a full day on X: deposits lose their dollars, then the smallest moves go, before any burn is dropped',()=>{
  const M=v=>'$'+(v/1e6).toFixed(2)+'M',D=(sym,now,prev)=>({sym,title:sym,slug:'x',now,prev,why:[(now>prev?'+':'−')+Math.abs((now/prev-1)*100).toFixed(1)+'% in a day']});
  const deposits=[D('HYPE',5.5e9,5.44e9),D('ASTER',456e6,444e6),D('AVNT',9.97e6,9.53e6),D('OVER',.798e6,.822e6)],leaders=[{t:{sym:'DESU'},yr:56.8},{t:{sym:'PUMP'},yr:19.2},{t:{sym:'OVER'},yr:16.2}];
  const burn=i=>({sym:'TOK'+i,label:'unusually high',kind:'burn',burned:130200,net:130200,minted:0,price:4.2,slug:'t',text:'.'}),go=n=>compose({burns:Array.from({length:n},(_,i)=>burn(i)),deposits,leaders},{date:'22 Dec 2026',usd:M}).x;
  assert(/Deposits, 24h: #HYPE \+\$60\.00M \(\+1\.1%\) · #ASTER/.test(go(0)),go(0));const y=go(3);assert(xLen(y)<=280);assert(/#HYPE \+1\.1% · #ASTER \+2\.7%/.test(y)&&/#TOK2/.test(y),y);
  for(let n=0;n<12;n++)assert(xLen(go(n))<=280);});
check('the site file keeps one entry per day, newest first, at most 30, and replaces a re-run of the same day',()=>{
  const d={burns:[],deposits:[],leaders:[],total:{usd:1,n:1},latest:[],moves:[],last:{}};
  let f=null;for(let i=1;i<=35;i++)f=dailyFile(f,d,{day:'2026-11-'+String(i).padStart(2,'0'),date:'x',withKey:true});
  assert.strictEqual(f.days.length,30);assert.strictEqual(f.days[0].day,'2026-11-35');
  f=dailyFile(f,{...d,total:{usd:9,n:2}},{day:'2026-11-35',date:'x',withKey:true});
  assert.strictEqual(f.days.length,30);assert.strictEqual(f.days[0].total.usd,9);assert.strictEqual(f.days.filter(x=>x.day==='2026-11-35').length,1);});
// X, OAuth 2.0: the refresh token is traded for an access token, the new refresh token is saved before posting,
// and a failed refresh posts nothing. fetch is mocked.
const acheck=async(name,fn)=>{try{await fn();console.log('ok    '+name);}catch(e){failures++;console.log('FAIL  '+name+' - '+e.message);}};
function mockX(tokenReply){const log=[];globalThis.fetch=async(url,o)=>{log.push({url,...o});
  if(url.endsWith('/oauth2/token'))return{ok:tokenReply.ok!==false,status:tokenReply.ok===false?400:200,json:async()=>tokenReply.body};
  return{ok:true,status:201,text:async()=>'{}',json:async()=>({})};};return log;}
(async()=>{
  await acheck('X: refresh with Basic client auth, save the new refresh token, then post with the new access token',async()=>{
    const log=mockX({body:{access_token:'AT1',refresh_token:'RT2'}}),saved=[];
    await sendX('hello',{clientId:'cid',clientSecret:'csec',refresh:'RT1',save:async v=>{saved.push(v);assert.strictEqual(log.length,1,'saved before posting');}});
    assert.strictEqual(log[0].url,'https://api.x.com/2/oauth2/token');
    assert.strictEqual(log[0].headers.Authorization,'Basic '+Buffer.from('cid:csec').toString('base64'));
    const b=new URLSearchParams(log[0].body);assert.strictEqual(b.get('grant_type'),'refresh_token');assert.strictEqual(b.get('refresh_token'),'RT1');
    assert.deepStrictEqual(saved,['RT2']);
    assert.strictEqual(log[1].url,'https://api.x.com/2/tweets');assert.strictEqual(log[1].headers.Authorization,'Bearer AT1');
    assert.strictEqual(JSON.parse(log[1].body).text,'hello');});
  await acheck('X: a refused refresh posts nothing and says how to fix it',async()=>{
    const log=mockX({ok:false,body:{error:'invalid_request',error_description:'Value passed for the token was invalid.'}});let saved=0;
    await assert.rejects(sendX('hello',{clientId:'c',clientSecret:'s',refresh:'old',save:async()=>{saved++;}}),/bot-secrets\.ps1.*sign the bot in again/);
    assert.strictEqual(log.length,1);assert.strictEqual(saved,0);});
  await acheck('X: if saving the new refresh token fails, nothing is posted',async()=>{
    const log=mockX({body:{access_token:'AT',refresh_token:'RT9'}});
    await assert.rejects(sendX('hello',{clientId:'c',clientSecret:'s',refresh:'RT8',save:async()=>{throw new Error('save failed');}}),/save failed/);
    assert.strictEqual(log.length,1);});
  await acheck('Telegram: no link card under the post',async()=>{
    let body;globalThis.fetch=async(u,o)=>{body=JSON.parse(o.body);return {ok:true,status:200,json:async()=>({ok:true})};};
    await sendTelegram('• <a href="https://tokenfurnace.org/#flip">FLIP</a>');assert.deepStrictEqual(body.link_preview_options,{is_disabled:true});
    assert(!('disable_web_page_preview' in body));});
  const down=cause=>Object.assign(new TypeError('fetch failed'),{cause});
  await acheck('Telegram: tries again when it could not connect, then posts once',async()=>{
    let n=0,sent=0;const causes=[{code:'UND_ERR_CONNECT_TIMEOUT'},{code:'ENOTFOUND',syscall:'getaddrinfo'},{code:'ETIMEDOUT',errors:[{code:'ETIMEDOUT',syscall:'connect'}]}];
    globalThis.fetch=async()=>{if(n<3)throw down(causes[n++]);sent++;return {ok:true,status:200,json:async()=>({ok:true})};};
    await sendTelegram('hi',[0,0,0]);assert.strictEqual(n,3);assert.strictEqual(sent,1);
    n=0;globalThis.fetch=async()=>{n++;throw down({code:'ECONNREFUSED',syscall:'connect'});};
    await assert.rejects(sendTelegram('hi',[0,0,0]),/could not connect after 4 tries \(ECONNREFUSED\)/);assert.strictEqual(n,4);});
  await acheck('Telegram: a connection lost midway is never retried (it may have been delivered), and the error hides the address',async()=>{
    for(const cause of [{code:'ECONNRESET',syscall:'read'},{code:'UND_ERR_SOCKET'},{code:'UND_ERR_HEADERS_TIMEOUT'},undefined]){
      let n=0;globalThis.fetch=async()=>{n++;throw down(cause);};
      await assert.rejects(sendTelegram('hi',[0,0,0]),e=>/may or may not have arrived/.test(e.message)&&!/api\.telegram/.test(e.message));assert.strictEqual(n,1);}});
  console.log(failures?failures+' check(s) failed':'All checks passed');process.exit(failures?1:0);
})();
