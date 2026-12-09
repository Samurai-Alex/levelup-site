import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import w, {report, day, visitor, EV, BUTTONS, STAGES} from './worker.js';
import {d1, fresh, call} from './testdb.mjs';

const UA = 'Mozilla/5.0 (Windows NT 10.0)';
const req = (path, {ip = '1.1.1.1', ua = UA, ...o} = {}) => new Request('https://dl.x' + path, {...o, headers: {'user-agent': ua, 'cf-connecting-ip': ip}});
const setup = () => { const db = fresh(); return {db, env: {DB: d1(db), REPORT_KEY: 'k'}}; };
const D = n => day(new Date(Date.now() - n * 864e5));
const ev = (db, d, o) => Object.entries(o).forEach(([k, n]) => db.prepare('INSERT INTO ev (day, k, n) VALUES (?, ?, ?)').run(d, k, n));
const act = (db, id, ...days) => days.forEach(d => db.prepare("INSERT INTO act (day, id, v) VALUES (?, ?, '1.12.0')").run(d, id));
const steps = (db, id, d, ...es) => es.forEach(e => db.prepare('INSERT INTO st (id, e, day) VALUES (?, ?, ?)').run(id, e, d));
const rv = (db, at, ok, tok = null) => db.prepare("INSERT INTO rv (at, lang, name, stars, text, ok, tok) VALUES (?, 'ru', 'Ира', 5, 'Отличная программа', ?, ?)").run(at, ok, tok);
const evKeys = db => db.prepare('SELECT k FROM ev ORDER BY rowid').all().map(r => r.k);

test('день рахується за Києвом', () => {
  assert.equal(day(new Date('2026-12-08T22:30:00Z')), '2026-12-09');
  assert.equal(day(new Date('2026-07-08T21:30:00Z')), '2026-07-09');
});

test('/e: лише відомі події + країна при перегляді', async () => {
  const {db, env} = setup(), r = req('/e?k=view_uk,lvl3,evil_key,ref_google,src_tg,view_uk');
  r.cf = {country: 'UA'};
  assert.equal((await call(r, env)).status, 204);
  assert.deepEqual(evKeys(db), ['view_uk', 'lvl3', 'ref_google', 'src_tg', 'cc_UA']);
});

test('/e: боти не рахуються', async () => {
  const {db, env} = setup();
  await call(req('/e?k=view_ru', {ua: 'Googlebot'}), env);
  assert.deepEqual(evKeys(db), []);
});

test('/e: той самий відвідувач за день рахується один раз, інший — окремо', async () => {
  const {db, env} = setup();
  for (const ip of ['1.1.1.1', '1.1.1.1', '2.2.2.2']) await call(req('/e?k=view_ru', {ip}), env);
  assert.equal(db.prepare("SELECT n FROM ev WHERE k = 'view_ru'").get().n, 2);
  assert.ok(db.prepare('SELECT h FROM seen').all().every(r => !r.h.includes('1.1.1.1')));
});

test('IPv6: один відвідувач — уся мережа /64', () => {
  assert.equal(visitor('1.2.3.4'), '1.2.3.4');
  assert.equal(visitor('2001:db8:0:5::1'), '2001:db8:0:5');
  assert.equal(visitor('2001:DB8:0000:0005:aaaa::'), visitor('2001:db8:0:5:ffff:1:2:3'));
  assert.equal(visitor('::1'), '0:0:0:0');
});

test('без ключа нічого не рахується', async () => {
  const {db, env} = setup();
  await call(req('/e?k=view_ru'), {...env, REPORT_KEY: undefined});
  assert.deepEqual(evKeys(db), []);
});

test('/dl: помилка бази не ламає завантаження', async () => {
  const env = {REPORT_KEY: 'k', DB: {prepare() { throw new Error('D1 down'); }}};
  assert.equal((await call(req('/dl?from=hero'), env)).status, 302);
});

