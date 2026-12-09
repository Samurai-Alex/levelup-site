import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import w from './worker.js';
import {SCHEMA} from './schema.mjs';
import {d1, fresh, migrate} from './testdb.mjs';

const get = (env, path, ip = '1.1.1.1') => w.fetch(new Request('https://dl.x' + path, {headers: {'user-agent': 'Mozilla/5.0 (Windows NT 10.0)', 'cf-connecting-ip': ip}}), env);

test('schema: нова база одразу рахує скачування (таблиця c з рядком id = 1)', async () => {
  const env = {DB: d1(fresh())};
  assert.equal((await get(env, '/dl?from=hero&v=direct', '1.1.1.1')).status, 302);
  assert.equal((await get(env, '/dl?from=hero&v=direct', '2.2.2.2')).status, 302);
  assert.deepEqual(await (await get(env, '/count')).json(), {n: 2});
});

test('schema: повторний запуск не скидає число, не дублює рядок і стовпці', async () => {
  const db = fresh();
  db.exec('UPDATE c SET n = 41 WHERE id = 1');
  migrate(db);
  assert.deepEqual(db.prepare('SELECT id, n FROM c').all().map(r => ({...r})), [{id: 1, n: 41}]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM pragma_table_info('rv') WHERE name = 'tok'").get().n, 1);
});

test('schema: ручна таблиця c без PRIMARY KEY (як у живій базі) — число не скидається, рядок не дублюється', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE c (id INTEGER, n INTEGER)');
  db.exec('INSERT INTO c VALUES (1, 41)');
  migrate(db);
  migrate(db);
  assert.deepEqual(db.prepare('SELECT id, n FROM c').all().map(r => ({...r})), [{id: 1, n: 41}]);
});

test('schema: старі таблиці без c і без tok — дописується лише нове, дані цілі', async () => {
  const db = new DatabaseSync(':memory:');
  SCHEMA.filter(s => !/^(CREATE TABLE IF NOT EXISTS|INSERT INTO) c /.test(s)).forEach(sql => db.exec(sql));
  db.exec("INSERT INTO ev (day, k, n) VALUES ('2026-12-01', 'view_uk', 5)");
  db.exec("INSERT INTO rv (at, lang, name, stars, text) VALUES ('2026-12-01', 'uk', 'Оля', 5, 'Старий відгук')");
  migrate(db);
  assert.equal(db.prepare('SELECT n FROM ev').get().n, 5);
  assert.equal(db.prepare('SELECT n FROM c WHERE id = 1').get().n, 0);
  assert.equal(db.prepare('SELECT tok FROM rv').get().tok, null);
});
