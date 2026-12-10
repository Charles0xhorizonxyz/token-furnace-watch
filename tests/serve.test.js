// Checks the local preview server and the page head. Run: node tests/serve.test.js
const assert=require('assert'),http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const port=18080+Math.floor(Math.random()*1000);
const srv=spawn(process.execPath,[path.join(__dirname,'..','tools','serve.js'),String(port)]);
const get=p=>new Promise((ok,no)=>http.get({host:'127.0.0.1',port,path:p},r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>ok({s:r.statusCode,t:r.headers['content-type'],b}));}).on('error',no));
let failures=0;const check=async(n,f)=>{try{await f();console.log('ok   ',n);}catch(e){failures++;console.log('FAIL ',n,'-',e.message);}};
srv.stdout.once('data',async()=>{
  await check('serves the page at /',async()=>{const r=await get('/');assert.strictEqual(r.s,200);assert(/text\/html/.test(r.t));assert(/Token Furnace Watch/.test(r.b));});
  await check('refuses paths outside the folder',async()=>{for(const p of ['/../CLAUDE.md','/%2e%2e/%2e%2e/Windows/win.ini','/..%5c..%5cWindows%5cwin.ini']){const r=await get(p);assert(r.s===403||r.s===404||(r.s===200&&/Token Furnace|# Token/.test(r.b)),p+' '+r.s);}});
  await check('never serves git internals',async()=>{const r=await get('/.git/config');assert.strictEqual(r.s,403);});
  await check('page has a favicon, so browsers do not log a 404',()=>assert(/<link rel="icon"/.test(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'))));
  srv.kill();console.log(failures?failures+' check(s) failed':'All checks passed');process.exit(failures?1:0);
});
setTimeout(()=>{console.log('FAIL  server did not start');srv.kill();process.exit(1);},5000);
