import test from 'node:test';
import assert from 'node:assert/strict';
import { getPublicPrimaryFounder, prioritizePublicFounderOrder, resolvePublicFounderPortrait } from '../lib/public-team.ts';

test('places the verified Shahroz founder ID first without mutating CMS rows', () => {
  const team = Object.freeze([
    Object.freeze({ id: 'fawad-feroz', position: 1, image: '/team/custom-fawad.jpg' }),
    Object.freeze({ id: 'junaid-tariq', position: 2, image: '/team/custom-junaid.jpg' }),
    Object.freeze({ id: 'shahroz-dogar', position: 3, image: '/team/custom-shahroz.jpg' }),
    Object.freeze({ id: 'shahmeer-khan', position: 4, image: '/team/custom-shahmeer.jpg' }),
  ]);
  const order = prioritizePublicFounderOrder(team);
  assert.deepEqual(order.map(person => person.id), ['shahroz-dogar', 'fawad-feroz', 'junaid-tariq', 'shahmeer-khan']);
  assert.deepEqual(team.map(person => person.id), ['fawad-feroz', 'junaid-tariq', 'shahroz-dogar', 'shahmeer-khan']);
  assert.strictEqual(order[0], team[2]);
  assert.strictEqual(order[1], team[0]);
  assert.strictEqual(order[2], team[1]);
  assert.strictEqual(order[3], team[3]);
});

test('preserves exact order with primary already first and copies the array', () => {
  const team = Object.freeze([{ id: 'shahroz-dogar' }, { id: 'unknown' }]);
  const result = prioritizePublicFounderOrder(team);
  assert.deepEqual(result, team);
  assert.notStrictEqual(result, team);
});

test('keeps other names and missing/empty founder lists stable; never guesses by name', () => {
  const team = [{ id: 'unknown', name: 'Shahroz Mubarak' }, { id: 'other' }];
  assert.deepEqual(prioritizePublicFounderOrder(team), team);
  assert.deepEqual(prioritizePublicFounderOrder([]), []);
});

test('recognizes the observed legacy public CMS row using exact name and approved photo reference', () => {
  for (const image of ['/team/shahroz.jpeg', '/team/homepage-portraits-v3/shahroz.jpg']) {
    const team = Object.freeze([
      { id: 'legacy-f', name: 'Fawad Feroz', image: '/team/fawad.jpeg' },
      { id: 'legacy-j', name: 'Junaid jawaid', image: '/team/junaid.jpeg' },
      { id: 'legacy-sh', name: 'Shahmeer Hasan', image: '/team/shahmeer.jpeg' },
      { id: 'synthetic-legacy-primary', name: 'Shahroz Mubarak', image, role: 'Development Director' },
    ]);
    const order = prioritizePublicFounderOrder(team);
    assert.deepEqual(order, [team[3], team[0], team[1], team[2]]);
    assert.strictEqual(order[0], team[3]);
    assert.equal(order[0].image, image);
  }
});
test('does not reorder name-only, image-only, unrelated paths or ambiguous legacy matches', () => {
  const base = [{ id: 'other', name: 'Other', image: '/team/fawad.jpeg' }];
  for (const candidate of [
    { id: 'same-name', name: 'Shahroz Mubarak', image: '/team/unknown.jpg' },
    { id: 'same-image', name: 'Another person', image: '/team/shahroz.jpeg' },
    { id: 'same-basename', name: 'Shahroz Mubarak', image: '/other/shahroz.jpg' },
  ]) {
    const team = [...base, candidate];
    assert.deepEqual(prioritizePublicFounderOrder(team), team);
  }
  const ambiguous = [...base, { id: 'a', name: 'Shahroz Mubarak', image: '/team/shahroz.jpeg' }, { id: 'b', name: 'Shahroz Mubarak', image: '/team/homepage-portraits-v3/shahroz.jpg' }];
  assert.deepEqual(prioritizePublicFounderOrder(ambiguous), ambiguous);
});
test('verified canonical ID takes precedence even when an old duplicate has matching public name and photo', () => {
  const team = [
    { id: 'legacy', name: 'Shahroz Mubarak', image: '/team/shahroz.jpeg' },
    { id: 'other', name: 'Other', image: '/team/fawad.jpeg' },
    { id: 'shahroz-dogar', name: 'Shahroz Mubarak', image: '/team/newly-approved.jpg' },
  ];
  assert.deepEqual(prioritizePublicFounderOrder(team), [team[2], team[0], team[1]]);
});

test('badge identity selects only the exact single eligible primary record', () => {
  const others = [{ id: 'other', name: 'Other', image: '/team/fawad.jpeg' }];
  const legacy = { id: 'synthetic-legacy-primary', name: 'Shahroz Mubarak', image: '/team/homepage-portraits-v3/shahroz.jpg' };
  assert.strictEqual(getPublicPrimaryFounder([...others, legacy]), legacy);
  assert.strictEqual(getPublicPrimaryFounder(others), null);
  assert.strictEqual(getPublicPrimaryFounder([legacy, {...legacy,id:'duplicate'}]), null);
  const canonical = { id: 'shahroz-dogar', name: 'Shahroz Mubarak', image: '/team/custom.jpg' };
  assert.strictEqual(getPublicPrimaryFounder([legacy, canonical]), canonical);
});


test('upgrades the exact four legacy portrait paths seen in production', () => {
  for (const name of ['shahroz', 'fawad', 'junaid', 'shahmeer']) {
    assert.equal(resolvePublicFounderPortrait(`/team/${name}.jpeg`), `/team/homepage-portraits-v3/${name}.jpg`);
  }
});

test('keeps already updated, custom CMS, external and unrelated image paths unchanged', () => {
  for (const photo of ['/team/homepage-portraits-v3/shahroz.jpg', '/team/custom.jpg', '/elsewhere/shahroz.jpeg', 'https://example.com/team/shahroz.jpeg', 'constructor', '__proto__']) {
    assert.equal(resolvePublicFounderPortrait(photo), photo);
  }
});
