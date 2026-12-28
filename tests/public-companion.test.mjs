import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { showPublicCompanion } from '../lib/public-companion.ts';

test('Manta appears on home and every public page, including dynamic work, articles and lab', () => {
  for (const path of ['/','/about','/blog','/blog/a-post','/contact','/expertise','/lab/example','/portfolio','/portfolio/example','/privacy','/services','/studio','/work','/work/example','/services/']) {
    assert.equal(showPublicCompanion(path), true, path);
  }
});
test('Manta never mounts on private/admin routes, APIs, public static demos or unrelated routes', () => {
  for (const path of [null,undefined,'','/octo','/octo/admin','/shahroz','/shahroz/settings','/admin','/portal','/portal/owner','/api/admin','/showcases/cadillac/index.html','/demos/octo-hive-personal/index.html','/services/private','/portfolio/example/private','/unknown']) {
    assert.equal(showPublicCompanion(path), false, String(path));
  }
});
test('shared PageExperience is one Manta mount and home has one chat launcher', () => {
  const shared = readFileSync(new URL('../components/studio/PageExperience.tsx',import.meta.url),'utf8');
  const home = readFileSync(new URL('../components/studio/MotionLanding.tsx',import.meta.url),'utf8');
  assert.equal(shared.match(/<MantaSilkShowcase\b/g)?.length,1);
  assert.match(shared,/showPublicCompanion\(path\)/);
  assert.match(shared,/launcher=\{home\?/);
  assert.match(shared,/<StudioAssistant mode="visitor" open=\{mantaOpen\}/);
  assert.doesNotMatch(shared,/SceneSurface|model="eva"|TeleportBot/);
  assert.doesNotMatch(home,/MantaSilkShowcase|SceneSurface|TeleportBot/);
  assert.doesNotMatch(home,/ReaperHeroStage|hero-model-anchor|Autonomous Studio Agent Stage/);
});

test('landing keeps the portal and one magnetic opening, with archived mascot and intro', () => {
  const home = readFileSync(new URL('../components/studio/MotionLanding.tsx',import.meta.url),'utf8');
  const portal = readFileSync(new URL('../components/studio/PortalChapter.tsx',import.meta.url),'utf8');
  const intro = readFileSync(new URL('../components/studio/BrandIntroReveal.tsx',import.meta.url),'utf8');
  assert.match(home,/<PortalChapter\s*\/>/);
  assert.equal(home.match(/<MagneticBlocks\s*\/>/g)?.length,1);
  assert.doesNotMatch(home,/BrandIntroReveal|HeroParallaxManager|HeroAmbientField|HeroSoftwarePlates|>BUILD</);
  assert.match(home,/<h1\s+className=\{heroStyles\.headline\}>We build websites, apps and digital experiences that move businesses forward\.<\/h1>/);
  assert.match(portal,/advancePortalClock/);
  assert.match(portal,/styles\.portal/);
  assert.doesNotMatch(portal,/mountPortalReaper|lib\/reaper|models\/reaper/);
  assert.doesNotMatch(intro,/__hd_model_ready|__hd_model_status|hd:model-ready|hd:hero-arrival/);
  assert.match(intro,/setTimeout\(reveal, STORY_END\)/);
});

test('home header retains the real contact link and accessible native menu', () => {
  const nav = readFileSync(new URL('../components/studio/LandingNavigation.tsx',import.meta.url),'utf8');
  assert.match(nav,/isLanding && <p className=\{styles\.summary\}/);
  assert.match(nav,/href="\/contact"/);
  assert.match(nav,/aria-expanded=\{open\}/);
  assert.match(nav,/aria-controls="landing-navigation-menu"/);
  assert.match(nav,/dialog\.current\?\.showModal\(\)/);
  assert.match(nav,/trigger\.current\?\.focus/);
});
