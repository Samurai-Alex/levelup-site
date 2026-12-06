// Знімки й відео програми для сайту — на демо-даних, без особистих записів.
//   node tools/capture.mjs            — усе: головна, фрагменти розділів LVL 2–4, відео тем (LVL 5), відео «Закритий день» (LVL 1)
//   node tools/capture.mjs shots|lvl|packs|game|themes|store — лише одну частину (packs — вікно «Готові набори» для сторінок наборів, store — екрани для Microsoft Store)
//   (themes — відео тем із живими фонами, LVL 5)
//   node tools/capture.mjs phone — екрани телефонної версії (Android) для мобільної головної: img/<мова>/m-*.webp
//   CAPTURE_APP=<тека app> — програма з іншої теки (напр. git archive android app у тимчасову теку), щоб не чіпати робочу копію
// Потрібні: Chrome і ffmpeg з Remotion (../level-up-promo). Програма віддається з ../HabitTrackerApp/app.
import {spawn, execFileSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const SITE = path.resolve(import.meta.dirname, '..'), APP = path.resolve(process.env.CAPTURE_APP || path.resolve(SITE, '../HabitTrackerApp/app')), IMG = path.join(SITE, 'img');
const FFMPEG = path.resolve(SITE, '../level-up-promo/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PAGES = ['home'];   // перший екран сайту
export const THEMES = ['levelup', 'steel', 'nebula', 'champagne', 'gold'];   // темні теми, відкриті з початку (з 1.11 «Сталь» замість «Зоряної ночі»)
// живий фон у відео «Під себе» — завжди «Level Up» (кристали), у темах кольору теми: [фон, колір] ('' — природний, 'acc' — колір теми)
const THEME_BG = Object.fromEntries(THEMES.map(th => [th, ['levelup', th === 'levelup' ? '' : 'acc']]));
// у відео тема триває THEME_SEC, сусідні перетікають одна в одну за THEME_FADE; кінець плавно переходить у початок (безшовний повтор).
// Ті самі числа — TH_SEC і TH_FADE в index.html (підсвітка кнопок тем)
const THEME_SEC = 2.4, THEME_FADE = 0.6;
const FFMPEG_FULL = 'ffmpeg';   // системний ffmpeg (winget install Gyan.FFmpeg): у ffmpeg з Remotion немає переходу xfade
const LANGS = ['ru', 'uk', 'en'];   // знімки кладуться в img/<мова>/ — сайт показує ті, що мовою відвідувача
const W = 1440, H = 900, only = process.argv[2];
// набори сайту (tools/packs.mjs) → ключі HP_SETS у програмі
const PACK_APP = {student: 'student', freelancer: 'free', sport: 'sport', cushion: 'cushion', morning: 'ritual', sleep: 'sleepWell', weight: 'slim', quit: 'quit', calm: 'calm', focus: 'focus'};
const sleep = ms => new Promise(r => setTimeout(r, ms));

// маленький статичний сервер для програми
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json'};
const srv = http.createServer((q, s) => {
  const f = path.join(APP, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404).end(); return; }
  s.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'}).end(fs.readFileSync(f));
}).listen(0);
const URL_APP = `http://localhost:${srv.address().port}/`;

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'lvl-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${prof}`, '--lang=ru', `--window-size=${W},${H}`, '--hide-scrollbars', 'about:blank']);
let list; for (let i = 0; i < 60; i++) { try { list = await (await fetch('http://127.0.0.1:9334/json/list')).json(); if (list.find(x => x.type === 'page')) break; } catch { /* ще стартує */ } await sleep(250); }
const ws = new WebSocket(list.find(x => x.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const wait = {}, on = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (wait[m.id]) { wait[m.id](m); delete wait[m.id]; } else if (on[m.method]) on[m.method](m.params); };
const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({id, method, params})); });
const ev = async expr => { const r = await cmd('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true}); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
const shot = async name => { const {result} = await cmd('Page.captureScreenshot', {format: 'webp', quality: 86}); fs.writeFileSync(path.join(IMG, name + '.webp'), Buffer.from(result.data, 'base64')); console.log('img/' + name + '.webp'); };
// фрагмент: об'єднання верхніх карток сторінки, у 1.5× для чіткості
const FIN_H = 820;   // висота кадрів LVL 3 (перемикач «Бюджет / Капітал / Активи»)
// усі кадри розділів LVL — у пропорції відео «Гра» (1140×824), щоб на сайті були однакові рамки
const R = 1140 / 824;   // як у відео LVL 1 (game.mp4 1140×824): усі кадри LVL однієї пропорції
const cropBox = (from, to, fixH, fit = false) => ev(`(() => { const c = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card') && e.getClientRects().length).slice(${from}, ${to}).map(e => e.getBoundingClientRect());
    const x = Math.min(...c.map(r => r.left)) - 12, y = Math.max(0, Math.min(...c.map(r => r.top)) - 12), b = Math.max(...c.map(r => r.bottom));
    const next = Math.min(Infinity, ...[...document.querySelectorAll('#page .card')].map(e => e.getBoundingClientRect().top).filter(t => t > b - 1));   // низ — не заходить на наступну картку
    return [x, y, Math.max(...c.map(r => r.right)) + 12 - x, ${fixH} ? ${fixH} / 1.5 : (${fit} ? b + 12 : Math.min(b + 12, next - 4)) - y]; })()`);
// fit: ширина сторінки програми підбирається, поки кадр не стане R; залишок у кілька пікселів — фоном програми з боків або знизу
const crop = async (name, from, to, fixH = 0, fit = false, minW = 0) => {
  if (fit) { await ev(`document.getElementById('page').style.paddingTop = '320px'; 1`); await sleep(200); }   // місце над картками: поле кадру ділиться порівну зверху й знизу, а не все донизу
  let r = await cropBox(from, to, fixH, fit);
  if (fit) {
    for (let i = 0, prev = 0; i < 6 && Math.abs(r[2] / r[3] - R) > 0.01 && r[2] !== prev; i++) { prev = r[2];
      await ev(`{ const p = document.getElementById('page'); p.style.maxWidth = Math.max(${minW}, Math.round(p.getBoundingClientRect().width * ${R} / ${r[2] / r[3]})) + 'px'; } 1`);
      await sleep(350); r = await cropBox(from, to, fixH, fit);
    }
    if (r[2] / r[3] < R) { const w = r[3] * R; r = [r[0] - (w - r[2]) / 2, r[1], w, r[3]]; } else { const h = r[2] / R; r = [r[0], Math.max(0, r[1] - (h - r[3]) / 2), r[2], h]; }   // поле порівну зверху й знизу
  }
  // fit: усе, що повністю поза картками кадру (перемикачі над ними, бокове меню, сусідні картки), ховаємо — у полях кадру нічого не стирчить обрізаним
  if (fit) await ev(`{ const c = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card') && e.getClientRects().length).slice(${from}, ${to}).map(e => e.getBoundingClientRect());
    const L = Math.min(...c.map(r => r.left)), T = Math.min(...c.map(r => r.top)), Rr = Math.max(...c.map(r => r.right)), B = Math.max(...c.map(r => r.bottom)); window.__capHid = [];
    document.querySelectorAll('body *').forEach(e => { if (e.closest('canvas')) return; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return;
      if (r.bottom <= T + 1 || r.top >= B - 1 || r.right <= L + 1 || r.left >= Rr - 1) { window.__capHid.push([e, e.style.visibility]); e.style.visibility = 'hidden'; } }); } 1`);
  const SC = Math.min(3, Math.max(1.5, 1420 / r[2]));   // малий кадр (LVL 4) знімаємо з більшим масштабом — на сайті не мильний
  await freeze(); const m = await cmd('Page.captureScreenshot', {format: 'webp', quality: 86, captureBeyondViewport: true, clip: {x: r[0], y: r[1], width: r[2], height: r[3], scale: SC}}), result = m.result; if (!result) throw new Error(name + ' ' + JSON.stringify(r) + ' ' + JSON.stringify(m.error));
  fs.mkdirSync(path.dirname(path.join(IMG, name + '.webp')), {recursive: true});
  fs.writeFileSync(path.join(IMG, name + '.webp'), Buffer.from(result.data, 'base64')); console.log('img/' + name + '.webp', Math.round(r[2] * SC) + '×' + Math.round(r[3] * SC));
  if (fit) await ev(`(window.__capHid || []).forEach(([e, v]) => e.style.visibility = v); window.__capHid = []; document.getElementById('page').style.maxWidth = ''; document.getElementById('page').style.paddingTop = ''; 1`);
};
// LVL 4: фраза з підказки поля → розібрані записи (звичайний розборщик, без ключа ШІ); «Зарядка» — готова звичка з вибору, у демо її додано.
// Кадр у пропорції R (як інші), а не смуга на всю ширину, де текст не читається.
const shotLvl4 = async l => {
  await ev(`{ const nm = t('hp.morning'); if (!hpHave(nm)) S.habits.push({id: uid(), name: nm, color: PALETTE[S.habits.length % PALETTE.length], icon: 'ti:sunrise'});
    const tx = t('qkPh', {c: qkEx()}).replace(/ · /g, ', '); UI.qk = {text: tx, res: parseQuickAll(tx)}; } 1`);   // з 1.11 підказка без «напр.:» на початку — нічого не відрізаємо
  await page('home'); await ev(`[...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')).forEach((e, i) => { if (i !== 1) e.style.visibility = 'hidden'; }); 1`); await sleep(300);   // сусідні картки не стирчать обрізаними в полях кадру
  await crop(`${l}/lvl4`, 1, 2, 0, true, 720);   // не вужче 720: у ru рядок «Финансы … · сегодня ×» інакше переносить хрестик   // лише поле: нова звичка без історії знижує відсотки й серію в шапці
};
// карта й крипта в демо випадкові (ціни крипти ще й оновлюються після старту) — «За місяць» у капіталі піднімаємо до ~+4 % карткою (вона в базовій валюті)
const CAP_UP = `{ const P = S.fin.cap.places[0], k = Object.keys(P.hist).sort().at(-1), td = keyOf(new Date()), d = capitalOn(shiftDays(td.slice(0, 7) + '-01', -1)) * 1.04 - capitalOn(td); if (d > 0) P.hist[k] += Math.ceil(d / 100) * 100; }`;
// курси (гривень за одиницю) на рік назад — щоб «Капітал» не чекав інтернету: без курсу картка показує «курс ще не завантажено»
const RATES = `{ const r = {USD: 41.6, EUR: 48.3, RUB: 0.52, PLN: 11.4, GBP: 55.2}; for (let i = 0; i < 400; i++) S.fin.rates[shiftDays(keyOf(new Date()), -i)] = {...r}; }`;
// фраза дня в усіх знімках і відео: без англійських вставок у uk/ru («Well done!» — тема англійської в програмі, а на сайті читається як чужа мова)
// і до ситуації дня, не загальна 'any' («Пропустив день… Повертайся» поруч із серією 36 днів звучить дивно)
const setup = async l => { await cmd('Page.navigate', {url: URL_APP}); await sleep(3500); await ev(`__seed(13); setLang('${l}'); S = demoState(); S.fin.rates = S.fin.rates || {}; ${RATES} ${CAP_UP} S.lang = LANG; UI.sofia = null; S.uiStyle = 'pill'; S.errReports = false; S.survey = {done: 1}; S.seenVersion = '9.9.9'; S.es.level0 = 'A1'; document.documentElement.classList.add('noxp'); S.lastBackupAt = Date.now(); { const tk = keyOf(new Date()); S.checks[tk] = {}; S.habits.forEach((h, i) => { if (![5, 6, 7].includes(i)) S.checks[tk][h.id] = 1; }); } UI.tdKeep = {}; S.habits.slice(0, 2).forEach(h => UI.tdKeep[h.id] = 1); S.rw = {...(S.rw || {}), live: 'levelup', fx: {levelup: {den: 2, spd: 1.2}}}; { const rw = rwSet; window.rwSet = () => new Set([...rw(), 'bglive', 'bg:stars']); } S.cardStyle = 'glass';   // скляні картки на живому фоні «Level Up» — як у відео (живий фон відкривається на вищому рівні — у демо вмикаємо)
  { const p0 = pickSofia; pickSofia = () => { let h; for (let i = 0; i < 80; i++) { h = p0(); const tx = h.replace(/<[^>]+>/g, '').replace(/LEVEL UP/g, ''); if ((PHRASES()[sofiaLast] || [])[2] !== 'any' && (LANG === 'en' || !/[A-Za-z]{3,}/.test(tx))) break; } return h; }; }
  save(); hideModal(); UI.welcome = false; YD = buildYear(S.year); render({nav: true}); 1`); await sleep(1500); };
const page = async (p, theme = 'levelup') => { await ev(`hideModal(); S.theme = '${theme}'; applyTheme(); UI.page = '${p}'; window.__noR = 0; render({nav: true}); window.scrollTo(0, 0); 1`); await sleep(1600); };
// знімок за межами екрана (captureBeyondViewport) на мить розтягує вікно — у 1.11 спрацьовує медіазапит мобільного вигляду (mobile.js, MB_Q)
// і render() повертає все, що скрипт прибрав зі сторінки. Тож від першого знімка до наступного page() render() на паузі
const freeze = () => ev(`if (!window.__r0) { window.__r0 = render; render = (...a) => window.__noR ? undefined : window.__r0(...a); } window.__noR = 1; 1`);

try {
  await cmd('Emulation.setDeviceMetricsOverride', {width: W, height: H, deviceScaleFactor: 1, mobile: false});
  // на знімках завжди ранок 10:30 (привітання й фраза дня збігаються) і без спливних повідомлень
  await cmd('Page.enable');
  // день зйомки — неділя в середині місяця (12–18 число): тиждень спорту повний, ліміти бюджету ще не вичерпані.
  // Місяць закріплено (листопад 2026, неділя 15-го): переснятий окремо знімок не розходиться з рештою датою, серією й тижнем спорту.
  // Переснімати все на інший місяць — CAPTURE_MONTH=2027-01 node tools/capture.mjs
  const [CY, CM] = (process.env.CAPTURE_MONTH || '2026-11').split('-').map(Number);
  await cmd('Page.addScriptToEvaluateOnNewDocument', {source: `(() => { const R = Date, n = new R(${CY}, ${CM - 1}, 1), d = new R(n.getFullYear(), n.getMonth(), 12); d.setDate(12 + (7 - d.getDay()) % 7); const off = new R(d.getFullYear(), d.getMonth(), d.getDate(), 10, 30) - R.now();
    let sd = 13; window.__seed = n => sd = n; Math.random = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // одні й ті самі демо-дані щоразу
    window.Date = class extends R { constructor(...a) { super(...(a.length ? a : [R.now() + off])); } static now() { return R.now() + off; } };
    addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>#toast,#fx-notes,.hwx-flup,.fx-banner,.fx-conf{display:none!important}html.noxp .fx-xp{display:none!important}</style>')); })()`});
  await cmd('Page.navigate', {url: URL_APP}); await sleep(3500);
  if (!only || only === 'shots') for (const l of LANGS) {
    // демо-дані мовою l, кнопки-таблетки; без вікон згоди, опитування й «Що нового»
    fs.mkdirSync(path.join(IMG, l), {recursive: true});
    await setup(l);
    for (const p of PAGES) { await page(p);
      await shot(`${l}/${p}`); }
  }

  // кадри LVL — крупні фрагменти (вибір власника 02.12.2026): менше блоків у кадрі, текст програми на сайті читається
  if (!only || only === 'lvl') for (const l of LANGS) {
    // по одному крупному фрагменту на розділ сайту: LVL2 здоров'я, LVL3 гроші й трейдинг, LVL4 швидкий ввід (ШІ), LVL5 налаштування під себе
    await cmd('Emulation.setDeviceMetricsOverride', {width: W, height: 1700, deviceScaleFactor: 1, mobile: false});   // вікно вище: з полем над картками й крупнішим текстом усе вміщається (програма малює сторінку лише в межах вікна)
    await setup(l);
    await ev(`{ const k = keyOf(new Date()); S.health.days[k] = {...S.health.days[k], bed: '22:55', wake: '07:05', water: 6, coffee: 2, mood: 4, en: 4}; } S.fin.cats.forEach(c => { if (c.limit) c.limit = Math.round(c.limit * 1.15); }); save(); 1`);   // гарний, але не ідеальний день: видно і виконане, і ні; ліміти з запасом — без червоного «понад ліміт»
    // «склянка 250 мл · 1,5 л» у вузькій колонці рвалося на три рядки з самотнім «л»
    await page('health'); await ev(`document.head.insertAdjacentHTML('beforeend', '<style>.lbl small{white-space:nowrap}</style>'); 1`);
    await ev(`{ const cs = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')), a = cs[0], b = cs[1];
      let p = b; while (!p.parentElement.contains(a)) p = p.parentElement; let q = a; while (q.parentElement !== p.parentElement) q = q.parentElement;
      for (let n = q.nextElementSibling; n && n !== p; n = n.nextElementSibling) n.style.display = 'none';   // кнопка «Графіки» між підсумком і рядками
      cs[5].remove(); } 1`);   // «Енергія» — на сайті про сон, воду, каву, настрій і вітаміни
    await crop(`${l}/lvl2`, 0, 5, 0, true);   // підсумок дня, сон, вода, кава, настрій
    // «Спорт» — тиждень тренувань (пункт LVL 2 про спорт)
    // без рядка запису й кнопок під ним: підсумок тижня й графік по днях на всю ширину
    // тиждень — різні види тренувань у кольорах сайту (у демо майже все було «Кардіо», один рожевий); кольори видів людина й сама міняє в налаштуваннях
    await ev(`{ const mon = mondayOf(keyOf(new Date())), seq = ['cardio', 'gym', 'cardio', 'home', 'walk', 'gym', 'walk'];
      S.sport.sessions.filter(x => x.d >= mon).sort((p, q) => p.d < q.d ? -1 : 1).forEach((x, i) => { x.type = seq[i % seq.length]; if (x.type === 'gym' || x.type === 'home') x.km = 0; });
      const ty = S.sport.types = S.sport.types || {}; [['cardio', '#2ee66b'], ['gym', '#f5a524'], ['walk', '#5ec8e0'], ['home', '#9d8cf2']].forEach(([k, c]) => ty[k] = {...ty[k], color: c}); } 1`);
    // з 1.11 «Спорт» без вкладок: лишаємо підсумок (розгорнутий клік по числу), «По днях» і «Види тренувань» (коло з кольорами видів, вибір власника 01.12.2026); без швидкого запису, програми тренувань та історії
    await ev(`UI.fx = {...(UI.fx || {}), srec: 0, stypes: 1}; UI.spMore = true; 1`); await page('sport');   // не клік: його render() у фоновому Chrome спрацьовує лише під час знімка і повертає прибране
    await ev(`{ const hero = document.querySelector('#page .fm-hero'), two = document.querySelector('#page .fm-two'); document.querySelector('#page .fm-q')?.remove(); document.querySelector('#page .prg-new')?.remove(); [...two.children].slice(1).forEach(e => e.remove()); two.style.gridTemplateColumns = '1fr';   // за класами, а не за номером картки
      const io = [...hero.querySelectorAll('.sp-more > span')]; io[0].remove(); io.at(-1).remove();   // без «у порівнянні з минулим тижнем» (мінус червоним) і «км за місяць» — як було
      document.querySelectorAll('.sp-gb').forEach(e => e.style.maxWidth = 'none'); document.querySelector('#page .sp-gear')?.style.setProperty('display', 'none'); document.querySelector('.sp-wk').style.gridTemplateColumns = 'repeat(7,minmax(0,1fr))'; } 1`);
    await ev(`{ const cs = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')), a = cs[0], b = cs[1]; let p = b; while (!p.parentElement.contains(a)) p = p.parentElement; let q = a; while (q.parentElement !== p.parentElement) q = q.parentElement; for (let n = q.nextElementSibling; n && n !== p; n = n.nextElementSibling) n.style.display = 'none'; } 1`);   // без «Види»: і кнопки перемикання ні до чого
    await sleep(400); await crop(`${l}/lvl2b`, 0, 2, 0, true);   // підсумок тижня й «По днях»
    // назва категорії в один рядок («Жильё и коммуналка» в програмі переноситься)
    await page('finance'); await ev(`document.querySelectorAll('.fm-cat').forEach(e => e.style.gridTemplateColumns = '22px minmax(80px,190px) 1fr 80px'); 1`); await ev(`{ const cs = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')); let n = cs[1]; while (n.parentElement !== cs[0].parentElement) n = n.parentElement; for (let m = n.nextElementSibling; m && !m.contains(cs[2]); m = m.nextElementSibling) m.style.display = 'none'; cs[3].style.display = 'none'; cs[2].parentElement.style.gridTemplateColumns = '1fr'; } 1`), await sleep(300);
    await crop(`${l}/lvl3`, 0, 3, 0, true, 860);   // підсумок місяця, запис витрати й «Куди йдуть гроші»; не вужче 860 — підсумок в один рядок
    // «Капітал» з графіком росту по місяцях (трейдинг на головній не показуємо — ним користуються не всі)
    // у кадрі — загальний капітал і графік по місяцях; «Де лежать гроші» й «Цілі» прибрано, щоб не розтягувати кадр
    await ev(`${CAP_UP} UI.fin = 'capital'; UI.fx = {...(UI.fx || {}), cdyn: 1}; 1`); await page('finance'); await ev(`{ document.querySelectorAll('#page .fm-two').forEach(e => e.remove());   // з 1.11 і «Де лежать гроші» / «Цілі» — теж .fm-two
      const cc = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')).pop(), cs = getComputedStyle(cc); cc.style.paddingTop = (parseFloat(cs.paddingTop) + 14) + 'px'; cc.style.paddingBottom = (parseFloat(cs.paddingBottom) + 14) + 'px';
      const all = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')), a = all[0], b = all[1]; let p = b; while (!p.parentElement.contains(a)) p = p.parentElement; let q = a; while (q.parentElement !== p.parentElement) q = q.parentElement;
      for (let n = q.nextElementSibling; n && n !== p; n = n.nextElementSibling) n.style.display = 'none'; } 1`); await sleep(300); await crop(`${l}/lvl3b`, 0, 2, 0, true);   // без рядка кнопок «Розподіл / Динаміка / Борги» між карткою й графіком
    // «Активи» (криптопортфель) на сайті не показуємо — LVL 3 про бюджет (рішення власника)
    await ev(`document.getElementById('page').style.maxWidth = ''; 1`);
    await ev(`UI.fin = 'budget'; 1`);
    await shotLvl4(l);
    await cmd('Emulation.setDeviceMetricsOverride', {width: W, height: H, deviceScaleFactor: 1, mobile: false});
  }
  if (only === 'lvl4') for (const l of LANGS) { await setup(l); await shotLvl4(l); }
  // телефон: програма вмикає мобільний вигляд за UA (js/mobile.js IS_PHONE) — у Chrome з Android UA той самий інтерфейс, що в застосунку
  if (only === 'phone') {
    const PW = 412, PH = 892;   // екран телефона в CSS-пікселях (20:9 без системних смуг)
    await cmd('Emulation.setUserAgentOverride', {userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'});
    await cmd('Emulation.setDeviceMetricsOverride', {width: PW, height: PH, deviceScaleFactor: 2, mobile: true});
    for (const l of (process.env.CAPTURE_LANGS || LANGS.join(',')).split(',')) {
      await setup(l);
      await ev(`{ const k = keyOf(new Date()); S.health.days[k] = {...S.health.days[k], bed: '22:55', wake: '07:05', water: 6, coffee: 2, mood: 4, en: 4}; } S.fin.cats.forEach(c => { if (c.limit) c.limit = Math.round(c.limit * 1.15); }); ${CAP_UP}
        { const mon = mondayOf(keyOf(new Date())), seq = ['cardio', 'gym', 'cardio', 'home', 'walk', 'gym', 'walk'];
        S.sport.sessions.filter(x => x.d >= mon).sort((p, q) => p.d < q.d ? -1 : 1).forEach((x, i) => { x.type = seq[i % seq.length]; if (x.type === 'gym' || x.type === 'home') x.km = 0; });
        const ty = S.sport.types = S.sport.types || {}; [['cardio', '#2ee66b'], ['gym', '#f5a524'], ['walk', '#5ec8e0'], ['home', '#9d8cf2']].forEach(([k, c]) => ty[k] = {...ty[k], color: c}); } save(); 1`);
      // «зібраний екран» для рамки телефона на сайті: прибрати блоки між підсумком і головними картками (форми вводу, довгі списки),
      // cut — смуга вкладки в CSS-пікселях від верху (за довгими знімками PHONE_LONG); знімок — верхні PFH пікселів того, що лишилось
      const PFH = 665;
      for (const [name, p, pre, cut] of [['m-home', 'home', '', [245, 677]], ['m-health', 'health', '', [0, 395]], ['m-sport', 'sport', '', [235, 670]],
        ['m-fin', 'finance', `UI.fin = 'budget';`, [372, 680]], ['m-cap', 'finance', `UI.fin = 'capital';`, [332, 447]]]) {
        await ev(`${pre} 1`); await page(p);
        // вікно на всю довжину вкладки: програма малює картки лише у вікні (нижче — порожні рамки), а смуги cut взяті з довгих знімків саме такого вигляду
        const h = await ev(`{ let d = document.scrollingElement.scrollHeight - innerHeight; for (const e of document.querySelectorAll('*')) { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight - e.clientHeight > d) d = e.scrollHeight - e.clientHeight; } innerHeight + d }`);
        await cmd('Emulation.setDeviceMetricsOverride', {width: PW, height: Math.min(h, 6000), deviceScaleFactor: 2, mobile: true}); await sleep(900);
        if (!process.env.PHONE_LONG) {
          await freeze();
          // спершу зібрати все, що в смузі, і лише потім ховати: інакше нижні блоки підтягуються вгору в смугу й теж зникають
          const left = await ev(`(() => { const [a, b] = [${cut}], odd = [], hide = [];
            const walk = el => { for (const c of [...el.children]) { const s = getComputedStyle(c); if (s.position === 'fixed' || s.display === 'none' || !c.getClientRects().length) continue;
              const r = c.getBoundingClientRect(), t = r.top + scrollY, d = r.bottom + scrollY; if (d <= a + 1 || t >= b - 1) continue;
              if (t >= a - 2 && d <= b + 2) hide.push(c); else if (c.children.length) walk(c); else odd.push(c.className || c.tagName); } };
            walk(document.querySelector('#page')); hide.forEach(c => c.style.display = 'none'); return odd.join(', '); })()`);
          if (left) console.log('  ' + name + ': не вмістилось у смугу —', left);
          await sleep(400);
          const {result} = await cmd('Page.captureScreenshot', {format: 'webp', quality: 86, clip: {x: 0, y: 0, width: PW, height: PFH, scale: 1}});
          fs.writeFileSync(path.join(IMG, l, name + '.webp'), Buffer.from(result.data, 'base64')); console.log(`img/${l}/${name}.webp`);
          await cmd('Emulation.setDeviceMetricsOverride', {width: PW, height: PH, deviceScaleFactor: 2, mobile: true});
          continue;
        }
        // PHONE_LONG=<тека>: вкладка на всю довжину (щоб вибрати кадр із головними функціями), у теку поза img
        await freeze();
        const {result} = await cmd('Page.captureScreenshot', {format: 'webp', quality: 86}); fs.mkdirSync(path.join(process.env.PHONE_LONG, l), {recursive: true});
        fs.writeFileSync(path.join(process.env.PHONE_LONG, l, name + '.webp'), Buffer.from(result.data, 'base64')); console.log(l + '/' + name + ' ' + h + 'px');
        await cmd('Emulation.setDeviceMetricsOverride', {width: PW, height: PH, deviceScaleFactor: 2, mobile: true});
      }
    }
  }
  // варіанти кадру «Спорт» для макета (лише uk): підсумок + тиждень по днях + один блок програми
  if (only === 'sportvars') { const l = 'uk'; await setup(l);
    await ev(`{ const mon = mondayOf(keyOf(new Date())), seq = ['cardio', 'gym', 'cardio', 'home', 'walk', 'gym', 'walk'];
      S.sport.sessions.filter(x => x.d >= mon).sort((p, q) => p.d < q.d ? -1 : 1).forEach((x, i) => { x.type = seq[i % seq.length]; if (x.type === 'gym' || x.type === 'home') x.km = 0; });
      const ty = S.sport.types = S.sport.types || {}; [['cardio', '#2ee66b'], ['gym', '#f5a524'], ['walk', '#5ec8e0'], ['home', '#9d8cf2']].forEach(([k, c]) => ty[k] = {...ty[k], color: c}); } 1`);
    for (const k of ['srec', 'sweeks', 'syear', 'stypes', 'shist', '']) {
      await ev(`UI.fx = ${k ? `{${k}: 1}` : '{}'}; UI.spMore = true; 1`); await page('sport');
      await ev(`{ const hero = document.querySelector('#page .fm-hero'), two = document.querySelector('#page .fm-two'); document.querySelector('#page .fm-q')?.remove(); document.querySelector('#page .prg-new')?.remove(); if (two) { [...two.children].slice(1).forEach(e => e.remove()); two.style.gridTemplateColumns = '1fr'; }
        const io = [...hero.querySelectorAll('.sp-more > span')]; io[0]?.remove(); io.at(-1)?.remove();
        document.querySelectorAll('.sp-gb').forEach(e => e.style.maxWidth = 'none'); document.querySelectorAll('.sp-rec')[3]?.remove(); const rs = document.querySelector('.sp-recs'); if (rs) rs.style.gridTemplateColumns = 'repeat(2,1fr)'; const wk = document.querySelector('.sp-wk'); if (wk) wk.style.gridTemplateColumns = 'repeat(7,minmax(0,1fr))'; } 1`);
      await sleep(500); await crop(`../.claude/mockups/sport/${k || 'week'}`, 0, k ? 3 : 2, 0, true);
    } }

  if (!only || only === 'packs') for (const l of LANGS) {
    // сторінки наборів: вікно «Готові набори» з вибраним набором; звичок ще немає — картки без позначки «уже є»
    await setup(l);
    for (const [id, k] of Object.entries(PACK_APP)) {
      await ev(`S.habits = []; hideModal(); hpOpen(); UI.hp.tab = 'sets'; hpSetTog(UI.hp.sel, UI.hp.sets, '${k}', hpKeyHave); hpDraw();
        // без порожнечі під картками й без обрізаної вкладки праворуч (у вузькому вікні їх прокручують)
        { const ls = document.querySelector('.hp-list'); ls.style.height = ls.style.minHeight = 'auto'; ls.style.maxHeight = 'none';
        const tb = document.querySelector('.hp-tabs'), R = tb.getBoundingClientRect().right; [...tb.children].forEach(x => { if (x.getBoundingClientRect().right > R + 1) x.remove(); }); } 1`); await sleep(500);
      const r = await ev(`(() => { const b = document.querySelector('#modal .mbox').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`);
      const {result} = await cmd('Page.captureScreenshot', {format: 'webp', quality: 86, clip: {x: r[0], y: r[1], width: r[2], height: r[3], scale: 1.5}});
      fs.writeFileSync(path.join(IMG, l, `set-${id}.webp`), Buffer.from(result.data, 'base64')); console.log(`img/${l}/set-${id}.webp`);
    }
  }

  // знімки для Microsoft Store (лише за node tools/capture.mjs store): цілий екран 1440×900 PNG у tools/store/<мова>/ (у git не йдуть — .gitignore)
  if (only === 'store') for (const l of LANGS) {
    await setup(l);
    await ev(`{ const k = keyOf(new Date()); S.health.days[k] = {...S.health.days[k], bed: '22:55', wake: '07:05', water: 6, coffee: 2, mood: 4, en: 4}; } S.fin.cats.forEach(c => { if (c.limit) c.limit = Math.round(c.limit * 1.15); }); ${CAP_UP}
      { const mon = mondayOf(keyOf(new Date())), seq = ['cardio', 'gym', 'cardio', 'home', 'walk', 'gym', 'walk'];   // різні види тренувань, як у LVL 2
      S.sport.sessions.filter(x => x.d >= mon).sort((p, q) => p.d < q.d ? -1 : 1).forEach((x, i) => { x.type = seq[i % seq.length]; if (x.type === 'gym' || x.type === 'home') x.km = 0; });
      const ty = S.sport.types = S.sport.types || {}; [['cardio', '#2ee66b'], ['gym', '#f5a524'], ['walk', '#5ec8e0'], ['home', '#9d8cf2']].forEach(([k, c]) => ty[k] = {...ty[k], color: c}); } save(); 1`);
    const dir = path.join(SITE, 'tools/store', l); fs.mkdirSync(dir, {recursive: true});
    // «Англійська» англійською мовою не знімаємо: переклади фраз у демо кирилицею
    for (const [i, p] of ['home', 'habits', 'finance', 'sport', 'health', ...(l === 'en' ? [] : ['spanish'])].entries()) {
      await page(p); const {result} = await cmd('Page.captureScreenshot', {format: 'png'});
      fs.writeFileSync(path.join(dir, `${i + 1}-${p}.png`), Buffer.from(result.data, 'base64')); console.log(`tools/store/${l}/${i + 1}-${p}.png`);
    }
  }
  if (!only || only === 'game') for (const l of LANGS) {
    // «Закритий день» (розділ «Гра» на сайті): остання звичка → «+XP» летить до шкали рівня, банер, хвиля на живому фоні «Level Up»
    await setup(l);
    // у вузькому кадрі «Зроблено 5» (ru/uk) переносило п'ятий значок на другий рядок — третя відмічена звичка (№ 2) лишається в списку, у «Зроблено» чотири.
    // Звичку не прибираємо: серія (дні з ≥ половиною звичок) тоді падала з 36 до 16–30 і розходилася з рештою знімків
    await ev(`{ const tk = keyOf(new Date()); S.habits.forEach((h, i) => { if (![5, 6, 7].includes(i)) S.checks[tk][h.id] = 1; else delete S.checks[tk][h.id]; }); } UI.tdKeep = {}; [0, 1, 2, 5, 6, 7].forEach(i => UI.tdKeep[S.habits[i].id] = 1); window.tdKeepOff = () => {};   // відмічені не їдуть у «Зроблено» посеред ролика — картка «Сьогодні» не стискається   // три звички відмічаються по черзі й лишаються в списку — кінець відео спокійний
      S.rw = {...(S.rw || {}), live: 'levelup'}; { const rw = rwSet; window.rwSet = () => new Set([...rw(), 'bglive']); }   // живий фон відкривається на вищому рівні — у демо вмикаємо
      TEXT_Z.l = 1.2; S.textSize = 'l'; S.cardStyle = 'glass';   // крупніше, щоб «+XP» і шкалу було видно; скляні картки — крізь них видно живий фон
      { const xi = xpInfo(); S.xpKeep = (+S.xpKeep || 0) + 50 + 59 - xi.xp; }   // рівень 2, 59/65 XP: на початковому рівні шкалу видно, як вона росте (+1 за галочку, +5 за день); закритий день — рівень 3
      save(); document.documentElement.classList.remove('noxp'); UI.page = 'home'; render({nav: true}); window.scrollTo(0, 0); 1`);
    await sleep(3500);
    const target = () => ev(`(() => { const r = [...document.querySelectorAll('#page .tdw [data-act="toggle"]')].find(x => !x.classList.contains('on')).getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2]; })()`);
    // кадр: шапка з рівнем і перший ряд віджетів; парні розміри для H.264
    const [x, y, w, h] = await ev(`(() => { const all = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')), c = all.slice(0, 5).map(e => e.getBoundingClientRect());
      all.slice(5).forEach(e => e.style.visibility = 'hidden');   // наступний ряд не стирчить смужкою внизу кадру
      const x = Math.min(...c.map(r => r.left)) - 16, y = Math.max(0, Math.min(...c.map(r => r.top)) - 16), w = Math.max(...c.map(r => r.right)) + 16 - x, h = Math.max(...c.map(r => r.bottom)) + 16 - y;
      return [x, y, w, h].map(v => Math.round(v / 2) * 2); })()`);
    // надпис «Рівень N!» / «Усі звички виконано» програма ставить по центру вікна, а в кадрі лише частина вікна — центруємо по кадру
    await ev(`{ const z = typeof zoomF === 'function' ? zoomF() : 1; document.head.insertAdjacentHTML('beforeend', '<style>.fx-banner{left:' + (${x + w / 2} / z) + 'px!important;top:' + (${y + h / 2} / z) + 'px!important}</style>'); } 1`);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lvl-game-')), frames = [];
    on['Page.screencastFrame'] = p => { const f = path.join(dir, `f${String(frames.length).padStart(4, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(p.data, 'base64')); frames.push({f, t: p.metadata.timestamp}); cmd('Page.screencastFrameAck', {sessionId: p.sessionId}); };
    await cmd('Page.startScreencast', {format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1});
    await sleep(1200);
    const t0 = frames.at(-1)?.t ?? 0;
    for (let k = 0; k < 3; k++) {   // три галочки з паузою: кожне «+1 XP» долітає й посуває шкалу, третя закриває день і піднімає рівень
      const [cx, cy] = await target();
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', {type, x: cx, y: cy, button: 'left', clickCount: 1});
      await cmd('Input.dispatchMouseEvent', {type: 'mouseMoved', x: W - 4, y: H - 4});   // курсор геть із кадру — без підказки «Показати зроблені»
      await sleep(k < 2 ? 1400 : 6000);
    }
    await cmd('Page.stopScreencast'); delete on['Page.screencastFrame'];
    const list = frames.map((x, i) => `file '${x.f.replace(/\\/g, '/')}'\nduration ${((frames[i + 1]?.t ?? x.t + 0.04) - x.t).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1).f.replace(/\\/g, '/')}'\n`;
    fs.writeFileSync(path.join(dir, 'list.txt'), list);
    const out = path.join(IMG, l, 'game.mp4'), start = frames[0].t;
    execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-fps_mode', 'cfr', '-r', '30', '-an', '-vf', `crop=${w}:${h}:${x}:${y}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', out]);
    // заставка — спокійний кадр перед першою галочкою (з «+XP» у польоті вона виглядала як кадр посеред анімації)
    execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', Math.max(0, t0 - start - 0.1).toFixed(2), '-i', out, '-frames:v', '1', '-q:v', '3', path.join(IMG, l, 'game.jpg')]);
    console.log(`img/${l}/game.mp4 (${frames.length} кадрів, ${w}×${h})`);
    fs.rmSync(dir, {recursive: true, force: true});
  }

  if (!only || only === 'themes') for (const l of LANGS) {
    // значок «Свій стиль» видано заздалегідь — інакше на зміні теми вилазить банер; фон густіший, щоб його було видно між картками
    // розділ «Під себе» (LVL 5): теми по черзі, кожна зі своїм живим фоном, скляні картки; сайт підсвічує кнопку теми за часом відео (THEME_SEC)
    await setup(l);
    await ev(`S.rw = {...(S.rw || {}), fx: {}}; S.ach = S.ach || {}; S.ach.got = {...S.ach.got, aTheme: keyOf(new Date())}; { const rw = rwSet; window.rwSet = () => new Set([...rw(), 'bglive', 'bg:stars']); } S.cardStyle = 'glass'; TEXT_Z.l = 1.2; S.textSize = 'l'; save(); 1`);   // крупніше, як у відео LVL 1
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lvl-th-')), frames = [], marks = [];
    on['Page.screencastFrame'] = p => { const f = path.join(dir, `f${String(frames.length).padStart(4, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(p.data, 'base64')); frames.push({f, t: p.metadata.timestamp}); cmd('Page.screencastFrameAck', {sessionId: p.sessionId}); };
    // кадр — як у відео LVL 1: шапка й перший ряд віджетів без бокового меню й порожнього низу (крупний фрагмент, вибір власника 02.12.2026)
    await cmd('Page.startScreencast', {format: 'jpeg', quality: 90, maxWidth: W, maxHeight: H, everyNthFrame: 1});
    let box;
    for (const [i, th] of THEMES.entries()) {
      const [bg, col] = THEME_BG[th];
      await ev(`hideModal(); S.theme = '${th}'; applyTheme(); S.rw.live = '${bg}'; S.rw.fx['${bg}'] = {col: '${col}', den: 2, spd: 1.2}; UI.page = 'home'; render({nav: true}); window.scrollTo(0, 0); [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')).slice(5).forEach(e => e.style.visibility = 'hidden'); 1`);   // другий ряд віджетів схований — унизу кадру видно сам живий фон
      await sleep(i ? 120 : 2500);   // перша тема — даємо фону розігнатися, кадри до позначки обріжуться
      if (!i) box = await ev(`(() => { const c = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')).slice(0, 5).map(e => e.getBoundingClientRect());
        let x = Math.min(...c.map(r => r.left)) - 16, y = Math.max(0, Math.min(...c.map(r => r.top)) - 16), w = Math.max(...c.map(r => r.right)) + 16 - x, h = Math.max(...c.map(r => r.bottom)) + 16 - y;
        if (w / h > ${R}) { const nh = w / ${R}; y = Math.max(0, y - (nh - h) / 2); h = nh; } else { const nw = h * ${R}; x = Math.max(0, x - (nw - w) / 2); w = nw; }   // пропорція R — поле порівну
        return [x, y, w, h].map(v => Math.round(v / 2) * 2); })()`);
      marks.push(frames.at(-1).t);
      await sleep((THEME_SEC + THEME_FADE + 0.4) * 1000);   // запас на перехід; перші 0.25 с після перемикання (перемальовка) не беруться
    }
    await cmd('Page.stopScreencast'); delete on['Page.screencastFrame'];
    const list = frames.map((x, i) => `file '${x.f.replace(/\\/g, '/')}'\nduration ${((frames[i + 1]?.t ?? x.t + 0.04) - x.t).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1).f.replace(/\\/g, '/')}'\n`;
    fs.writeFileSync(path.join(dir, 'list.txt'), list);
    // 1) суцільний запис → raw.mp4; 2) шматок на кожну тему + перша ще раз у кінці, між ними наплив xfade;
    // 3) обрізаємо так, що останній кадр = першому: відео крутиться по колу без стику
    const raw = path.join(dir, 'raw.mp4'), out = path.join(IMG, l, 'themes.mp4'), L = THEME_SEC + THEME_FADE, X = THEME_FADE;
    execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-fps_mode', 'cfr', '-r', '30', '-an', '-vf', `crop=${box[2]}:${box[3]}:${box[0]}:${box[1]},scale=1140:824`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '14', '-preset', 'fast', raw]);
    const starts = [...marks, marks[0]].map(m => (m - frames[0].t + 0.25).toFixed(3));
    const inputs = starts.flatMap(t => ['-ss', t, '-t', L.toFixed(3), '-i', raw]);
    let g = starts.map((t, i) => `[${i}:v]settb=AVTB,setpts=PTS-STARTPTS,fps=30[s${i}]`).join(';'), prev = 's0';
    for (let k = 1; k < starts.length; k++) { g += `;[${prev}][s${k}]xfade=transition=fade:duration=${X}:offset=${(k * THEME_SEC).toFixed(3)}[x${k}]`; prev = 'x' + k; }
    g += `;[${prev}]trim=start=${X}:end=${(X + THEMES.length * THEME_SEC).toFixed(3)},setpts=PTS-STARTPTS[v]`;
    execFileSync(FFMPEG_FULL, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', g, '-map', '[v]', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '27', '-preset', 'slow', '-movflags', '+faststart', out]);
    execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', '0.3', '-i', out, '-frames:v', '1', '-q:v', '3', path.join(IMG, l, 'themes.jpg')]);
    console.log(`img/${l}/themes.mp4 (${(fs.statSync(out).size / 1e6).toFixed(1)} МБ), зсуви тем: ${marks.map(m => (m - marks[0]).toFixed(2)).join(' ')}`);
    fs.rmSync(dir, {recursive: true, force: true});
  }
} finally { ws.close(); chrome.kill(); srv.close(); }
