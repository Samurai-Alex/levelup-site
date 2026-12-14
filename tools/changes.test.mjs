import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mergeChanges} from './news.mjs';

const e = v => ({v, uk: [v], ru: [v], en: [v]});

test('app trimmed its history: the site keeps the older versions, newest first, three at most', () => {
  const prev = [e('1.12.2'), e('1.12.1'), e('1.12.0')];
  assert.deepEqual(mergeChanges(prev, [e('1.12.7')]).map(x => x.v), ['1.12.7', '1.12.2', '1.12.1']);
});

test('a re-worded version from the app replaces the site copy', () => {
  const fresh = {...e('1.12.7'), ru: ['new']};
  const out = mergeChanges([e('1.12.7'), e('1.12.2')], [fresh]);
  assert.deepEqual(out.map(x => x.v), ['1.12.7', '1.12.2']);
  assert.deepEqual(out[0].ru, ['new']);
});

test('versions sort numerically, not as text', () => {
  assert.deepEqual(mergeChanges([e('1.9.0')], [e('1.10.0')]).map(x => x.v), ['1.10.0', '1.9.0']);
});
