import dns from 'node:dns';
import https from 'node:https';

const TIMEOUT_MS = 8_000;
const MAX_RESPONSE_BYTES = 64 * 1024;
export async function sendViaHttps(
  apiKey: string,
  payload: Record<string, unknown>,
  idempotencyKey?: string
): Promise<{ ok: boolean; status: number; body: { id?: string; message?: string } }> {
  return new Promise((resolve, reject) => {
    // Preserve the existing fallback resolver choice without mutating process-wide DNS.
    const resolver = new dns.Resolver({ timeout: 2500, tries: 2 });
    resolver.setServers(['8.8.8.8', '1.1.1.1']);
    let settled = false;
    const timer: { value?: ReturnType<typeof setTimeout> } = {};
    const finish = (error?: Error, result?: { ok: boolean; status: number; body: { id?: string; message?: string } }) => {
      if (settled) return;
      settled = true;
      if (timer.value) clearTimeout(timer.value);
      resolver.cancel();
      if (error) reject(error);
      else if (result) resolve(result);
      else reject(new Error('Email provider response unavailable.'));
    };
    const customLookup: https.RequestOptions['lookup'] = (hostname, opts, cb) => {
      if (typeof opts === 'function') { cb = opts; opts = {}; }
      resolver.resolve4(hostname, (err, addrs) => {
        if (settled) return;
        if (err || !addrs || addrs.length === 0) dns.lookup(hostname, opts as dns.LookupOneOptions, cb);
        else if (opts && (opts as dns.LookupAllOptions).all) {
          (cb as (err: Error | null, addresses: dns.LookupAddress[]) => void)(null, addrs.map(a => ({address:a,family:4})));
        } else cb(null, addrs[0], 4);
      });
    };
    const data = JSON.stringify(payload);
    const req = https.request('https://api.resend.com/emails', {
      method:'POST', lookup:customLookup, timeout:TIMEOUT_MS,
      headers:{Authorization:`Bearer ${apiKey}`,'Content-Type':'application/json','Content-Length':Buffer.byteLength(data),'User-Agent':'resend-node:6.34.1',...(idempotencyKey?{'Idempotency-Key':idempotencyKey}:{})},
    }, res => {
      let size=0; const chunks:Buffer[]=[];
      res.on('data', chunk => {
        if(settled)return;
        const bytes=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);
        size+=bytes.length;
        if(size>MAX_RESPONSE_BYTES){const error=new Error('Email provider response too large.');finish(error);res.destroy();req.destroy();return;}
        chunks.push(bytes);
      });
      res.on('error', error => finish(error));
      res.on('aborted', () => finish(new Error('Email provider response interrupted.')));
      res.on('end', () => {
        if(settled)return;
        const status=res.statusCode||500;
        try {
          const parsed:unknown=JSON.parse(Buffer.concat(chunks).toString('utf8'));
          if(typeof parsed!=='object'||parsed===null||Array.isArray(parsed))throw Error();
          const value=parsed as Record<string,unknown>;
          finish(undefined,{ok:status>=200&&status<300,status,body:{...(typeof value.id==='string'?{id:value.id}:{}),...(typeof value.message==='string'?{message:value.message.slice(0,300)}:{})}});
        } catch { finish(undefined,{ok:false,status,body:{message:'Email provider returned an invalid response.'}}); }
      });
    });
    const abort=()=>{const error=new Error('Email request timed out.');finish(error);req.destroy();};
    req.on('timeout', abort);
    req.on('error', error=>finish(error));
    timer.value=setTimeout(abort,TIMEOUT_MS);
    req.write(data);req.end();
  });
}
