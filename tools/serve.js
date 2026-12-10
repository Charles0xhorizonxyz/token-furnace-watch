// Local preview server for Token Furnace Watch. No dependencies. Run: node tools/serve.js [port]
// Serves this folder on http://127.0.0.1:<port>/ (this computer only), so the page can be checked before pushing.
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),port=Number(process.argv[2])||8080;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.md':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
http.createServer((req,res)=>{
  let rel;try{rel=decodeURIComponent(new URL(req.url,'http://x').pathname);}catch(e){res.writeHead(400);return res.end('Bad request');}
  if(rel.endsWith('/'))rel+='index.html';
  const file=path.resolve(root,'.'+rel);
  // stay inside the project folder, and never serve git internals or the parked "To delete" folder
  if(!file.startsWith(root+path.sep)||/[\\/](\.git|To delete)([\\/]|$)/.test(file.slice(root.length))){res.writeHead(403);return res.end('Forbidden');}
  fs.readFile(file,(err,buf)=>{
    if(err){res.writeHead(404,{'Content-Type':'text/plain'});return res.end('Not found');}
    res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});res.end(buf);});
}).listen(port,'127.0.0.1',()=>console.log('Token Furnace Watch preview: http://localhost:'+port+'/  (Ctrl+C to stop)'));