test('/dl?from=hero&v=src_tg рахує кнопку й джерело, повтор того ж відвідувача — ні', async () => {
  const {db, env} = setup();
  const r = await call(req('/dl?from=hero&v=src_tg'), env);
  assert.equal(r.status, 302);
  await call(req('/dl?from=hero&v=src_tg'), env);
  assert.deepEqual(evKeys(db), ['dl_hero', 'dlv_src_tg']);
  assert.equal(db.prepare('SELECT n FROM ev WHERE k = ?').get('dl_hero').n, 1);
  assert.deepEqual(await (await call(req('/count'), env)).json(), {n: 1});
});

test('scheduled: стирає хеші минулих днів', async () => {
  const {db, env} = setup();
  db.prepare("INSERT INTO seen VALUES ('2000-01-01', 'x', 'dl', 1)").run();
  await call(req('/dl?from=hero&v=direct'), env);
  await w.scheduled({}, env);
  assert.deepEqual(db.prepare('SELECT day FROM seen').all().map(r => r.day), [D(0), D(0), D(0)]);
});

test('звіт за 7 днів: розділи, порівняння, висновки, без «всего» і порожніх рядків', async () => {
  const {db, env} = setup();
  ev(db, D(1), {view_ru: 60, view_uk: 40, mob: 30, win: 70, lvl1: 90, lvl2: 80, lvl3: 50, lvl4: 45, dl_hero: 8, dl_fin: 2, cc_UA: 70, src_tg: 20, dlv_src_tg: 6, direct: 50, dlv_direct: 2});
  ev(db, D(8), {view_ru: 80, dl_hero: 5});
  const t = await report(env, 7, false);
  assert.match(t, /^📊 LEVEL UP · отчёт за 7 дней\n\d\d\.\d\d — \d\d\.\d\d, сегодняшний день не входит/);
  assert.match(t, /🌐 САЙТ\n  Посещения: 100 \(\+25% к прошлой неделе\)\n    языки: ru 60 · uk 40/);
  assert.match(t, /Скачали: 10 \(\+100% к прошлой неделе\)\n    это 10% посетителей\n    какая кнопка: первый экран 8 · внизу 2/);
  assert.match(t, /устройства: телефон 30% · Windows 70%/);
  assert.match(t, /📖 ДО КАКОГО РАЗДЕЛА ДОЧИТАЛИ[^\n]*\n  LVL 1 Игра: 90%/);
  assert.match(t, /💡 Больше всего уходят между «LVL 2 Привычки» и «LVL 3 Деньги» — 30%/);
  assert.match(t, /💡 Лучше всего качают: метка tg — 30% \(6 из 20\)/);
  assert.match(t, /Источники: прямые заходы 50 \(скачали 2\) · метка tg 20 \(скачали 6\)/);
  assert.match(t, /Страны: UA 70/);
  assert.doesNotMatch(t, /\d · всего|всё время|LVL 5|Цены|en 0|шапка|тему|ДЕЙСТВИЯ|ПРОГРАММА|ОТЗЫВЫ|Сегодня/);
});

test('звіт за весь час: окремий заголовок, скачування з лічильника, програма й відгуки, посилання на відгуки в черзі', async () => {
  const {db, env} = setup();
  ev(db, '2026-01-05', {view_ru: 900, view_uk: 300, dl_hero: 3, cc_UA: 800, cc_PL: 50});
  db.exec('UPDATE c SET n = 5');
  act(db, 'a', '2026-01-01', '2026-01-02', '2026-01-03', D(2), D(0));
  act(db, 'b', '2026-02-01');
  for (let i = 0; i < 7; i++) rv(db, '2026-01-10', 1);
  rv(db, '2026-01-11', 0); rv(db, '2026-01-12', 0, 'f'.repeat(32));
  const t = await report(env, 0, false);
  assert.match(t, /^📊 LEVEL UP · отчёт за всё время\n/);
  assert.match(t, /Посещения: 1 200\n/);
  assert.match(t, /Скачали: 5\n    с кнопок сайта 3 — это 0% посетителей, остальное — по прямой ссылке/);
  assert.match(t, /Страны: UA 800 · PL 50/);
  assert.match(t, /💻 ПРОГРАММА\n  Установок всего: 2\n  Пользовались за последние 7 дней: 1 · сегодня: 1\n  Открыли один день и бросили: 1 из 2/);
  assert.match(t, /⭐ ОТЗЫВЫ НА САЙТЕ\n  Опубликовано: 7\n  ⏳ Ждут проверки: 2$/m);
  assert.doesNotMatch(t, /\/rv\?/);
  assert.doesNotMatch(t, /неделе|Сегодня:/);
});

