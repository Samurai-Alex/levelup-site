// node --test tools/counter — події фільтруються, звіт рахує частки від переглядів
import test from 'node:test';
import assert from 'node:assert/strict';
import w, {report} from './worker.js';

// rows — цей тиждень, prev — попередній, today — сьогодні, rv — підсумок відгуків, act — установки програми, steps — перші кроки (тижневий звіт питає саме в такому порядку;
// звіт за весь час — rows, rv, act, steps, версії: передавати fakeDB(rows, rv, act, steps, ver); c.n через first() → 5)
const fakeDB = (rows, prev = [], today = [], rv = [], act = [], steps = []) => {
  const added = [], weeks = [rows, prev, today, rv, act, steps];
  const st = sql => ({bind: (...a) => ({sql, a, all: async () => ({results: weeks.shift() || []}), run: async () => {}}), run: async () => {}, first: async () => ({n: 5})});
  return {added, prepare: st, batch: async list => list.forEach(x => added.push(x.a[1]))};
};
const UA = {'user-agent': 'Mozilla/5.0 (Windows NT 10.0)'};

test('/e: лише відомі події + країна при перегляді', async () => {
  const DB = fakeDB([]);
  const req = new Request('https://dl.x/e?k=view_uk,lvl3,evil_key,ref_google,src_tg,view_uk', {headers: UA});
  req.cf = {country: 'UA'};
  const r = await w.fetch(req, {DB});
  assert.equal(r.status, 204);
  assert.deepEqual(DB.added, ['view_uk', 'lvl3', 'ref_google', 'src_tg', 'cc_UA']);
});

test('/e: боти не рахуються', async () => {
  const DB = fakeDB([]);
  await w.fetch(new Request('https://dl.x/e?k=view_ru', {headers: {'user-agent': 'Googlebot'}}), {DB});
  assert.deepEqual(DB.added, []);
});

test('/dl?from=hero&v=src_tg рахує кнопку й джерело, веде на установник', async () => {
  const DB = fakeDB([]);
  const r = await w.fetch(new Request('https://dl.x/dl?from=hero&v=src_tg', {headers: UA}), {DB});
  assert.equal(r.status, 302);
  assert.deepEqual(DB.added, ['dl_hero', 'dlv_src_tg']);
});

const R = (o) => Object.entries(o).map(([k, n]) => ({k, n}));
test('звіт за 7 днів: розділи, порівняння, висновки, без «всего» і порожніх рядків', async () => {
  const DB = fakeDB(R({view_ru: 60, view_uk: 40, mob: 30, win: 70, lvl1: 90, lvl2: 80, lvl3: 50, lvl4: 45, dl_hero: 8, dl_fin: 2, cc_UA: 70, src_tg: 20, dlv_src_tg: 6, direct: 50, dlv_direct: 2}), R({view_ru: 80, dl_hero: 5}));
  const t = await report({DB});
  assert.match(t, /^📊 LEVEL UP · отчёт за 7 дней\n\d\d\.\d\d — \d\d\.\d\d, сегодняшний день не входит/);
  assert.match(t, /🌐 САЙТ\n  Посещения: 100 \(\+25% к прошлой неделе\)\n    языки: ru 60 · uk 40/);
  assert.match(t, /Скачали: 10 \(\+100% к прошлой неделе\)\n    это 10% посетителей\n    какая кнопка: первый экран 8 · внизу 2/);
  assert.match(t, /устройства: телефон 30% · Windows 70%/);
  assert.match(t, /📖 ДО КАКОГО РАЗДЕЛА ДОЧИТАЛИ[^\n]*\n  LVL 1 Игра: 90%/);
  assert.match(t, /💡 Больше всего уходят между «LVL 2 Привычки» и «LVL 3 Деньги» — 30%/);
  assert.match(t, /💡 Лучше всего качают: метка tg — 30% \(6 из 20\)/);
  assert.match(t, /Источники: прямые заходы 50 \(скачали 2\) · метка tg 20 \(скачали 6\)/);
  assert.match(t, /Страны: UA 70/);
  assert.doesNotMatch(t, /\d · всего|всё время|LVL 5|Цены|en 0|шапка|тему|ДЕЙСТВИЯ|ПРОГРАММА|ОТЗЫВЫ|Сегодня/);   // нулі й порожні розділи не показуються
});

