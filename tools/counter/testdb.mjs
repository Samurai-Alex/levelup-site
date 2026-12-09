import {DatabaseSync} from 'node:sqlite';
import w from './worker.js';
import {SCHEMA, COLUMNS, DUPLICATE} from './schema.mjs';

// D1-shaped wrapper over an in-memory SQLite, so tests run the worker's real SQL.
export const d1 = db => {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    run: async () => ({meta: {changes: db.prepare(sql).run(...args).changes}}),
    all: async () => ({results: db.prepare(sql).all(...args)}),
    first: async () => db.prepare(sql).get(...args) ?? null,
  });
  return {prepare: sql => stmt(sql), batch: async list => Promise.all(list.map(s => s.run()))};
};
export const migrate = db => {
  SCHEMA.forEach(sql => db.exec(sql));
  for (const sql of COLUMNS) try { db.exec(sql); } catch (e) { if (!DUPLICATE.test(e.message)) throw e; }
};
export const fresh = () => { const db = new DatabaseSync(':memory:'); migrate(db); return db; };
// waitUntil work is awaited, so a test sees what the worker does after the response
export const call = async (r, env) => { const later = [], res = await w.fetch(r, env, {waitUntil: p => later.push(p)}); await Promise.all(later); return res; };
