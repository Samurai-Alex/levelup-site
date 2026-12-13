import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gateSnapshot, gateDiff} from './vt-gate.mjs';

const st = {hash: 'h1', clean: false, flagged: {APEX: 'Malicious', Cylance: 'Unsafe'},
  complained: {APEX: '2026-12-10', Cylance: '2026-12-10'}};

test('same state is unchanged, engine order does not matter', () => {
  const prev = gateSnapshot(st);
  assert.equal(gateDiff(prev, {...st, flagged: {Cylance: 'Unsafe', APEX: 'Malicious'}}), '');
});

test('no previous snapshot is a change', () => {
  assert.match(gateDiff(undefined, st), /first run/);
});

test('new installer hash is a change', () => {
  assert.match(gateDiff(gateSnapshot(st), {...st, hash: 'h2'}), /new installer/);
});

test('engine added or removed is a change', () => {
  const prev = gateSnapshot(st);
  assert.match(gateDiff(prev, {...st, flagged: {APEX: 'Malicious'}}), /removed Cylance/);
  assert.match(gateDiff(prev, {...st, flagged: {...st.flagged, Bkav: 'W32'}, complained: {...st.complained, Bkav: 'x'}}), /added Bkav/);
});

test('turning clean is a change', () => {
  assert.match(gateDiff(gateSnapshot(st), {...st, flagged: {}, clean: true}), /clean/);
});

test('flagged engine without a complaint is a change even if the set is the same', () => {
  const s = {...st, complained: {APEX: '2026-12-10'}};
  assert.match(gateDiff(gateSnapshot(s), s), /no complaint: Cylance/);
});