test('звіт за весь час: окремий заголовок, скачування з лічильника, програма й відгуки за весь час', async () => {
  const act = [{f: '2026-01-01', c: 5, w: 2, t: 1}, {f: '2026-02-01', c: 1, w: 0, t: 0}];
  const ver = [{v: '1.9.0', n: 1}, {v: '1.11.0', n: 4}, {v: '1.10.2', n: 2}, {v: '1.2.0', n: 1}, {v: '1.10.0', n: 3}, {v: '1.0.0', n: 2}];
  const t = await report({DB: fakeDB(R({view_ru: 900, view_uk: 300, dl_hero: 3, cc_UA: 800, cc_PL: 50}), [{n: 1, w: 2, o: 7}], act, [], ver)}, 0, false);
  assert.match(t, /Версии: 1\.11\.0 — 4 · 1\.10\.2 — 2 · 1\.10\.0 — 3 · 1\.9\.0 — 1 · старее — 3\n/);
  assert.match(t, /^📊 LEVEL UP · отчёт за всё время\n/);
  assert.match(t, /Посещения: 1 200\n/);
  assert.match(t, /Скачали: 5\n    с кнопок сайта 3 — это 0% посетителей, остальное — по прямой ссылке/);   // лічильник c (5) більший за кнопки (3)
  assert.match(t, /Страны: UA 800 · PL 50/);
  assert.match(t, /💻 ПРОГРАММА\n  Установок всего: 2\n  Пользовались за последние 7 дней: 1 · сегодня: 1\n  Открыли один день и бросили: 1 из 2/);
  assert.match(t, /⭐ ОТЗЫВЫ НА САЙТЕ\n  Опубликовано: 7\n  ⏳ Ждут проверки: 2/);
  assert.doesNotMatch(t, /неделе|Сегодня:/);
});

test('/pending: лише з ключем, віддає відгуки на перевірці', async () => {
  const rows = [{id: 3, at: '2026-11-28', lang: 'ru', name: 'Ира', stars: 5, text: 'Отличная программа'}];
  const DB = {prepare: sql => ({all: async () => ({results: /ok = 0/.test(sql) ? rows : []})})};
  assert.equal((await w.fetch(new Request('https://dl.x/pending?key=bad'), {DB, REPORT_KEY: 'k'})).status, 404);
  assert.deepEqual(await (await w.fetch(new Request('https://dl.x/pending?key=k'), {DB, REPORT_KEY: 'k'})).json(), rows);
});

test('звіт без відвідувань і скачувань — «не было»', async () => {
  assert.match(await report({DB: fakeDB([])}), /Посещений пока не было\./);
});
test('звіт: за тиждень порожньо, але сьогодні були відвідування й відгук — показує їх, а не «не было»', async () => {
  const t = await report({DB: fakeDB([], [], R({view_ru: 3, dl_hero: 1, review: 1}), [{n: 1, w: 1, o: 4}])});
  assert.match(t, /\nСегодня: посещения 3 · скачали 1 · отзывы 1\n/);
  assert.match(t, /⭐ ОТЗЫВЫ НА САЙТЕ\n  Пришло: 1\n  ⏳ Ждут проверки: 1/);
  assert.match(t, /За неделю посещений не было, только сегодня\./);
});
test('звіт: без відвідувань за тиждень, але зі скачуваннями', async () => {
  const t = await report({DB: fakeDB(R({dl_head: 2}))});
  assert.match(t, /Скачали: 2\n    какая кнопка: шапка 2/);
  assert.doesNotMatch(t, /не было|ДОЧИТАЛИ/);
});