test('звіт за весь час: версії за останнім днем кожної установки, старші згорнуті', async () => {
  const {db, env} = setup();
  let i = 0;
  for (const [v, n] of [['1.9.0', 1], ['1.11.0', 4], ['1.10.2', 2], ['1.2.0', 1], ['1.10.0', 3], ['1.0.0', 2]])
    for (let j = 0; j < n; j++) db.prepare("INSERT INTO act (day, id, v) VALUES ('2026-11-01', ?, ?)").run('id' + i++, v);
  db.prepare("INSERT INTO act (day, id, v) VALUES ('2026-10-01', 'id0', '1.0.0')").run();
  assert.match(await report(env, 0, false), /Версии: 1\.11\.0 — 4 · 1\.10\.2 — 2 · 1\.10\.0 — 3 · 1\.9\.0 — 1 · старее — 3$/);
});

test('/pending: лише з ключем (у заголовку або в адресі), віддає відгуки на перевірці', async () => {
  const {db, env} = setup();
  rv(db, '2026-11-28', 0); rv(db, '2026-11-29', 1);
  assert.equal((await call(req('/pending?key=bad'), env)).status, 404);
  assert.equal((await call(req('/pending'), {...env, REPORT_KEY: undefined})).status, 404);
  const list = await (await call(req('/pending?key=k'), env)).json();
  assert.deepEqual(list.map(r => r.id), [1]);
  const h = new Request('https://dl.x/pending', {headers: {'x-key': 'k'}});
  assert.equal((await (await call(h, env)).json()).length, 1);
});

test('звіт без відвідувань і скачувань — «не было»', async () => {
  assert.match(await report(setup().env, 7, false), /Посещений пока не было\./);
});
test('звіт: за тиждень порожньо, але сьогодні були відвідування й відгук — показує їх, а не «не было»', async () => {
  const {db, env} = setup();
  ev(db, D(0), {view_ru: 3, dl_hero: 1, review: 1});
  rv(db, D(2), 0); for (let i = 0; i < 4; i++) rv(db, D(30), 1);
  const t = await report(env, 7, false);
  assert.match(t, /\nСегодня: посещения 3 · скачали 1 · отзывы 1\n/);
  assert.match(t, /⭐ ОТЗЫВЫ НА САЙТЕ\n  Пришло: 1\n  ⏳ Ждут проверки: 1$/m);
  assert.match(t, /За неделю посещений не было, только сегодня\./);
});
test('звіт: без відвідувань за тиждень, але зі скачуваннями', async () => {
  const {db, env} = setup();
  ev(db, D(3), {dl_head: 2});
  const t = await report(env, 7, false);
  assert.match(t, /Скачали: 2\n    какая кнопка: шапка 2/);
  assert.doesNotMatch(t, /не было|ДОЧИТАЛИ/);
});

