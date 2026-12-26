import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SITE_ORIGIN='https://www.hashdecode.com';
const {meta, publicTitle, validOrigin}=await import('../lib/meta.ts');
test('titles are descriptive, not clipped or double branded',()=>{
 assert.equal(publicTitle('Engineering Notes | Hash Decode'),'Engineering Notes | Hash Decode');
 assert.equal(publicTitle('Formula One Concept'),'Formula One Concept | Hash Decode');
 const long='A useful editorial title describing a complete independent engineering project';
 assert.equal(publicTitle(long),long+' | Hash Decode');
});
test('canonical and social URLs are consistent and use safe local raster artwork',()=>{
 const m=meta('Formula One Concept','Independent showcase','/portfolio/cadillac-showroom','/projects/studio-concepts/cadillac-showroom.jpg');
 assert.equal(m.alternates.canonical,'https://www.hashdecode.com/portfolio/cadillac-showroom');
 assert.equal(m.openGraph.url,m.alternates.canonical);
 assert.equal(m.openGraph.images[0].url,'https://www.hashdecode.com/projects/studio-concepts/cadillac-showroom.jpg');
 assert.equal(m.twitter.images[0],m.openGraph.images[0].url);
 for(const image of ['/projects/art.svg','https://example.com/a.jpg','//example.com/a.jpg']){
  assert.equal(meta('Concept','Content','/portfolio/concept',image).openGraph.images[0].url,'https://www.hashdecode.com/studio-og.png');
 }
 assert.equal(validOrigin('https://www.hashdecode.com/'), 'https://www.hashdecode.com');
 assert.equal(validOrigin('http://www.hashdecode.com'), '');
});
test('unconfigured origin stays nonindexable without a guessed canonical',async()=>{
 delete process.env.SITE_ORIGIN;
 const {meta:local}=await import('../lib/meta.ts?unconfigured');
 const m=local('Local','Local preview','/');
 assert.deepEqual(m.robots,{index:false,follow:false});
 assert.equal(m.alternates.canonical,undefined);
});