const D = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);   // день n днів тому
test('звіт: розділ «Программа» — активні, нові, повернулися, кинули', async () => {
  const act = [{f: D(10), c: 5, w: 2, t: 1}, {f: D(9), c: 1, w: 0, t: 0}, {f: D(3), c: 2, w: 2, t: 0}, {f: D(5), c: 1, w: 1, t: 0}];
  const t = await report({DB: fakeDB([], [], [], [], act)});
  assert.match(t, /💻 ПРОГРАММА\n  Пользовались за 7 дней: 3 · сегодня: 1\n  Новые установки: 2\n  Вернулись через неделю: 1 из 2/);
  assert.doesNotMatch(t, /бросили|Установок всего/);   // це — у звіті за весь час
});
test('/a: пише день лише з правильним номером і версією', async () => {
  const runs = [], DB = {prepare: sql => ({bind: (...a) => ({run: async () => runs.push(a)})})};
  for (const q of ['id=abc123def456ghi789jkl012&v=1.9.0', 'id=short&v=1.9.0', 'id=abc123def456ghi789jkl012&v=x', "id=abc123def456ghi789jkl012'--&v=1.9.0"])
    assert.equal((await w.fetch(new Request('https://dl.x/a?' + q), {DB})).status, 204);
  assert.equal(runs.length, 1);
  assert.deepEqual(runs[0].slice(1), ['abc123def456ghi789jkl012', '1.9.0']);
});

