// parts: shots|lvl|packs|game|themes|store|phone; CAPTURE_APP=<dir> serves the app from another folder, PHONE_LONG=<dir> saves full-length phone tabs
// Needs Chrome and Remotion's ffmpeg (../level-up-promo); the app is served from ../HabitTrackerApp/app.
import {spawn, execFileSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {SITE, LANGS, THEME_VIDEO} from './site.mjs';

const APP = path.resolve(process.env.CAPTURE_APP || path.resolve(SITE, '../HabitTrackerApp/app')), IMG = path.join(SITE, 'img');
const CL = process.env.CAPTURE_LANGS ? process.env.CAPTURE_LANGS.split(',') : LANGS;   // CAPTURE_LANGS=pl reshoots one language
const FFMPEG = path.resolve(SITE, '../level-up-promo/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PAGES = ['home'];
export const THEMES = ['levelup', 'steel', 'nebula', 'champagne', 'gold'];
const THEME_BG = Object.fromEntries(THEMES.map(th => [th, ['levelup', th === 'levelup' ? '' : 'acc']]));
const {sec: THEME_SEC, fade: THEME_FADE} = THEME_VIDEO;
const FFMPEG_FULL = 'ffmpeg';   // system ffmpeg (winget install Gyan.FFmpeg): Remotion's ffmpeg has no xfade
const W = 1440, H = 900, only = process.argv[2];
// tools/packs.mjs pack ids -> HP_SETS keys in the app
const PACK_APP = {student: 'student', freelancer: 'free', sport: 'sport', cushion: 'cushion', morning: 'ritual', sleep: 'sleepWell', weight: 'slim', quit: 'quit', calm: 'calm', focus: 'focus'};
const sleep = ms => new Promise(r => setTimeout(r, ms));

const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json'};
const srv = http.createServer((q, s) => {
  const f = path.join(APP, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404).end(); return; }
  s.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'}).end(fs.readFileSync(f));
}).listen(0);
const URL_APP = `http://localhost:${srv.address().port}/`;

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'lvl-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${prof}`, '--lang=ru', `--window-size=${W},${H}`, '--hide-scrollbars', 'about:blank']);
let list; for (let i = 0; i < 60; i++) { try { list = await (await fetch('http://127.0.0.1:9334/json/list')).json(); if (list.find(x => x.type === 'page')) break; } catch { } await sleep(250); }
const ws = new WebSocket(list.find(x => x.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const wait = {}, on = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (wait[m.id]) { wait[m.id](m); delete wait[m.id]; } else if (on[m.method]) on[m.method](m.params); };
const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({id, method, params})); });
const ev = async expr => { const r = await cmd('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true}); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
const shot = async name => { const {result} = await cmd('Page.captureScreenshot', {format: 'webp', quality: 86}); fs.writeFileSync(path.join(IMG, name + '.webp'), Buffer.from(result.data, 'base64')); console.log('img/' + name + '.webp'); };
const FIN_H = 820;
// every LVL frame uses the game video ratio (1140x824) so the site frames match
const R = 1140 / 824;
const cropBox = (from, to, fixH, fit = false) => ev(`(() => { const c = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card') && e.getClientRects().length).slice(${from}, ${to}).map(e => e.getBoundingClientRect());
    const x = Math.min(...c.map(r => r.left)) - 12, y = Math.max(0, Math.min(...c.map(r => r.top)) - 12), b = Math.max(...c.map(r => r.bottom));
    const next = Math.min(Infinity, ...[...document.querySelectorAll('#page .card')].map(e => e.getBoundingClientRect().top).filter(t => t > b - 1));   // bottom edge: stop before the next card
    return [x, y, Math.max(...c.map(r => r.right)) + 12 - x, ${fixH} ? ${fixH} / 1.5 : (${fit} ? b + 12 : Math.min(b + 12, next - 4)) - y]; })()`);
// fit: the page width is tuned until the frame reaches R; the few leftover pixels are app background
const crop = async (name, from, to, fixH = 0, fit = false, minW = 0) => {
  if (fit) { await ev(`document.getElementById('page').style.paddingTop = '320px'; 1`); await sleep(200); }
  let r = await cropBox(from, to, fixH, fit);
  if (fit) {
    for (let i = 0, prev = 0; i < 6 && Math.abs(r[2] / r[3] - R) > 0.01 && r[2] !== prev; i++) { prev = r[2];
      await ev(`{ const p = document.getElementById('page'); p.style.maxWidth = Math.max(${minW}, Math.round(p.getBoundingClientRect().width * ${R} / ${r[2] / r[3]})) + 'px'; } 1`);
      await sleep(350); r = await cropBox(from, to, fixH, fit);
    }
    if (r[2] / r[3] < R) { const w = r[3] * R; r = [r[0] - (w - r[2]) / 2, r[1], w, r[3]]; } else { const h = r[2] / R; r = [r[0], Math.max(0, r[1] - (h - r[3]) / 2), r[2], h]; }
  }
  // fit: hide everything fully outside the frame cards so nothing pokes in at the edges
  if (fit) await ev(`{ const c = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card') && e.getClientRects().length).slice(${from}, ${to}).map(e => e.getBoundingClientRect());
    const L = Math.min(...c.map(r => r.left)), T = Math.min(...c.map(r => r.top)), Rr = Math.max(...c.map(r => r.right)), B = Math.max(...c.map(r => r.bottom)); window.__capHid = [];
    document.querySelectorAll('body *').forEach(e => { if (e.closest('canvas')) return; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return;
      if (r.bottom <= T + 1 || r.top >= B - 1 || r.right <= L + 1 || r.left >= Rr - 1) { window.__capHid.push([e, e.style.visibility]); e.style.visibility = 'hidden'; } }); } 1`);
  const SC = Math.min(3, Math.max(1.5, 1420 / r[2]));
  await freeze(); const m = await cmd('Page.captureScreenshot', {format: 'webp', quality: 86, captureBeyondViewport: true, clip: {x: r[0], y: r[1], width: r[2], height: r[3], scale: SC}}), result = m.result; if (!result) throw new Error(name + ' ' + JSON.stringify(r) + ' ' + JSON.stringify(m.error));
  fs.mkdirSync(path.dirname(path.join(IMG, name + '.webp')), {recursive: true});
  fs.writeFileSync(path.join(IMG, name + '.webp'), Buffer.from(result.data, 'base64')); console.log('img/' + name + '.webp', Math.round(r[2] * SC) + '×' + Math.round(r[3] * SC));
  if (fit) await ev(`(window.__capHid || []).forEach(([e, v]) => e.style.visibility = v); window.__capHid = []; document.getElementById('page').style.maxWidth = ''; document.getElementById('page').style.paddingTop = ''; 1`);
};
const shotLvl4 = async l => {
  await ev(`{ const nm = t('hp.morning'); if (!hpHave(nm)) S.habits.push({id: uid(), name: nm, color: PALETTE[S.habits.length % PALETTE.length], icon: 'ti:sunrise'});
    const tx = t('qkPh', {c: qkEx()}).replace(/ · /g, ', '); UI.qk = {text: tx, res: parseQuickAll(tx)}; } 1`);
  await page('home'); await ev(`[...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')).forEach((e, i) => { if (i !== 1) e.style.visibility = 'hidden'; });
    // owner's choice: the mic beside the receipt camera even with text typed (the app then shows only the arrow)
    { const f = document.querySelector('#page .tk-f'); f.querySelector('.tk-in').insertAdjacentHTML('beforebegin', '<button class="tk-in" style="right:var(--tk)">' + IC('microphone', '', 20) + '</button>'); f.querySelector('.inp').style.paddingRight = 'calc(var(--tk) * 2)'; } 1`); await sleep(300);
  await crop(`${l}/lvl4`, 1, 2, 0, true, 720);   // min 720: in ru the row with the x button wraps otherwise; field only: a new habit with no history lowers the header percent and streak
};
// card and crypto are random in the demo (crypto prices also refresh), so the month change is pinned to about +4% via the card
const CAP_UP = `{ const P = S.fin.cap.places[0], k = Object.keys(P.hist).sort().at(-1), td = keyOf(new Date()), d = capitalOn(shiftDays(td.slice(0, 7) + '-01', -1)) * 1.04 - capitalOn(td); if (d > 0) P.hist[k] += Math.ceil(d / 100) * 100; }`;
// rates a year back so Capital does not wait for the network (no rate = 'rate not loaded' card)
const RATES = `{ const r = {USD: 41.6, EUR: 48.3, RUB: 0.52, PLN: 11.4, GBP: 55.2}; for (let i = 0; i < 400; i++) S.fin.rates[shiftDays(keyOf(new Date()), -i)] = {...r}; }`;
// day phrase in every shot: no English inserts in uk/ru, and matched to the day, not the generic 'any' one
// vcWay: plain Chrome has no voice, the desktop app shows the mic on an empty field
// glass cards on all site media (owner 15.12), as the game video; a new install starts on classic (1.12.8 csClassic)
const setup = async l => { await cmd('Page.navigate', {url: URL_APP}); await sleep(3500); await ev(`vcWay = () => 'cloud'; __seed(13); setLang('${l}'); S = demoState(); S.cardStyle = 'glass'; S.fin.rates = S.fin.rates || {}; ${RATES} ${CAP_UP} S.lang = LANG; UI.sofia = null; S.uiStyle = 'pill'; S.errReports = false; S.survey = {done: 1}; S.seenVersion = '9.9.9'; S.es.level0 = 'A1'; document.documentElement.classList.add('noxp'); S.lastBackupAt = Date.now(); { const tk = keyOf(new Date()); S.checks[tk] = {}; S.habits.forEach((h, i) => { if (![5, 6, 7].includes(i)) S.checks[tk][h.id] = 1; }); } UI.tdKeep = {}; S.habits.slice(0, 2).forEach(h => UI.tdKeep[h.id] = 1); S.rw = {...(S.rw || {}), live: 'levelup', fx: {levelup: {den: 2, spd: 1.2}}}; { const rw = rwSet; window.rwSet = () => new Set([...rw(), 'bglive', 'bg:stars']); } S.cardStyle = 'glass';   // glass cards on the live background, as in the video; it unlocks at a higher level, so the demo forces it
  { const p0 = pickSofia; pickSofia = () => { let h; for (let i = 0; i < 80; i++) { h = p0(); const tx = h.replace(/<[^>]+>/g, '').replace(/LEVEL UP/g, ''); if ((PHRASES()[sofiaLast] || [])[2] !== 'any' && (LANG === 'en' || !/[A-Za-z]{3,}/.test(tx))) break; } return h; }; }
  save(); hideModal(); UI.welcome = false; YD = buildYear(S.year); render({nav: true}); 1`); await sleep(1500); };
const page = async (p, theme = 'levelup') => { await ev(`hideModal(); S.theme = '${theme}'; applyTheme(); UI.page = '${p}'; window.__noR = 0; render({nav: true}); window.scrollTo(0, 0); 1`); await sleep(1600); };
// captureBeyondViewport briefly stretches the window, which trips the mobile media query (mobile.js MB_Q)
// and render() restores everything the script removed, so render() stays paused from the first shot to the next page()
const freeze = () => ev(`if (!window.__r0) { window.__r0 = render; render = (...a) => window.__noR ? undefined : window.__r0(...a); } window.__noR = 1; 1`);

try {
  await cmd('Emulation.setDeviceMetricsOverride', {width: W, height: H, deviceScaleFactor: 1, mobile: false});
  // always 10:30 in the morning (greeting and day phrase agree), no toasts
  await cmd('Page.enable');
  // offline: live bank rates (bank.gov.ua and others) could land after setup and replace the demo rates (capital with kopecks, numbers differing per run); the app itself is served over http
  await cmd('Network.enable'); await cmd('Network.setBlockedURLs', {urls: ['https://*']});
  // Fixed date (Sunday 15 Nov 2026, mid-month): a reshot image matches the rest in date, streak and sport week.
  // Reshoot everything for another month: CAPTURE_MONTH=2027-01 node tools/capture.mjs
  const [CY, CM] = (process.env.CAPTURE_MONTH || '2026-11').split('-').map(Number);
  await cmd('Page.addScriptToEvaluateOnNewDocument', {source: `(() => { const R = Date, n = new R(${CY}, ${CM - 1}, 1), d = new R(n.getFullYear(), n.getMonth(), 12); d.setDate(12 + (7 - d.getDay()) % 7); const off = new R(d.getFullYear(), d.getMonth(), d.getDate(), 10, 30) - R.now();
    let sd = 13; window.__seed = n => sd = n; Math.random = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // same demo data on every run
    window.Date = class extends R { constructor(...a) { super(...(a.length ? a : [R.now() + off])); } static now() { return R.now() + off; } };
    // English week chart: one tick, over today only (owner 15.12, being changed in the app); Sport keeps its ticks
    addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>#toast,#fx-notes,.hwx-flup,.fx-banner,.fx-conf{display:none!important}html.noxp .fx-xp{display:none!important}.hwq:has(.hwx-eslv) .hwx-wk>div:not(.td) .hwx-ok>*{visibility:hidden}</style>')); })()`});
  await cmd('Page.navigate', {url: URL_APP}); await sleep(3500);
  if (!only || only === 'shots') for (const l of CL) {
    fs.mkdirSync(path.join(IMG, l), {recursive: true});
    await setup(l);
    for (const p of PAGES) { await page(p);
      await shot(`${l}/${p}`); }
  }

  if (!only || only === 'lvl') for (const l of CL) {
    await cmd('Emulation.setDeviceMetricsOverride', {width: W, height: 1700, deviceScaleFactor: 1, mobile: false});   // taller window: the app renders the page only inside the window
    await setup(l);
    await ev(`{ const k = keyOf(new Date()); S.health.days[k] = {...S.health.days[k], bed: '22:55', wake: '07:05', water: 6, coffee: 2, mood: 4, en: 4, vit: S.health.vits.slice(0, 2).map(v => v.id), steps: 7500}; } S.fin.cats.forEach(c => { if (c.limit) c.limit = Math.round(c.limit * 1.15); }); save(); 1`);   // good but not perfect day: done and not done both visible; budgets have room, no red over-limit
    // '250 ml glass · 1.5 l' wrapped to three lines in the narrow column
    await page('health'); await ev(`document.head.insertAdjacentHTML('beforeend', '<style>.lbl small{white-space:nowrap}</style>'); 1`);
    await ev(`{ const cs = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')), a = cs[0], b = cs[1];
      let p = b; while (!p.parentElement.contains(a)) p = p.parentElement; let q = a; while (q.parentElement !== p.parentElement) q = q.parentElement;
      for (let n = q.nextElementSibling; n && n !== p; n = n.nextElementSibling) n.style.display = 'none';   // hide the Charts button between the total and the rows
      document.querySelector('#page .hl-date').style.visibility = 'hidden'; } 1`);   // the site lays the Health/Sport tabs over this corner
    await crop(`${l}/lvl2`, 0, 9, 0, true);
    await ev(`{ const mon = mondayOf(keyOf(new Date())), seq = ['cardio', 'gym', 'cardio', 'home', 'walk', 'gym', 'walk'];
      S.sport.sessions.filter(x => x.d >= mon).sort((p, q) => p.d < q.d ? -1 : 1).forEach((x, i) => { x.type = seq[i % seq.length]; if (x.type === 'gym' || x.type === 'home') x.km = 0; });
      const ty = S.sport.types = S.sport.types || {}; [['cardio', '#2ee66b'], ['gym', '#f5a524'], ['walk', '#5ec8e0'], ['home', '#9d8cf2']].forEach(([k, c]) => ty[k] = {...ty[k], color: c}); } 1`);
    await ev(`UI.fx = {...(UI.fx || {}), srec: 0, stypes: 1}; UI.spMore = true; 1`); await page('sport');   // not a click: its render() in background Chrome only runs during the shot and restores what was removed
    await ev(`{ const hero = document.querySelector('#page .fm-hero'); document.querySelector('#page .fm-q')?.remove();   // hero, training program, by day and history as the tab shows them, without the quick-add row
      const io = [...hero.querySelectorAll('.sp-more > span')]; io[0].remove(); io.at(-1).remove();   // drop the red week-over-week delta and km per month
      } 1`);
    await ev(`{ const cs = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')), a = cs[0], b = cs[1]; let p = b; while (!p.parentElement.contains(a)) p = p.parentElement; let q = a; while (q.parentElement !== p.parentElement) q = q.parentElement; for (let n = q.nextElementSibling; n && n !== p; n = n.nextElementSibling) n.style.display = 'none'; } 1`);
    await sleep(400); await crop(`${l}/lvl2b`, 0, 4, 0, true);
    // category name on one line (it wraps in the app)
    await page('finance'); await ev(`document.querySelectorAll('.fm-cat').forEach(e => e.style.gridTemplateColumns = '22px minmax(80px,190px) 1fr 80px'); 1`); await ev(`{ const cs = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')); let n = cs[1]; while (n.parentElement !== cs[0].parentElement) n = n.parentElement; for (let m = n.nextElementSibling; m && !m.contains(cs[2]); m = m.nextElementSibling) m.style.display = 'none'; } 1`), await sleep(300);
    await crop(`${l}/lvl3`, 0, 4, 0, true, 860);   // total, quick add, where the money goes and recent operations; min 860 keeps the month summary on one line
    await ev(`${CAP_UP} UI.fin = 'capital'; UI.fx = {...(UI.fx || {}), cdyn: 1}; 1`); await page('finance'); await ev(`{   // total, where the money is, goals and the month chart: the whole Capital tab without the view switch
      const all = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')), a = all[0], b = all[1]; let p = b; while (!p.parentElement.contains(a)) p = p.parentElement; let q = a; while (q.parentElement !== p.parentElement) q = q.parentElement;
      for (let n = q.nextElementSibling; n && n !== p; n = n.nextElementSibling) n.style.display = 'none'; } 1`); await sleep(300); await crop(`${l}/lvl3b`, 0, 4, 0, true);
    // Assets (crypto portfolio) is not shown on the site: LVL 3 is about the budget (owner decision)
    await ev(`document.getElementById('page').style.maxWidth = ''; 1`);
    await ev(`UI.fin = 'budget'; 1`);
    await shotLvl4(l);
    await cmd('Emulation.setDeviceMetricsOverride', {width: W, height: H, deviceScaleFactor: 1, mobile: false});
  }
  if (only === 'lvl4') for (const l of CL) { await setup(l); await shotLvl4(l); }
  // phone: the app switches to the mobile layout by UA (js/mobile.js IS_PHONE)
  if (only === 'phone') {
    const PW = 412, PH = 892;
    await cmd('Emulation.setUserAgentOverride', {userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'});
    await cmd('Emulation.setDeviceMetricsOverride', {width: PW, height: PH, deviceScaleFactor: 2, mobile: true});
    for (const l of CL) {
      await setup(l);
      // LuAndroid: the APK has voice input, so the round button shows the mic on an empty field (bars: the theme hook calls it)
      await ev(`window.LuAndroid = {bars() {}}; { const k = keyOf(new Date()); S.health.days[k] = {...S.health.days[k], bed: '22:55', wake: '07:05', water: 6, coffee: 2, mood: 4, en: 4, vit: S.health.vits.slice(0, 2).map(v => v.id), steps: 7500}; } S.fin.cats.forEach(c => { if (c.limit) c.limit = Math.round(c.limit * 1.15); }); ${CAP_UP}
        { const mon = mondayOf(keyOf(new Date())), seq = ['cardio', 'gym', 'cardio', 'home', 'walk', 'gym', 'walk'];
        S.sport.sessions.filter(x => x.d >= mon).sort((p, q) => p.d < q.d ? -1 : 1).forEach((x, i) => { x.type = seq[i % seq.length]; if (x.type === 'gym' || x.type === 'home') x.km = 0; });
        const ty = S.sport.types = S.sport.types || {}; [['cardio', '#2ee66b'], ['gym', '#f5a524'], ['walk', '#5ec8e0'], ['home', '#9d8cf2']].forEach(([k, c]) => ty[k] = {...ty[k], color: c}); } save(); 1`);
      const PFH = 665;
      // cut: bands of the full-length tab to hide; Sport keeps the training program, as LVL 2 on the PC
      for (const [name, p, pre, cut, screen] of [['m-home', 'home', '', [[245, 677]]], ['m-screen', 'home', '', [[245, 677]], true], ['m-health', 'health', '', [[0, 278]]],
        ['m-sport', 'sport', '', [[236, 398], [478, 672]]], ['m-fin', 'finance', `UI.fin = 'budget';`, [[372, 680]]], ['m-cap', 'finance', `UI.fin = 'capital';`, [[332, 447]]]]) {
        await ev(`${pre} 1`); await page(p);
        // window as tall as the tab: the app draws cards only inside the window, and the cut bands come from full-length shots of this layout
        const h = await ev(`{ let d = document.scrollingElement.scrollHeight - innerHeight; for (const e of document.querySelectorAll('*')) { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight - e.clientHeight > d) d = e.scrollHeight - e.clientHeight; } innerHeight + d }`);
        await cmd('Emulation.setDeviceMetricsOverride', {width: PW, height: Math.min(h, 6000), deviceScaleFactor: 2, mobile: true}); await sleep(900);
        if (!process.env.PHONE_LONG) {
          await freeze();
          // collect everything in the band first, then hide: otherwise lower blocks move up into the band and vanish too
          const left = await ev(`(() => { const odd = [], hide = [];
            const walk = (el, a, b) => { for (const c of [...el.children]) { const s = getComputedStyle(c); if (s.position === 'fixed' || s.display === 'none' || !c.getClientRects().length) continue;
              const r = c.getBoundingClientRect(), t = r.top + scrollY, d = r.bottom + scrollY; if (d <= a + 1 || t >= b - 1) continue;
              if (t >= a - 2 && d <= b + 2) hide.push(c); else if (c.children.length) walk(c, a, b); else odd.push(c.className || c.tagName); } };
            for (const [a, b] of ${JSON.stringify(cut)}) walk(document.querySelector('#page'), a, b); hide.forEach(c => c.style.display = 'none'); return odd.join(', '); })()`);
          if (left) console.log('  ' + name + ': не вмістилось у смугу —', left);
          // m-screen: a whole phone screen with the tab bar, for the phone frame on the Android landing
          if (screen) await cmd('Emulation.setDeviceMetricsOverride', {width: PW, height: PH, deviceScaleFactor: 2, mobile: true});
          await sleep(screen ? 1200 : 400);
          const {result} = await cmd('Page.captureScreenshot', {format: 'webp', quality: 86, clip: {x: 0, y: 0, width: PW, height: screen ? PH : PFH, scale: 1}});
          fs.writeFileSync(path.join(IMG, l, name + '.webp'), Buffer.from(result.data, 'base64')); console.log(`img/${l}/${name}.webp`);
          await cmd('Emulation.setDeviceMetricsOverride', {width: PW, height: PH, deviceScaleFactor: 2, mobile: true});
          continue;
        }
        await freeze();
        const {result} = await cmd('Page.captureScreenshot', {format: 'webp', quality: 86}); fs.mkdirSync(path.join(process.env.PHONE_LONG, l), {recursive: true});
        fs.writeFileSync(path.join(process.env.PHONE_LONG, l, name + '.webp'), Buffer.from(result.data, 'base64')); console.log(l + '/' + name + ' ' + h + 'px');
        await cmd('Emulation.setDeviceMetricsOverride', {width: PW, height: PH, deviceScaleFactor: 2, mobile: true});
      }
    }
  }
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

  if (!only || only === 'packs') for (const l of CL) {
    await setup(l);
    for (const [id, k] of Object.entries(PACK_APP)) {
      await ev(`S.habits = []; hideModal(); hpOpen(); UI.hp.tab = 'sets'; hpSetTog(UI.hp.sel, UI.hp.sets, '${k}', hpKeyHave); hpDraw();
        // no empty space under the cards and no cut tab on the right
        { const ls = document.querySelector('.hp-list'); ls.style.height = ls.style.minHeight = 'auto'; ls.style.maxHeight = 'none';
        const tb = document.querySelector('.hp-tabs'), R = tb.getBoundingClientRect().right; [...tb.children].forEach(x => { if (x.getBoundingClientRect().right > R + 1) x.remove(); }); } 1`); await sleep(500);
      const r = await ev(`(() => { const b = document.querySelector('#modal .mbox').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`);
      const {result} = await cmd('Page.captureScreenshot', {format: 'webp', quality: 86, clip: {x: r[0], y: r[1], width: r[2], height: r[3], scale: 1.5}});
      fs.writeFileSync(path.join(IMG, l, `set-${id}.webp`), Buffer.from(result.data, 'base64')); console.log(`img/${l}/set-${id}.webp`);
    }
  }

  if (only === 'store') for (const l of CL) {
    await setup(l);
    await ev(`{ const k = keyOf(new Date()); S.health.days[k] = {...S.health.days[k], bed: '22:55', wake: '07:05', water: 6, coffee: 2, mood: 4, en: 4}; } S.fin.cats.forEach(c => { if (c.limit) c.limit = Math.round(c.limit * 1.15); }); ${CAP_UP}
      { const mon = mondayOf(keyOf(new Date())), seq = ['cardio', 'gym', 'cardio', 'home', 'walk', 'gym', 'walk'];   // varied workout types, as in LVL 2
      S.sport.sessions.filter(x => x.d >= mon).sort((p, q) => p.d < q.d ? -1 : 1).forEach((x, i) => { x.type = seq[i % seq.length]; if (x.type === 'gym' || x.type === 'home') x.km = 0; });
      const ty = S.sport.types = S.sport.types || {}; [['cardio', '#2ee66b'], ['gym', '#f5a524'], ['walk', '#5ec8e0'], ['home', '#9d8cf2']].forEach(([k, c]) => ty[k] = {...ty[k], color: c}); } save(); 1`);
    const dir = path.join(SITE, 'tools/store', l); fs.mkdirSync(dir, {recursive: true});
    // no English shots: demo phrase translations are in Cyrillic
    for (const [i, p] of ['home', 'habits', 'finance', 'sport', 'health', ...(l === 'en' ? [] : ['spanish'])].entries()) {
      await page(p); const {result} = await cmd('Page.captureScreenshot', {format: 'png'});
      fs.writeFileSync(path.join(dir, `${i + 1}-${p}.png`), Buffer.from(result.data, 'base64')); console.log(`tools/store/${l}/${i + 1}-${p}.png`);
    }
  }
  if (!only || only === 'game') for (const l of CL) {
    await setup(l);
    // Keep the habit: removing it drops the streak (days with at least half the habits) from 36 to 16-30, out of line with the other shots
    await ev(`{ const tk = keyOf(new Date()); S.habits.forEach((h, i) => { if (![5, 6, 7].includes(i)) S.checks[tk][h.id] = 1; else delete S.checks[tk][h.id]; }); } UI.tdKeep = {}; [0, 1, 2, 5, 6, 7].forEach(i => UI.tdKeep[S.habits[i].id] = 1); window.tdKeepOff = () => {};   // ticked habits stay in the list instead of collapsing into Done mid-clip
      S.rw = {...(S.rw || {}), live: 'levelup'}; { const rw = rwSet; window.rwSet = () => new Set([...rw(), 'bglive']); }   // the live background unlocks at a higher level; the demo forces it
      TEXT_Z.l = 1.2; S.textSize = 'l'; S.cardStyle = 'glass';   // larger text so +XP and the bar read; glass cards show the live background
      { const xi = xpInfo(); S.xpKeep = (+S.xpKeep || 0) + 50 + 59 - xi.xp; }   // level 2 at 59/65 XP so the bar visibly fills; closing the day reaches level 3
      // the larger text narrows the header below the app's 700px break and the ring drops under the text; keep the one-row header of a full-screen window
      document.head.insertAdjacentHTML('beforeend', '<style>.hero-q{grid-template-columns:minmax(0,1fr) auto auto!important;grid-template-areas:"txt rings side"!important}</style>');
      save(); document.documentElement.classList.remove('noxp'); UI.page = 'home'; render({nav: true}); window.scrollTo(0, 0); 1`);
    await sleep(3500);
    const target = () => ev(`(() => { const r = [...document.querySelectorAll('#page .tdw [data-act="toggle"]')].find(x => !x.classList.contains('on')).getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2]; })()`);
    // even sizes for H.264
    const [x, y, w, h] = await ev(`(() => { const all = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')), c = all.slice(0, 5).map(e => e.getBoundingClientRect());
      all.slice(5).forEach(e => e.style.visibility = 'hidden');   // keep the next row from peeking in at the bottom
      const x = Math.min(...c.map(r => r.left)) - 16, y = Math.max(0, Math.min(...c.map(r => r.top)) - 16), w = Math.max(...c.map(r => r.right)) + 16 - x, h = Math.max(...c.map(r => r.bottom)) + 16 - y;
      return [x, y, w, h].map(v => Math.round(v / 2) * 2); })()`);
    // the app centers the banner in the window, the frame shows only part of it: center on the frame
    await ev(`{ const z = typeof zoomF === 'function' ? zoomF() : 1; document.head.insertAdjacentHTML('beforeend', '<style>.fx-banner{left:' + (${x + w / 2} / z) + 'px!important;top:' + (${y + h / 2} / z) + 'px!important}</style>'); } 1`);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lvl-game-')), frames = [];
    on['Page.screencastFrame'] = p => { const f = path.join(dir, `f${String(frames.length).padStart(4, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(p.data, 'base64')); frames.push({f, t: p.metadata.timestamp}); cmd('Page.screencastFrameAck', {sessionId: p.sessionId}); };
    await cmd('Page.startScreencast', {format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1});
    await sleep(1200);
    const t0 = frames.at(-1)?.t ?? 0;
    for (let k = 0; k < 3; k++) {
      const [cx, cy] = await target();
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', {type, x: cx, y: cy, button: 'left', clickCount: 1});
      await cmd('Input.dispatchMouseEvent', {type: 'mouseMoved', x: W - 4, y: H - 4});   // cursor out of the frame: no 'Show done' tooltip
      await sleep(k < 2 ? 1400 : 6000);
    }
    await cmd('Page.stopScreencast'); delete on['Page.screencastFrame'];
    const list = frames.map((x, i) => `file '${x.f.replace(/\\/g, '/')}'\nduration ${((frames[i + 1]?.t ?? x.t + 0.04) - x.t).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1).f.replace(/\\/g, '/')}'\n`;
    fs.writeFileSync(path.join(dir, 'list.txt'), list);
    const out = path.join(IMG, l, 'game.mp4'), start = frames[0].t;
    execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-fps_mode', 'cfr', '-r', '30', '-an', '-vf', `crop=${w}:${h}:${x}:${y}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', out]);
    // poster is a calm frame before the first check (a frame with +XP in flight looked like mid-animation)
    execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', Math.max(0, t0 - start - 0.1).toFixed(2), '-i', out, '-frames:v', '1', '-q:v', '3', path.join(IMG, l, 'game.jpg')]);
    console.log(`img/${l}/game.mp4 (${frames.length} кадрів, ${w}×${h})`);
    fs.rmSync(dir, {recursive: true, force: true});
  }

  if (!only || only === 'themes') for (const l of CL) {
    // 'Own style' badge granted in advance, otherwise a banner pops up on theme change
    await setup(l);
    await ev(`S.rw = {...(S.rw || {}), fx: {}}; S.ach = S.ach || {}; S.ach.got = {...S.ach.got, aTheme: keyOf(new Date())}; { const rw = rwSet; window.rwSet = () => new Set([...rw(), 'bglive', 'bg:stars']); } S.cardStyle = 'glass'; TEXT_Z.l = 1.2; S.textSize = 'l'; save(); 1`);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lvl-th-')), frames = [], marks = [];
    on['Page.screencastFrame'] = p => { const f = path.join(dir, `f${String(frames.length).padStart(4, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(p.data, 'base64')); frames.push({f, t: p.metadata.timestamp}); cmd('Page.screencastFrameAck', {sessionId: p.sessionId}); };
    await cmd('Page.startScreencast', {format: 'jpeg', quality: 90, maxWidth: W, maxHeight: H, everyNthFrame: 1});
    let box;
    for (const [i, th] of THEMES.entries()) {
      const [bg, col] = THEME_BG[th];
      await ev(`hideModal(); S.theme = '${th}'; applyTheme(); S.rw.live = '${bg}'; S.rw.fx['${bg}'] = {col: '${col}', den: 2, spd: 1.2}; UI.page = 'home'; render({nav: true}); window.scrollTo(0, 0); [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')).slice(5).forEach(e => e.style.visibility = 'hidden'); 1`);
      await sleep(i ? 120 : 2500);
      if (!i) box = await ev(`(() => { const c = [...document.querySelectorAll('#page .card')].filter(e => !e.parentElement.closest('.card')).slice(0, 5).map(e => e.getBoundingClientRect());
        let x = Math.min(...c.map(r => r.left)) - 16, y = Math.max(0, Math.min(...c.map(r => r.top)) - 16), w = Math.max(...c.map(r => r.right)) + 16 - x, h = Math.max(...c.map(r => r.bottom)) + 16 - y;
        if (w / h > ${R}) { const nh = w / ${R}; y = Math.max(0, y - (nh - h) / 2); h = nh; } else { const nw = h * ${R}; x = Math.max(0, x - (nw - w) / 2); w = nw; }   // pad to ratio R evenly on both sides
        return [x, y, w, h].map(v => Math.round(v / 2) * 2); })()`);
      marks.push(frames.at(-1).t);
      await sleep((THEME_SEC + THEME_FADE + 0.4) * 1000);   // transition margin; the first 0.25 s after a switch (repaint) are not used
    }
    await cmd('Page.stopScreencast'); delete on['Page.screencastFrame'];
    const list = frames.map((x, i) => `file '${x.f.replace(/\\/g, '/')}'\nduration ${((frames[i + 1]?.t ?? x.t + 0.04) - x.t).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1).f.replace(/\\/g, '/')}'\n`;
    fs.writeFileSync(path.join(dir, 'list.txt'), list);
    // 1) one continuous recording -> raw.mp4; 2) a piece per theme plus the first again at the end, joined with xfade;
    // 3) trimmed so the last frame equals the first: a seamless loop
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
