import test from "node:test";
import assert from "node:assert/strict";
import { ownerReleaseEnabled, isOwnerApiPath } from "../lib/owner-release.ts";
import { requireOwner } from "../lib/owner-session.ts";
import * as session from "../app/api/session/route.ts";
import * as admin from "../app/api/admin/route.ts";
import * as upload from "../app/api/upload/route.ts";
import { GET as oldAdmin } from "../app/admin/route.ts";
test("production and hosted owner lock cannot be overridden by inherited environment flags",()=>{
 for(const env of [{},{NODE_ENV:"production"},{NODE_ENV:"development",VERCEL:"1"},{NODE_ENV:"development",APP_ENV:"production"},{NODE_ENV:"test",VERCEL_ENV:"preview"},{NODE_ENV:"production",HASHDECODE_OWNER_RELEASE_STATE:"owner-verified"},{NODE_ENV:"development"},{NODE_ENV:"development",APP_ORIGIN:"https://example.test"}])assert.equal(ownerReleaseEnabled(env),false);
 assert.equal(ownerReleaseEnabled({NODE_ENV:"development",APP_ORIGIN:"http://127.0.0.1:4188"},"http://127.0.0.1:4188"),true);
 assert.equal(ownerReleaseEnabled({NODE_ENV:"development",APP_ORIGIN:"http://127.0.0.1:4188"},"https://example.test"),false);
 assert.equal(ownerReleaseEnabled({NODE_ENV:"development",APP_ORIGIN:"http://127.0.0.1:4188/"}),false);
 assert.equal(ownerReleaseEnabled({NODE_ENV:"test"}),true);
});
test("lock boundary matches private API routes, without excluding public inquiry/subscription/API aliases",()=>{
 for(const p of ["/api/session","/api/admin","/api/admin/a","/api/upload"])assert.equal(isOwnerApiPath(p),true);
 for(const p of ["/","/contact","/api/inquiries","/api/subscribe","/api/csp-report","/api/challenge","/api/administer","/demos/octo-hive-personal/index.html"])assert.equal(isOwnerApiPath(p),false);
});
test("locked production refuses anonymous and synthetic-session reads/actions/login before DB or body checks",async()=>{
 const keys=["NODE_ENV","VERCEL","VERCEL_ENV","APP_ENV","HASHDECODE_OWNER_RELEASE_STATE","MONGODB_URI","MONGO_URI","MONGODB_URL","DATABASE_URL"],previous=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 try{
  process.env.NODE_ENV="production";process.env.VERCEL="1";process.env.APP_ENV="production";process.env.HASHDECODE_OWNER_RELEASE_STATE="owner-verified";
  for(const k of ["MONGODB_URI","MONGO_URI","MONGODB_URL","DATABASE_URL"])delete process.env[k];
  for(const cookie of ["","__Host-hd_admin="+"ab".repeat(32),"hd_admin="+"cd".repeat(32)]){
   const req=(p,body)=>new Request("https://hashdecode.test"+p,{method:body===undefined?"GET":"POST",headers:{Cookie:cookie,Origin:"https://hashdecode.test","Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)})});
   for(const response of await Promise.all([session.GET(req("/api/session")),session.POST(req("/api/session",{action:"login",email:"fictional@example.test",password:"not-a-real-password",code:"000000"})),session.POST(req("/api/session",{action:"logoutAll"})),admin.GET(req("/api/admin?view=concepts")),admin.POST(req("/api/admin",{action:"settings"})),upload.POST(req("/api/upload",{}))])){
    assert.equal(response.status,503);assert.equal(response.headers.get("cache-control"),"no-store");assert.match(response.headers.get("x-robots-tag"),/noindex/);assert.equal(response.headers.get("set-cookie"),null);
    const data=await response.json();assert.equal(data.ok,false);assert.equal(data.error.code,"OWNER_UNAVAILABLE");assert.equal(data.data,undefined);
   }
   await assert.rejects(requireOwner(req("/octo")),e=>e.code==="OWNER_UNAVAILABLE"&&e.status===503);
  }
  const legacy=oldAdmin(new Request("https://hashdecode.test/admin?secret=placeholder"));assert.equal(legacy.status,308);assert.equal(legacy.headers.get("location"),"https://hashdecode.test/octo");assert.equal(legacy.headers.get("cache-control"),"no-store");
 }finally{for(const k of keys)if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k];}
});