// відгуки: у базу — неопублікованим, адміну — повідомлення з посиланнями; пастка й порожні поля відсікаються
const rvDB = () => { const runs = []; return {runs, prepare: sql => ({bind: (...a) => ({first: async () => (runs.push([sql, a]), {id: 7}), run: async () => runs.push([sql, a])})})}; };
const post = body => new Request('https://dl.x/review', {method: 'POST', headers: UA, body: new URLSearchParams(body)});
test('POST /review: зберігає й надсилає адміну на перевірку', async () => {
  const DB = rvDB(), sent = [], f0 = globalThis.fetch;
  globalThis.fetch = async (u, o) => (sent.push(JSON.parse(o.body).text), new Response('{}'));
  try {
    const r = await w.fetch(post({name: ' Оля<b> ', stars: '4', text: 'Нормально работает, нравятся уровни', lang: 'uk'}), {DB, BOT_TOKEN: 't', ADMIN_CHAT: '1', REPORT_KEY: 'k'});
    assert.equal(r.status, 200);
    assert.deepEqual(DB.runs[0][1].slice(1), ['uk', 'Оляb', 4, 'Нормально работает, нравятся уровни']);
    assert.match(sent[0], /Новый отзыв #7 \(uk\) · ★★★★☆\nОляb:/);
    assert.match(sent[0], /Опубликовать: https:\/\/dl\.x\/rv\?id=7&ok=1&key=k/);
  } finally { globalThis.fetch = f0; }
});
test('POST /review: пастка, короткий текст і чужі зірки не проходять', async () => {
  const DB = rvDB();
  assert.equal((await w.fetch(post({name: 'Bot', stars: '5', text: 'buy cheap pills now', web: 'x'}), {DB})).status, 200);
  assert.equal((await w.fetch(post({name: 'Ян', stars: '5', text: 'ok'}), {DB})).status, 400);
  assert.equal((await w.fetch(post({name: 'Ян', stars: '9', text: 'Хорошая программа'}), {DB})).status, 400);
  assert.equal(DB.runs.length, 0);
});
test('/rv: без ключа не публикуется', async () => {
  const DB = rvDB();
  assert.equal((await w.fetch(new Request('https://dl.x/rv?id=7&ok=1&key=bad', {headers: UA}), {DB, REPORT_KEY: 'k'})).status, 404);
  assert.match(await (await w.fetch(new Request('https://dl.x/rv?id=7&ok=1&key=k', {headers: UA}), {DB, REPORT_KEY: 'k'})).text(), /опубликован/);
  assert.match(DB.runs[0][0], /UPDATE rv SET ok = 1/);
});

test('/a?s=: перші кроки пишуться лише відомі й лише з правильним номером і версією', async () => {
  const DB = fakeDB([]);
  await w.fetch(new Request('https://dl.x/a?id=abcdefghijklmnop12&v=1.12.0&s=onb,habit,evil,habit'), {DB});
  assert.deepEqual(DB.added, ['onb', 'habit']);
  await w.fetch(new Request('https://dl.x/a?id=bad&v=1.12.0&s=onb'), {DB});
  assert.deepEqual(DB.added, ['onb', 'habit']);
});
test('звіт: «Первые шаги» — лише установки з дня, коли почали слати кроки; де найбільше втрачаємо', async () => {
  const st = [{id: 'a', e: 'onb', day: D(20)}, {id: 'a', e: 'habit', day: D(20)}, {id: 'a', e: 'done', day: D(20)},
    {id: 'b', e: 'onb', day: D(15)}, {id: 'c', e: 'onb', day: D(12)}, {id: 'c', e: 'habit', day: D(12)}, {id: 'd', e: 'onb', day: D(11)}];
  const act = [{id: 'old', f: D(40), c: 9, w: 0, t: 0}, {id: 'a', f: D(20), c: 6, w: 1, t: 0}, {id: 'b', f: D(15), c: 1, w: 0, t: 0},
    {id: 'c', f: D(12), c: 2, w: 0, t: 0}, {id: 'd', f: D(11), c: 1, w: 0, t: 0}, {id: 'e', f: D(10), c: 1, w: 0, t: 0}];
  const t = await report({DB: fakeDB([], [], act, st, [])}, 0, false);
  assert.match(t, /🚀 ПЕРВЫЕ ШАГИ В ПРОГРАММЕ \(установки с \d\d\.\d\d\)\n  Установили: 5\n  Прошли знакомство: 4 \(80%\)\n  Выбрали или создали привычку: 2 \(40%\)\n  Отметили выполнение: 1 \(20%\)\n  Вернулись на другой день: 2 \(40%\)\n  💡 Больше всего теряем между «Прошли знакомство» и «Выбрали или создали привычку» — 2 из 5/);
  const wk = await report({DB: fakeDB([], [], [], [], act, st)});
  assert.doesNotMatch(wk, /ПЕРВЫЕ ШАГИ/);   // за останні 7 днів ніхто не встановлював
});
test('без таблиці st: звіт і /a працюють, розділу «Первые шаги» немає', async () => {
  const DB = fakeDB(R({view_ru: 10}), [], [], [], [{id: 'a', f: D(3), c: 1, w: 1, t: 0}]), p = DB.prepare;
  DB.prepare = sql => /FROM st|INTO st/.test(sql) ? {bind: () => ({all: async () => { throw new Error('no such table: st'); }})} : p(sql);
  DB.batch = async () => { throw new Error('no such table: st'); };
  const t = await report({DB});
  assert.match(t, /Посещения: 10/);
  assert.doesNotMatch(t, /ПЕРВЫЕ ШАГИ/);
  assert.equal((await w.fetch(new Request('https://dl.x/a?id=abcdefghijklmnop12&v=1.12.0&s=onb'), {DB})).status, 204);
});
test('звіт: «Вернулись» не потрапляє в підказку «де втрачаємо»', async () => {
  const st = ['a', 'b', 'c', 'd', 'e'].flatMap(id => STEPS.map(e => ({id, e, day: D(20)})));
  const act = ['a', 'b', 'c', 'd', 'e'].map(id => ({id, f: D(20), c: 1, w: 0, t: 0}));
  const t = await report({DB: fakeDB([], [], act, st, [])}, 0, false);
  assert.match(t, /Вернулись на другой день: 0 \(0%\)/);
  assert.doesNotMatch(t, /Больше всего теряем/);
});
const STEPS = ['onb', 'habit', 'done'];
