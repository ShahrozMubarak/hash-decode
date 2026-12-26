import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import https from 'node:https';
import {assertOrigin, readJson} from '../lib/http.ts';
import {getToken, sessionCookie, requireRecent, ownerPageRequest, assertOwnerLoginOrigin} from '../lib/owner-session.ts';
import {inquirySchema,subscriberSchema} from '../lib/form-validation.ts';
import {sendViaHttps} from '../lib/resend-dns-fallback.ts';

test('production cookie and explicit local-development cookie',()=>{
 const token='ab'.repeat(32), req=new Request('http://127.0.0.1:4188/api/session');
 const old=process.env.NODE_ENV;
 try {
  process.env.NODE_ENV='production';
  assert.match(sessionCookie(token,60,req),/^__Host-hd_admin=.*Secure/);
  assert.equal(getToken('hd_admin='+token,req),null);
  process.env.NODE_ENV='test';
  assert.match(sessionCookie(token,60,req),/^hd_admin=/);
  assert.equal(getToken('hd_admin='+token,req),token);
 } finally {process.env.NODE_ENV=old;}
});
test("configured HTTP development session reopens; locked production refuses login and retains secure cookie policy",()=>{
 const env=process.env.NODE_ENV, origin=process.env.APP_ORIGIN, token="ab".repeat(32);
 try {
  process.env.NODE_ENV="test";
  const login=new Request("http://127.0.0.1:4188/api/session"); delete process.env.APP_ORIGIN;
  assert.throws(()=>assertOwnerLoginOrigin(login),e=>e.code==="LOCAL_OWNER_ORIGIN");
  process.env.APP_ORIGIN=new URL(login.url).origin;
  assert.doesNotThrow(()=>assertOwnerLoginOrigin(login));
  const cookie=sessionCookie(token,60,login);
  assert.equal(getToken(cookie,ownerPageRequest({cookie})),token);
  process.env.NODE_ENV="production";process.env.APP_ORIGIN="https://studio.example";
  const secureLogin=new Request("https://studio.example/api/session");
  assert.throws(()=>assertOwnerLoginOrigin(secureLogin),e=>e.code==="OWNER_UNAVAILABLE");
  const secureCookie=sessionCookie(token,60,secureLogin);
  assert.equal(getToken(secureCookie,ownerPageRequest({cookie:secureCookie})),token);
  assert.throws(()=>assertOwnerLoginOrigin(login),e=>e.code==="OWNER_UNAVAILABLE");
 } finally {if(env===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=env;if(origin===undefined)delete process.env.APP_ORIGIN;else process.env.APP_ORIGIN=origin;}
});
test('recent authenticator verification expires after 15 minutes',()=>{
 const now=1700000000000;
 assert.doesNotThrow(()=>requireRecent({reauthenticatedAt:new Date(now-1000)},now));
 for(const session of [{},{reauthenticatedAt:new Date(now-900000)},{reauthenticatedAt:new Date(now+1000)}])
  assert.throws(()=>requireRecent(session,now),e=>e.code==='REAUTH_REQUIRED');
});
test('exact configured application origin and ordinary JSON request', async()=>{
 const prior=process.env.APP_ORIGIN;
 try {
  process.env.APP_ORIGIN='https://studio.example';
  assert.doesNotThrow(()=>assertOrigin(new Request('https://worker.example/api/inquiries',{headers:{origin:'https://studio.example'}})));
  assert.throws(()=>assertOrigin(new Request('https://worker.example/api/inquiries',{headers:{origin:'https://another.example'}})),e=>e.code==='ORIGIN');
  assert.deepEqual(await readJson(new Request('https://studio.example/api/inquiries',{method:'POST',headers:{'content-type':'application/json; charset=utf-8'},body:'{"sample":true}'})),{sample:true});
 } finally {if(prior===undefined)delete process.env.APP_ORIGIN;else process.env.APP_ORIGIN=prior;}
});
test('normal contact form fields and strict bounded records',()=>{
 const input={name:'Fixture',email:'fixture@example.test',topic:'Web Development',budget:'PKR 50,000 – 100,000',brief:'Sample inquiry only',timeline:'Flexible',nda:true,submissionId:'fixture_abc123',startedAt:String(Date.now())};
 assert.equal(inquirySchema.safeParse(input).success,true);
 assert.equal(inquirySchema.safeParse({...input,unused:'extra'}).success,false);
 assert.equal(inquirySchema.safeParse({...input,email:'invalid'}).success,false);
 assert.equal(subscriberSchema.safeParse({email:'fixture@example.test'}).success,true);
});
test('login no longer auto-provisions credentials and requires configured authenticator',()=>{
 const src=readFileSync(new URL('../app/api/session/route.ts',import.meta.url),'utf8');
 assert.equal(src.includes('getConfiguredAdminCredentials'),false);
 assert.equal(src.includes('configuredPassword'),false);
 assert.equal(src.includes('OWNER_NOT_CONFIGURED'),true);
 assert.equal(src.includes('consumeSecondFactor(owner, code)'),true);
});
test('email fallback ordinary mocked provider response',async t=>{
 t.mock.method(https,'request',(_url,_opts,callback)=>{
  const req=new EventEmitter();req.write=()=>{};req.destroy=()=>{};req.end=()=>{
   const res=new EventEmitter();res.statusCode=200;res.destroy=()=>{};
   callback(res);res.emit('data',Buffer.from('{"id":"synthetic"}'));res.emit('end');
  };return req;
 });
 assert.deepEqual(await sendViaHttps('synthetic-key',{message:'fixture'}),{ok:true,status:200,body:{id:'synthetic'}});
});
test('email fallback bounds oversized mocked provider response',async t=>{
 t.mock.method(https,'request',(_url,_opts,callback)=>{
  const req=new EventEmitter();req.write=()=>{};req.destroy=()=>{};req.end=()=>{
   const res=new EventEmitter();res.statusCode=200;res.destroy=()=>{};
   callback(res);res.emit('data',Buffer.alloc(65537));res.emit('end');
  };return req;
 });
 await assert.rejects(sendViaHttps('synthetic-key',{message:'fixture'}),/response too large/);
});