test('звіт: розділ «Программа» — активні, нові, повернулися, кинули', async () => {
  const {db, env} = setup();
  act(db, 'a', D(10), D(9), D(8), D(2), D(0)); act(db, 'b', D(9)); act(db, 'c', D(3), D(2)); act(db, 'd', D(5));
  const t = await report(env, 7, false);
  assert.match(t, /💻 ПРОГРАММА\n  Пользовались за 7 дней: 3 · сегодня: 1\n  Новые установки: 2\n  Вернулись через неделю: 1 из 2/);
  assert.doesNotMatch(t, /бросили|Установок всего/);
});
test('/a: пише день лише з правильним номером і версією', async () => {
  const {db, env} = setup();
  for (const q of ['id=abc123def456ghi789jkl012&v=1.9.0', 'id=short&v=1.9.0', 'id=abc123def456ghi789jkl012&v=x', "id=abc123def456ghi789jkl012'--&v=1.9.0"])
    assert.equal((await call(req('/a?' + q), env)).status, 204);
  assert.deepEqual(db.prepare('SELECT id, v FROM act').all().map(r => ({...r})), [{id: 'abc123def456ghi789jkl012', v: '1.9.0'}]);
});
test('/a?s=: перші кроки пишуться лише відомі й лише з правильним номером', async () => {
  const {db, env} = setup();
  await call(req('/a?id=abcdefghijklmnop12&v=1.12.0&s=onb,habit,evil,habit'), env);
  await call(req('/a?id=bad&v=1.12.0&s=done'), env);
  assert.deepEqual(db.prepare('SELECT e FROM st ORDER BY rowid').all().map(r => r.e), ['onb', 'habit']);
});

