// Makes the push keys once, at setup, after the helper is deployed (see worker/README.md):
// the VAPID key pair (signs every notification) and the helper's admin token.
// - Hands ADMIN_TOKEN and VAPID_PUBLIC straight to the Worker (`wrangler secret put`, through stdin).
// - Shows VAPID_PRIVATE and PUSH_ADMIN_TOKEN ONCE on screen, for you to paste into GitHub's secrets.
// Nothing is written to a file. It runs only in a real terminal, so the secrets never end up in a tool's log.
// Run from the worker folder, in your own terminal: node ../tools/push-keys.js
//   (Windows, if node isn't found: & "C:\Program Files\nodejs\node.exe" ..\tools\push-keys.js)
const crypto=require('crypto'),path=require('path'),{spawnSync}=require('child_process'),{vapidKeys}=require('./webpush.js');
if(!process.stdout.isTTY||!process.stdin.isTTY){console.log('Run this yourself in a terminal window: it shows secrets once and must not be captured by another program.');process.exit(1);}
// npx sits beside node, even when node isn't on PATH (Windows spells the variable Path)
const withNode=()=>{const e={...process.env},k=Object.keys(e).find(x=>x.toUpperCase()==='PATH')||'PATH';e[k]=path.dirname(process.execPath)+path.delimiter+(e[k]||'');return e;};
const k=vapidKeys(),admin=crypto.randomBytes(32).toString('base64url');
for(const [name,value] of [['ADMIN_TOKEN',admin],['VAPID_PUBLIC',k.publicKey]]){
  const r=spawnSync('npx',['wrangler','secret','put',name],{input:value,stdio:['pipe','inherit','inherit'],shell:process.platform==='win32',env:withNode()});
  if(r.status!==0){console.log('\nCould not set '+name+' on the Worker. Nothing to clean up: run this again once `npx wrangler whoami` shows you signed in.');process.exit(1);}
}
console.log('\nWorker secrets set. Now open GitHub → token-furnace-watch → Settings → Secrets and variables → Actions → New repository secret,');
console.log('and add these two (shown only now; close this window afterwards):\n');
console.log('  Name: VAPID_PRIVATE      Value: '+k.privateKey);
console.log('  Name: PUSH_ADMIN_TOKEN   Value: '+admin+'\n');
console.log('Public key (safe to share): '+k.publicKey);
