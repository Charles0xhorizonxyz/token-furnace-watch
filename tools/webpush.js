// Web Push sender with no dependencies (Node 18+): encrypts a message for one browser (RFC 8291, aes128gcm)
// and signs the request with the site's VAPID key (RFC 8292), so push services accept it only from us.
// Keys are base64url: the private key is the 32-byte P-256 scalar, the public key the 65-byte uncompressed point.
const crypto=require('crypto');
const b64u=b=>Buffer.from(b).toString('base64url');
const unb64u=s=>Buffer.from(String(s),'base64url');
const hmac=(key,data)=>crypto.createHmac('sha256',key).update(data).digest();

// a new VAPID key pair; the private half belongs only in a secret store, never in the repo or a log
function vapidKeys(){const e=crypto.createECDH('prime256v1');e.generateKeys();return {publicKey:b64u(e.getPublicKey()),privateKey:b64u(e.getPrivateKey())};}
const publicFrom=priv=>{const e=crypto.createECDH('prime256v1');e.setPrivateKey(unb64u(priv));return b64u(e.getPublicKey());};
function privateKeyObject(priv){
  const pub=unb64u(publicFrom(priv));
  return crypto.createPrivateKey({format:'jwk',key:{kty:'EC',crv:'P-256',d:b64u(unb64u(priv)),x:b64u(pub.subarray(1,33)),y:b64u(pub.subarray(33,65))}});
}
// Authorization header for one push service (aud = its origin), valid 12 hours
function vapidHeader(endpoint,priv,subject,now=Date.now()){
  const aud=new URL(endpoint).origin;
  const head=b64u(JSON.stringify({typ:'JWT',alg:'ES256'})),body=b64u(JSON.stringify({aud,exp:Math.floor(now/1000)+12*3600,sub:subject}));
  const sig=crypto.sign('sha256',Buffer.from(head+'.'+body),{key:privateKeyObject(priv),dsaEncoding:'ieee-p1363'});
  return 'vapid t='+head+'.'+body+'.'+b64u(sig)+', k='+publicFrom(priv);
}
// the encrypted body for a browser's subscription keys {p256dh, auth}
function encrypt(payload,keys,salt=crypto.randomBytes(16),local=null){
  const ua=unb64u(keys.p256dh),auth=unb64u(keys.auth);
  if(ua.length!==65||ua[0]!==4||auth.length!==16)throw new Error('bad subscription keys');
  const as=local||crypto.createECDH('prime256v1');if(!local)as.generateKeys();
  const asPub=as.getPublicKey(),shared=as.computeSecret(ua);
  const ikm=hmac(hmac(auth,shared),Buffer.concat([Buffer.from('WebPush: info\0'),ua,asPub,Buffer.from([1])]));
  const prk=hmac(salt,ikm);
  const cek=hmac(prk,Buffer.from('Content-Encoding: aes128gcm\0\x01','binary')).subarray(0,16);
  const nonce=hmac(prk,Buffer.from('Content-Encoding: nonce\0\x01','binary')).subarray(0,12);
  const c=crypto.createCipheriv('aes-128-gcm',cek,nonce);
  const ct=Buffer.concat([c.update(Buffer.concat([Buffer.from(payload),Buffer.from([2])])),c.final(),c.getAuthTag()]);
  const rs=Buffer.alloc(4);rs.writeUInt32BE(4096);
  return Buffer.concat([salt,rs,Buffer.from([asPub.length]),asPub,ct]);
}
// send one message; resolves to the push service's status (201 = accepted, 404 / 410 = the subscription is gone)
async function send(sub,message,{privateKey,subject,ttl=86400,urgency='normal',topic},fetchFn=fetch){
  const body=encrypt(JSON.stringify(message),sub.keys);
  const headers={'Content-Type':'application/octet-stream','Content-Encoding':'aes128gcm',TTL:String(ttl),Urgency:urgency,Authorization:vapidHeader(sub.endpoint,privateKey,subject)};
  if(topic)headers.Topic=String(topic).replace(/[^A-Za-z0-9_-]/g,'').slice(0,32); // a newer message with the same topic replaces an undelivered one
  const r=await fetchFn(sub.endpoint,{method:'POST',headers,body});
  return r.status;
}
module.exports={vapidKeys,publicFrom,vapidHeader,encrypt,send,b64u,unb64u};
