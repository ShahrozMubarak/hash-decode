import test from 'node:test';
import assert from 'node:assert/strict';
import { distinctProfiles } from '../lib/team.ts';

test('only repeated IDs and matching profiles collapse, in display order', () => {
  const member = { id: 'first', name: 'Alex Park', role: 'Editor', image: '' };
  const rows = [
    member, { ...member, name: 'Earlier version' },
    { ...member, id: 'copy', name: '  ALEX   Park', role: 'editor' },
    { ...member, id: 'other', role: 'Designer' },
    { ...member, id: 'photo', image: '/team/other.jpg' },
  ];
  assert.deepEqual(distinctProfiles(rows).map(person => person.id), ['first', 'other', 'photo']);
  assert.deepEqual(distinctProfiles([]), []);
});