const tg = async (fn, ok = true) => {
  const sent = [], f0 = globalThis.fetch;
  globalThis.fetch = async (u, o) => (sent.push(JSON.parse(o.body).text), new Response('{}', {status: ok ? 200 : 502}));
  try { await fn(); } finally { globalThis.fetch = f0; }
  return sent;
};
const post = (body, ip) => req('/review', {ip, method: 'POST', body: new URLSearchParams(body)});
const good = {name: 'Ян', stars: '5', text: 'Хорошая программа'};
test('POST /review: зберігає й надсилає адміну посилання без ключа', async () => {
  const {db, env} = setup(), tenv = {...env, BOT_TOKEN: 't', ADMIN_CHAT: '1'};
  const sent = await tg(async () => assert.equal((await call(post({name: ' Оля<b> ', stars: '4', text: 'Нормально работает, нравятся уровни', lang: 'uk'}), tenv)).status, 200));
  const r = db.prepare('SELECT * FROM rv').get();
  assert.deepEqual([r.lang, r.name, r.stars, r.text, r.ok], ['uk', 'Оляb', 4, 'Нормально работает, нравятся уровни', 0]);
  assert.match(sent[0], /Новый отзыв #1 \(uk\) · ★★★★☆\nОляb:/);
  assert.equal(sent[0].split('Проверить: ')[1], `https://dl.x/rv?id=1&t=${r.tok}`);
  assert.doesNotMatch(sent[0], /key=/);
});
test('POST /review: Telegram не відповів — відгук усе одно прийнято, без помилки для людини', async () => {
  const {db, env} = setup();
  await tg(async () => assert.equal((await call(post(good), {...env, BOT_TOKEN: 't', ADMIN_CHAT: '1'})).status, 200), false);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM rv').get().n, 1);
});
test('POST /review: пастка, короткий текст і чужі зірки не проходять', async () => {
  const {db, env} = setup();
  assert.equal((await call(post({name: 'Bot', stars: '5', text: 'buy cheap pills now', web: 'x'}), env)).status, 200);
  assert.equal((await call(post({name: 'Ян', stars: '5', text: 'ok'}), env)).status, 400);
  assert.equal((await call(post({name: 'Ян', stars: '9', text: 'Хорошая программа'}), env)).status, 400);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM rv').get().n, 0);
});
test('POST /review: не більше трьох на день з одного адреса й не більше 50 у черзі', async () => {
  const {db, env} = setup();
  for (let i = 0; i < 3; i++) assert.equal((await call(post(good, '5.5.5.5'), env)).status, 200);
  assert.equal((await call(post(good, '5.5.5.5'), env)).status, 429);
  assert.equal((await call(post(good, '6.6.6.6'), env)).status, 200);
  for (let i = 0; i < 46; i++) rv(db, D(0), 0);
  assert.equal((await call(post(good, '7.7.7.7'), env)).status, 429);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM rv').get().n, 50);
});

const form = (o, ip) => req('/rv', {ip, method: 'POST', body: new URLSearchParams(o)});
test('/rv: відкриття посилання нічого не змінює, кнопка — публікує один раз', async () => {
  const {db, env} = setup(), t = 'a'.repeat(32);
  rv(db, D(0), 0, t);
  const page = await (await call(req(`/rv?id=1&t=${t}`), env)).text();
  assert.match(page, /Отличная программа[\s\S]*<form method="post">[\s\S]*Опубликовать[\s\S]*Удалить/);
  assert.equal(db.prepare('SELECT ok FROM rv').get().ok, 0);
  assert.match(await (await call(form({id: 1, t: 'b'.repeat(32), ok: 1}), env)).text(), /устарела/);
  assert.match(await (await call(form({id: 1, t, ok: 2}), env)).text(), /Не выбрано/);
  assert.equal(db.prepare('SELECT ok FROM rv').get().ok, 0);
  assert.match(await (await call(form({id: 1, t, ok: 1}), env)).text(), /опубликован/);
  assert.deepEqual({...db.prepare('SELECT ok, tok FROM rv').get()}, {ok: 1, tok: null});
  assert.match(await (await call(form({id: 1, t, ok: 0}), env)).text(), /устарела/);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM rv').get().n, 1);
});
test('/rv: видалення кнопкою; старе посилання з ключем більше не діє', async () => {
  const {db, env} = setup(), t = 'c'.repeat(32);
  rv(db, D(0), 0, t);
  assert.match(await (await call(req('/rv?id=1&ok=0&key=k'), env)).text(), /устарела/);
  assert.match(await (await call(form({id: 1, t, ok: 0}), env)).text(), /удалён/);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM rv').get().n, 0);
});
test('/rv: бот модерує за id з ключем у заголовку й отримує простий текст; ключ у адресі не діє', async () => {
  const {db, env} = setup();
  rv(db, D(0), 0); rv(db, D(0), 0, 'd'.repeat(32));
  const bot = (o, key = 'k') => new Request('https://dl.x/rv', {method: 'POST', headers: {'x-key': key}, body: new URLSearchParams(o)});
  assert.match(await (await call(req('/rv?key=k', {method: 'POST', body: new URLSearchParams({id: 1, ok: 1})}), env)).text(), /устарела/);
  assert.match(await (await call(bot({id: 1, ok: 1}, 'bad'), env)).text(), /устарела/);
  assert.equal(db.prepare('SELECT ok FROM rv WHERE id = 1').get().ok, 0);
  const r = await call(bot({id: 1, ok: 1}), env);
  assert.match(r.headers.get('content-type'), /^text\/plain/);
  assert.equal(await r.text(), 'Отзыв #1 опубликован.');
  assert.equal(await (await call(bot({id: 1, ok: 0}), env)).text(), 'Отзыв #1 уже проверен или удалён.');
  assert.equal(db.prepare('SELECT ok FROM rv WHERE id = 1').get().ok, 1);
  assert.equal(await (await call(bot({id: 2, ok: 0}), env)).text(), 'Отзыв #2 удалён.');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM rv').get().n, 1);
});

test('звіт: «Первые шаги» — лише установки з дня, коли почали слати кроки; де найбільше втрачаємо', async () => {
  const {db, env} = setup();
  steps(db, 'a', D(20), 'onb', 'habit', 'done'); steps(db, 'b', D(15), 'onb'); steps(db, 'c', D(12), 'onb', 'habit'); steps(db, 'd', D(11), 'onb');
  act(db, 'old', ...[40, 39, 38, 37, 36, 35, 34, 33, 32].map(D)); act(db, 'a', ...[20, 19, 18, 17, 16, 15].map(D));
  act(db, 'b', D(15)); act(db, 'c', D(12), D(11)); act(db, 'd', D(11)); act(db, 'e', D(10));
  const t = await report(env, 0, false);
  assert.match(t, /🚀 ПЕРВЫЕ ШАГИ В ПРОГРАММЕ \(установки с \d\d\.\d\d\)\n  Установили: 5\n  Прошли знакомство: 4 \(80%\)\n  Выбрали или создали привычку: 2 \(40%\)\n  Отметили выполнение: 1 \(20%\)\n  Вернулись на другой день: 2 \(40%\)\n  💡 Больше всего теряем между «Прошли знакомство» и «Выбрали или создали привычку» — 2 из 5/);
  assert.doesNotMatch(await report(env, 7, false), /ПЕРВЫЕ ШАГИ/);
});
test('звіт: «Вернулись» не потрапляє в підказку «де втрачаємо»', async () => {
  const {db, env} = setup();
  for (const id of ['a', 'b', 'c', 'd', 'e']) { steps(db, id, D(20), 'onb', 'habit', 'done'); act(db, id, D(20)); }
  const t = await report(env, 0, false);
  assert.match(t, /Вернулись на другой день: 0 \(0%\)/);
  assert.doesNotMatch(t, /Больше всего теряем/);
});

test('сторінка шле лише події, які знає лічильник (кнопки й розділи)', () => {
  const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const dl = html.split('\n').find(l => l.includes('CNT.dl +'));
  const btns = [...dl.matchAll(/'(\w+)'/g)].map(m => m[1]).filter(k => k !== 'direct');
  assert.deepEqual([...btns].sort(), BUTTONS.map(([k]) => k).sort());
  const secs = [...html.matchAll(/\['[#.][\w-]+', '(\w+)'\]/g)].map(m => m[1]);
  assert.deepEqual(secs, STAGES.map(([k]) => k));
  for (const [, k] of html.matchAll(/ev\.add\('(\w+)'\)/g)) assert.match(k, EV);
});

test('/ver: версії й розміри з маніфестів оновлення, кеш на годину, збій GitHub — 502', async () => {
  const REL = 'https://github.com/x/releases/download/levelup/', files = {
    'https://api.github.com/repos/Samurai-Alex/habit-tracker-updates/releases/tags/levelup': {assets: [
      {name: 'latest.json', browser_download_url: REL + 'latest.json'}, {name: 'android.json', browser_download_url: REL + 'android.json'},
      {name: 'Level-Up-setup.exe', size: 6232438, updated_at: '2026-12-08T11:32:56Z'}, {name: 'Level-Up.apk', size: 10892701, updated_at: '2026-12-08T12:12:11Z'}]},
    [REL + 'latest.json']: {version: '1.12.5'}, [REL + 'android.json']: {version: '1.12.6'}};
  const store = new Map(), calls = [], f0 = globalThis.fetch, c0 = globalThis.caches;
  globalThis.caches = {default: {match: async k => store.get(k.url)?.clone(), put: async (k, r) => { store.set(k.url, r); }}};
  globalThis.fetch = async u => { calls.push(u); return files[u] ? Response.json(files[u]) : new Response('', {status: 404}); };
  try {
    const {env} = setup(), r = await call(req('/ver'), env);
    assert.equal(r.headers.get('cache-control'), 'public, max-age=3600');
    assert.deepEqual(await r.json(), {pc: {v: '1.12.5', size: 6232438, at: '2026-12-08T11:32:56Z'}, apk: {v: '1.12.6', size: 10892701, at: '2026-12-08T12:12:11Z'}});
    await call(req('/ver'), env);
    assert.equal(calls.length, 3);
    store.clear(); delete files[REL + 'android.json'];
    const bad = await call(req('/ver'), env);
    assert.equal(bad.status, 502);
    assert.equal(bad.headers.get('cache-control'), 'public, max-age=60');
    store.clear(); files[REL + 'android.json'] = {version: '1.12'};
    assert.equal((await call(req('/ver'), env)).status, 502);
  } finally { globalThis.fetch = f0; globalThis.caches = c0; }
});
