import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  conceptControlUpdateSchema, conceptSettingId, defaultConceptControls, hiddenConceptControls,
  resolveConceptControls, controlledStudioProjects, conceptIsVisible, conceptDemoLinked, nextVisibleProject,
} from '../lib/concept-controls.ts';
import { readConceptControls, writeConceptControl, getPublicConceptControls } from '../lib/concept-controls-data.ts';
import { studioProjects } from '../lib/studio-projects.ts';
const setting = { slug:'octo-hive', visible:true, demoLinked:true, summary:'  Public workflow sample.  ' };
const originalSlugs = studioProjects.map(p=>p.slug);
test('strict fixed-slug schema disallows arbitrary links, identifiers, non-boolean flags and overlong summary', () => {
  assert.equal(conceptControlUpdateSchema.parse(setting).summary,'Public workflow sample.');
  for(const bad of [{...setting,slug:'anything'},{...setting,url:'https://example.test'},{...setting,visible:'true'},{...setting,summary:'x'.repeat(601)},{...setting,privateWorkspace:true}]) assert.equal(conceptControlUpdateSchema.safeParse(bad).success,false);
});
test('default controls preserve known gallery order, titles and links',()=>{
  const controls=resolveConceptControls([]);
  assert.deepEqual(controlledStudioProjects(controls),studioProjects);
  assert.equal(conceptDemoLinked(controls,'octo-hive'),true);
});
test('stored visibility hides only the fixed concept and hides its demo links',()=>{
  const controls=resolveConceptControls([{id:conceptSettingId('octo-hive'),control:{visible:false,demoLinked:true,summary:''}}]);
  assert.deepEqual(controlledStudioProjects(controls).map(p=>p.slug),originalSlugs.filter(s=>s!=='octo-hive'));
  assert.equal(conceptIsVisible(controls,'octo-hive'),false);
  assert.equal(conceptDemoLinked(controls,'octo-hive'),false);
  assert.equal(conceptIsVisible(controls,'hashgym'),true);
  assert.equal(nextVisibleProject(controls,'foolish-arc',originalSlugs)?.slug,'hashgym');
});
test('demo link toggle retains a published case; summary is presentation only',()=>{
  const controls=resolveConceptControls([{id:conceptSettingId('octo-hive'),control:{visible:true,demoLinked:false,summary:'Controlled public summary'}}]);
  const changed=controlledStudioProjects(controls);
  assert.deepEqual(changed.map(p=>p.slug),originalSlugs);
  assert.equal(conceptDemoLinked(controls,'octo-hive'),false);
  assert.equal(changed.find(p=>p.slug==='octo-hive').desc,'Controlled public summary');
  assert.equal(changed.find(p=>p.slug==='octo-hive').ctaHref,studioProjects.find(p=>p.slug==='octo-hive').ctaHref);
  assert.equal(changed.find(p=>p.slug==='octo-hive').title,studioProjects.find(p=>p.slug==='octo-hive').title);
});
test('malformed or duplicate persisted settings fail closed; unknown settings ignored',()=>{
  const valid={id:conceptSettingId('octo-hive'),control:{visible:true,demoLinked:true,summary:''}};
  assert.equal(conceptIsVisible(resolveConceptControls([valid,valid]),'octo-hive'),false);
  assert.equal(conceptIsVisible(resolveConceptControls([{id:conceptSettingId('octo-hive'),control:{visible:'true'}}]),'octo-hive'),false);
  assert.deepEqual(resolveConceptControls([{id:'site',control:null}]), defaultConceptControls());
  assert.deepEqual(controlledStudioProjects(hiddenConceptControls()).map(p=>p.slug),originalSlugs.filter(s=>s!=='octo-hive'&&s!=='cadillac-showroom'));
});
test('repository reads and writes only the fixed settings IDs using exact safe data', async()=>{
  const hits=[];
  const db={collection(name){assert.equal(name,'settings');return {find(filter,opts){hits.push(['find',filter,opts]);return {async toArray(){return []}}},async updateOne(filter,update,options){hits.push(['update',filter,update,options]);return {matchedCount:1}}}}};
  assert.deepEqual(await readConceptControls(db),defaultConceptControls());
  const {slug,...control}=conceptControlUpdateSchema.parse(setting);
  await writeConceptControl(db,slug,control);
  assert.deepEqual(hits[0][1],{id:{$in:[conceptSettingId('cadillac-showroom'),conceptSettingId('octo-hive')]}});
  assert.deepEqual(hits[1][1],{id:conceptSettingId('octo-hive')});
  assert.deepEqual(hits[1][2].$set.control,control);
  assert.deepEqual(hits[1][3],{upsert:true});
  assert.equal(hits[1][2].$setOnInsert.id,conceptSettingId('octo-hive'));
});
test('ordinary admin route remains on existing owner+CSRF and strict schema before write',()=>{
  const text=readFileSync(new URL('../app/api/admin/route.ts',import.meta.url),'utf8');
  const post=text.slice(text.indexOf('export async function POST'));
  assert.ok(post.indexOf('requireOwner(req, true)')<post.indexOf("action === 'conceptControls'"));
  assert.ok(post.indexOf('conceptControlUpdateSchema.safeParse')<post.indexOf('await writeConceptControl'));
  assert.ok(post.includes("await audit(req, 'concept_controls_updated'"));
});

test('public lookup without configured database preserves development sample only; production fails closed',async()=>{
  const old={NODE_ENV:process.env.NODE_ENV,APP_ENV:process.env.APP_ENV,VERCEL_ENV:process.env.VERCEL_ENV};
  // This test is run with a scrubbed environment. Never connect to an actual configured database.
  if(['MONGODB_URI','MONGO_URI','MONGODB_URL','DATABASE_URL'].some(key=>Boolean(process.env[key]))) return;
  try {
    process.env.NODE_ENV='test'; delete process.env.APP_ENV; delete process.env.VERCEL_ENV;
    assert.deepEqual(await getPublicConceptControls(),defaultConceptControls());
    process.env.NODE_ENV='production';
    assert.deepEqual(await getPublicConceptControls(),hiddenConceptControls());
  } finally {for(const [key,value] of Object.entries(old)) {if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});
