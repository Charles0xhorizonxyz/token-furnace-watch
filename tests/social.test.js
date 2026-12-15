// Checks the daily social post (tools/social.js): X's OAuth signature, the 280-character limit, escaping for Telegram,
// and which deposit moves make a line. No network. Run: node tests/social.test.js
const assert=require('assert'),{compose,depMove,oauthSign,xLen}=require('../tools/social.js');
let failures=0;const check=(name,fn)=>{try{fn();console.log('ok    '+name);}catch(e){failures++;console.log('FAIL  '+name+' - '+e.message);}};

check('OAuth 1.0a signature matches the worked example in X\'s documentation',()=>{
  const p={status:'Hello Ladies + Gentlemen, a signed OAuth request!',include_entities:'true',oauth_consumer_key:'xvz1evFS4wEEPTGEFPHBog',
    oauth_nonce:'kYjzVBB8Y0ZFabxSWbWovY3uYSQ2pTgmZeNu2VS4cg',oauth_signature_method:'HMAC-SHA1',oauth_timestamp:'1318622958',
    oauth_token:'370773112-GmHxMAgYyLbNEtIKZeRNFsMKPR9EyMZeS9weJAEb',oauth_version:'1.0'};
  assert.strictEqual(oauthSign('POST','https://api.twitter.com/1.1/statuses/update.json',p,'kAcSOqF21Fu85e7zjz7ZN2U4ZRhfV3WpwPAoE3Z7kBw','LswwdoUaIvS8ltyTt5jkRh4J50vUPVVHtR2YPi5kE'),'hCtSmYh+iHYCEqBWrE7C7hYmtUk=');});

const usd=v=>'$'+Math.round(v);
const many={burns:Array.from({length:12},(_,i)=>({sym:'TOK'+i,label:'burn day',text:'1,000 TOK burned.',slug:'tok'+i})),
  deposits:[{sym:'ASTER',title:'Aster <deposits>',now:4e8,chg:-12,why:['−12% in a day']}],leaders:[{t:{sym:'PUMP'},yr:19.3},{t:{sym:'OVER'},yr:16.2},{t:{sym:'BONK'},yr:8.5}]};
const P=compose(many,{date:'14 Dec 2026',usd});
check('the X post stays within 280 characters and keeps the leaders',()=>{assert(xLen(P.x)<=280,xLen(P.x));assert(/Net burn\/yr: PUMP 19\.3%/.test(P.x));assert(!/https?:\/\//.test(P.x),'no link');});
check('the Telegram post escapes names and links each token',()=>{assert(/Aster &lt;deposits&gt;/.test(P.telegram)&&!/<deposits>/.test(P.telegram));assert(/<a href="https:\/\/tokenfurnace\.org\/#tok0">TOK0<\/a>: Burn day/.test(P.telegram));});
const quiet=compose({burns:[],deposits:[],leaders:[]},{date:'14 Dec 2026',usd});
check('a quiet day still posts, and says so',()=>{assert(/Quiet day/.test(quiet.telegram)&&/Quiet day/.test(quiet.x));assert(!/Net burn per year/.test(quiet.telegram),'no leaders without a key');});

const series=(arr)=>({days:arr.map((_,i)=>i*86400),total:arr});
check('deposit moves: ±10% in a day, new highs and lows on a 3% move; slow drifts are quiet',()=>{
  const flat=Array(100).fill(100);
  assert.strictEqual(depMove(series([...flat,101])),null);assert.strictEqual(depMove(series([...flat,98])),null);
  assert.deepStrictEqual(depMove(series([...flat,88])).why,['−12% in a day','new 90-day low']);
  assert.deepStrictEqual(depMove(series([...flat,150])).why,['+50% in a day','new all-time high']);
  assert.deepStrictEqual(depMove(series([200,...flat,105])).why,['new 90-day high']);assert.deepStrictEqual(depMove(series([...flat,95])).why,['new 90-day low']);});
console.log(failures?failures+' check(s) failed':'All checks passed');process.exit(failures?1:0);
