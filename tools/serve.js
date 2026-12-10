// Local preview server for Token Furnace Watch. No dependencies. Run: node tools/serve.js [port] [--push]
// Serves this folder on http://127.0.0.1:<port>/ (this computer only), so the page can be checked before pushing.
// --push also runs the push helper (worker/worker.mjs) at /api with in-memory storage and a throwaway key pair,
// and writes their details to a file in the system temp folder for `node tools/daily.js --local=<file>`.
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),port=Number(process.argv.find(x=>/^\d+$/.test(x)))||8080,PUSH=process.argv.includes('--push');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.md':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};

let worker=null,env=null;
if(PUSH){
  const kv=new Map(),keys=require('./webpush.js').vapidKeys(),admin=crypto.randomBytes(24).toString('base64url');
  env={ORIGINS:`http://localhost:${port},http://127.0.0.1:${port}`,ADMIN_TOKEN:admin,VAPID_PUBLIC:keys.publicKey,SUBS:{
    async get(k){return kv.has(k)?kv.get(k):null;},async put(k,v){kv.set(k,v);},async delete(k){kv.delete(k);},
    async list({prefix}){return {keys:[...kv.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true};}}};
  const file=path.join(os.tmpdir(),'furnace-watch-push-local.json'); // one name, overwritten each run (a hard stop skips the cleanup below)
  fs.writeFileSync(file,JSON.stringify({api:`http://localhost:${port}/api`,site:`http://localhost:${port}/`,admin,privateKey:keys.privateKey}),{mode:0o600});
  worker=import(require('url').pathToFileURL(path.join(root,'worker','worker.mjs')).href);
  process.on('exit',()=>{try{fs.unlinkSync(file);}catch(e){}});process.on('SIGINT',()=>process.exit(0));
  console.log('Push helper at /api (in memory, throwaway keys). Send: node tools/daily.js --local="'+file+'"');
}

http.createServer(async(req,res)=>{
  let rel;try{rel=decodeURIComponent(new URL(req.url,'http://x').pathname);}catch(e){res.writeHead(400);return res.end('Bad request');}
  if(worker&&(rel==='/api'||rel.startsWith('/api/'))){
    const chunks=[];for await(const c of req)chunks.push(c);
    const r=await (await worker).handle(new Request('http://localhost:'+port+req.url,{method:req.method,headers:req.headers,body:/^(GET|HEAD)$/.test(req.method)?undefined:Buffer.concat(chunks)}),env);
    res.writeHead(r.status,Object.fromEntries(r.headers));return res.end(Buffer.from(await r.arrayBuffer()));
  }
  if(rel.endsWith('/'))rel+='index.html';
  const file=path.resolve(root,'.'+rel);
  // stay inside the project folder, and never serve git internals or the parked "To delete" folder
  if(!file.startsWith(root+path.sep)||/[\\/](\.git|To delete)([\\/]|$)/.test(file.slice(root.length))){res.writeHead(403);return res.end('Forbidden');}
  fs.readFile(file,(err,buf)=>{
    if(err){res.writeHead(404,{'Content-Type':'text/plain'});return res.end('Not found');}
    res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});res.end(buf);});
}).listen(port,'127.0.0.1',()=>console.log('Token Furnace Watch preview: http://localhost:'+port+'/  (Ctrl+C to stop)'));
