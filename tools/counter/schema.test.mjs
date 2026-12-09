// node --test tools/counter — schema.mjs + worker.js на справжньому SQLite (node:sqlite), а не на заглушці:
// нова порожня база після SCHEMA має витримати всі запити лічильника (так знайшли, що таблицю c ніхто не створював).
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import w, {report} from './worker.js';
import {SCHEMA} from './schema.mjs';

// мінімальна копія API D1: prepare → bind → run / all / first, batch
const d1 = db => {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    run: async () => { db.prepare(sql).run(...args); return {success: true}; },
    all: async () => ({results: db.prepare(sql).all(...args)}),
    first: async () => db.prepare(sql).get(...args) ?? null,
  });
  return {prepare: sql => stmt(sql), batch: async list => Promise.all(list.map(s => s.run()))};
};
const fresh = () => { const db = new DatabaseSync(':memory:'); SCHEMA.forEach(sql => db.exec(sql)); return db; };
const UA = {'user-agent': 'Mozilla/5.0 (Windows NT 10.0)'};
const get = (env, path) => w.fetch(new Request('https://dl.x' + path, {headers: UA}), env);

test('schema: нова база одразу рахує скачування (таблиця c з рядком id = 1)', async () => {
  const db = fresh(), env = {DB: d1(db)};
  assert.equal((await get(env, '/dl?from=hero&v=direct')).status, 302);
  assert.equal((await get(env, '/dl?from=hero&v=direct')).status, 302);
  assert.deepEqual(await (await get(env, '/count')).json(), {n: 2});
});

test('schema: повторний запуск не скидає число й не дублює рядок', async () => {
  const db = fresh();
  db.exec('UPDATE c SET n = 41 WHERE id = 1');
  SCHEMA.forEach(sql => db.exec(sql));
  assert.deepEqual(db.prepare('SELECT id, n FROM c').all().map(r => ({...r})), [{id: 1, n: 41}]);
});

test('schema: ручна таблиця c без PRIMARY KEY (як у живій базі) — число не скидається, рядок не дублюється', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE c (id INTEGER, n INTEGER)');
  db.exec('INSERT INTO c VALUES (1, 41)');
  SCHEMA.forEach(sql => db.exec(sql));
  SCHEMA.forEach(sql => db.exec(sql));
  assert.deepEqual(db.prepare('SELECT id, n FROM c').all().map(r => ({...r})), [{id: 1, n: 41}]);
});

test('schema: старі таблиці без c — дописується лише c, інші дані цілі', async () => {
  const db = new DatabaseSync(':memory:');
  SCHEMA.filter(s => !/^(CREATE TABLE IF NOT EXISTS|INSERT INTO) c /.test(s)).forEach(sql => db.exec(sql));
  db.exec("INSERT INTO ev (day, k, n) VALUES ('2026-12-01', 'view_uk', 5)");
  SCHEMA.forEach(sql => db.exec(sql));
  assert.equal(db.prepare('SELECT n FROM ev').get().n, 5);
  assert.equal(db.prepare('SELECT n FROM c WHERE id = 1').get().n, 0);
});

test('schema: усі запити лічильника проходять на справжній базі', async () => {
  const db = fresh(), env = {DB: d1(db), REPORT_KEY: 'k'};
  const e = new Request('https://dl.x/e?k=view_uk,lvl3', {headers: UA}); e.cf = {country: 'UA'};
  assert.equal((await w.fetch(e, env)).status, 204);
  assert.equal((await get(env, '/a?id=abcdefghijklmnop1234&v=1.12.5&s=onb,habit')).status, 204);
  const body = new URLSearchParams({name: 'Тест', text: 'Дуже корисна програма', stars: '5', lang: 'uk'});
  const rv = await w.fetch(new Request('https://dl.x/review', {method: 'POST', headers: UA, body}), env);
  assert.equal(rv.status, 200);
  assert.equal((await (await get(env, '/pending?key=k')).json()).length, 1);
  assert.equal((await get(env, '/rv?id=1&ok=1&key=k')).status, 200);
  assert.equal((await (await get(env, '/reviews')).json()).length, 1);
  assert.match(await report(env, 7, false), /\S/);
  assert.match(await report(env, 0, false), /\S/);
  assert.ok(db.prepare('SELECT COUNT(*) AS n FROM st').get().n >= 2);
});
