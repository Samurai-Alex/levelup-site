// Портретні відео для мобільної головної сайту: game / themes у телефонному інтерфейсі програми (IS_PHONE за Android UA).
//   node tools/capture-video-m.mjs <папка app> [папка виходу, типово img] [game|themes|all] [ru,uk,en]
//   Програма — з git archive <гілка> app у тимчасову папку (робочу копію HabitTrackerApp не чіпаємо). Екран 412×892 CSS при DPR 1.75 → 720×1560.
//   Вихід: img/<мова>/game-m.mp4|jpg, themes-m.mp4|jpg
// Сценарій той самий, що в levelup-site/tools/capture.mjs (game — три галочки й новий рівень; themes — 5 тем по колу з напливом).
import {spawn, execFileSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const SITE = path.resolve(import.meta.dirname, '..');
const APP = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3] || path.join(SITE, 'img')), only = process.argv[4] === 'all' ? '' : process.argv[4] || '';
const LANGS = (process.argv[5] || 'ru,uk,en').split(',');
const FF = path.resolve(SITE, '../level-up-promo/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');   // ffmpeg з Remotion
const FFMPEG_FULL = 'ffmpeg';   // системний: потрібен xfade
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const THEMES = ['levelup', 'steel', 'nebula', 'champagne', 'gold'];
const THEME_BG = Object.fromEntries(THEMES.map(th => [th, ['levelup', th === 'levelup' ? '' : 'acc']]));
const THEME_SEC = 2.4, THEME_FADE = 0.6;
// екран телефона (CSS-пікселі) і щільність; вихідний розмір відео — OW×OH
const W = +(process.env.PW || 412), H = +(process.env.PH || 892), DPR = +(process.env.DPR || 1.75);
const OW = +(process.env.OW || 720), OH = +(process.env.OH || 1560);
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(OUT, {recursive: true});

const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json'};
const srv = http.createServer((q, s) => {
  const f = path.join(APP, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404).end(); return; }
  s.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'}).end(fs.readFileSync(f));
}).listen(0);
const URL_APP = `http://localhost:${srv.address().port}/`;

const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'lvl-phone-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9335', `--user-data-dir=${prof}`, '--lang=ru', `--window-size=${W},${H}`, '--hide-scrollbars', 'about:blank']);
let list; for (let i = 0; i < 60; i++) { try { list = await (await fetch('http://127.0.0.1:9335/json/list')).json(); if (list.find(x => x.type === 'page')) break; } catch { } await sleep(250); }
const ws = new WebSocket(list.find(x => x.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const wait = {}, on = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (wait[m.id]) { wait[m.id](m); delete wait[m.id]; } else if (on[m.method]) on[m.method](m.params); };
const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({id, method, params})); });
const ev = async expr => { const r = await cmd('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true}); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };

const CAP_UP = `{ const P = S.fin.cap.places[0], k = Object.keys(P.hist).sort().at(-1), td = keyOf(new Date()), d = capitalOn(shiftDays(td.slice(0, 7) + '-01', -1)) * 1.04 - capitalOn(td); if (d > 0) P.hist[k] += Math.ceil(d / 100) * 100; }`;
const RATES = `{ const r = {USD: 41.6, EUR: 48.3, RUB: 0.52, PLN: 11.4, GBP: 55.2}; for (let i = 0; i < 400; i++) S.fin.rates[shiftDays(keyOf(new Date()), -i)] = {...r}; }`;
const setup = async l => { await cmd('Page.navigate', {url: URL_APP}); await sleep(3500); await ev(`__seed(13); setLang('${l}'); S = demoState(); S.fin.rates = S.fin.rates || {}; ${RATES} ${CAP_UP} S.lang = LANG; UI.sofia = null; S.uiStyle = 'pill'; S.errReports = false; S.survey = {done: 1}; S.seenVersion = '9.9.9'; S.es.level0 = 'A1'; document.documentElement.classList.add('noxp'); S.lastBackupAt = Date.now(); { const tk = keyOf(new Date()); S.checks[tk] = {}; S.habits.forEach((h, i) => { if (![5, 6, 7].includes(i)) S.checks[tk][h.id] = 1; }); } UI.tdKeep = {}; S.habits.slice(0, 2).forEach(h => UI.tdKeep[h.id] = 1); S.rw = {...(S.rw || {}), live: 'levelup', fx: {levelup: {den: 2, spd: 1.2}}}; { const rw = rwSet; window.rwSet = () => new Set([...rw(), 'bglive', 'bg:stars']); } S.cardStyle = 'glass';
  { const p0 = pickSofia; pickSofia = () => { let h; for (let i = 0; i < 80; i++) { h = p0(); const tx = h.replace(/<[^>]+>/g, '').replace(/LEVEL UP/g, ''); if ((PHRASES()[sofiaLast] || [])[2] !== 'any' && (LANG === 'en' || !/[A-Za-z]{3,}/.test(tx))) break; } return h; }; }
  mbNavCard = () => '';   // картка «Відкрито: розділ» над «Сьогодні» — разова підказка, у відео ні до чого
  save(); hideModal(); UI.welcome = false; YD = buildYear(S.year); render({nav: true}); 1`); await sleep(1500); };

const record = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lvl-phone-')), frames = [];
  on['Page.screencastFrame'] = p => { const f = path.join(dir, `f${String(frames.length).padStart(4, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(p.data, 'base64')); frames.push({f, t: p.metadata.timestamp}); cmd('Page.screencastFrameAck', {sessionId: p.sessionId}); };
  return {dir, frames, start: () => cmd('Page.startScreencast', {format: 'jpeg', quality: 92, maxWidth: W * DPR, maxHeight: H * DPR, everyNthFrame: 1}),
    stop: async () => { await cmd('Page.stopScreencast'); delete on['Page.screencastFrame'];
      fs.writeFileSync(path.join(dir, 'list.txt'), frames.map((x, i) => `file '${x.f.replace(/\\/g, '/')}'\nduration ${((frames[i + 1]?.t ?? x.t + 0.04) - x.t).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1).f.replace(/\\/g, '/')}'\n`); }};
};
// -aspect OW:OH — квадратний піксель: 721×1561 → 720×1560 інакше дає SAR 1339:1338, і браузер бачить ширину 721 (у ffmpeg Remotion немає фільтра setsar)
const SCALE = `scale=${OW}:${OH}:flags=lanczos`;

try {
  await cmd('Emulation.setUserAgentOverride', {userAgent: UA, platform: 'Linux armv8l'});
  await cmd('Emulation.setDeviceMetricsOverride', {width: W, height: H, deviceScaleFactor: DPR, mobile: true});
  await cmd('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 5});
  await cmd('Page.enable');
  const [CY, CM] = (process.env.CAPTURE_MONTH || '2026-11').split('-').map(Number);
  await cmd('Page.addScriptToEvaluateOnNewDocument', {source: `(() => { const R = Date, n = new R(${CY}, ${CM - 1}, 1), d = new R(n.getFullYear(), n.getMonth(), 12); d.setDate(12 + (7 - d.getDay()) % 7); const off = new R(d.getFullYear(), d.getMonth(), d.getDate(), 10, 30) - R.now();
    let sd = 13; window.__seed = n => sd = n; Math.random = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.Date = class extends R { constructor(...a) { super(...(a.length ? a : [R.now() + off])); } static now() { return R.now() + off; } };
    addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>#toast,#fx-notes,.hwx-flup,.fx-banner,.fx-conf{display:none!important}html.noxp .fx-xp{display:none!important}</style>')); })()`});
  await cmd('Page.navigate', {url: URL_APP}); await sleep(3500);

  if (process.env.SHOT) { await setup(LANGS[0]); const {result} = await cmd('Page.captureScreenshot', {format: 'png'}); fs.writeFileSync(path.join(OUT, 'shot.png'), Buffer.from(result.data, 'base64')); console.log(await ev(`[document.documentElement.className, innerWidth, innerHeight, typeof IS_PHONE !== 'undefined' && IS_PHONE].join(' | ')`)); }

  if (!only || only === 'game') for (const l of LANGS) {
    await setup(l);
    await ev(`{ const tk = keyOf(new Date()); S.habits.forEach((h, i) => { if (![5, 6, 7].includes(i)) S.checks[tk][h.id] = 1; else delete S.checks[tk][h.id]; }); } UI.tdKeep = {}; [0, 1, 2, 5, 6, 7].forEach(i => UI.tdKeep[S.habits[i].id] = 1); window.tdKeepOff = () => {}; mbTdGo = () => {};   // на телефоні відмічені згортаються в «Зроблено N» своїм таймером (mobile.js) — у відео список лишається
      S.rw = {...(S.rw || {}), live: 'levelup'}; { const rw = rwSet; window.rwSet = () => new Set([...rw(), 'bglive']); }
      S.cardStyle = 'glass';
      { const xi = xpInfo(); S.xpKeep = (+S.xpKeep || 0) + 50 + 59 - xi.xp; }
      save(); document.documentElement.classList.remove('noxp'); UI.page = 'home'; render({nav: true}); window.scrollTo(0, 0); 1`);
    await sleep(3500);
    // невідмічена звичка в «Сьогодні»: якщо нижче екрана — прокручуємо, щоб і вона, і шкала рівня були видні
    const target = () => ev(`(() => { const b = [...document.querySelectorAll('#page .tdw [data-act="toggle"]')].find(x => !x.classList.contains('on')); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + Math.min(20, r.width / 2), r.top + r.height / 2]; })()`);
    const rec = record(); await rec.start(); await sleep(1200);
    const t0 = rec.frames.at(-1)?.t ?? 0;
    for (let k = 0; k < 3; k++) {
      const p = await target(); if (!p) { console.log('нема невідміченої звички'); break; }
      const [cx, cy] = p;
      await cmd('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: cx, y: cy}]});
      await cmd('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
      await sleep(k < 2 ? 1400 : 6000);
    }
    await rec.stop();
    const out = path.join(OUT, l, 'game-m.mp4'), start = rec.frames[0].t; fs.mkdirSync(path.dirname(out), {recursive: true});
    execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(rec.dir, 'list.txt'), '-fps_mode', 'cfr', '-r', '30', '-an', '-vf', SCALE, '-aspect', `${OW}:${OH}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', process.env.CRF_GAME || '24', '-preset', 'slow', '-movflags', '+faststart', out]);
    execFileSync(FF, ['-y', '-loglevel', 'error', '-ss', Math.max(0, t0 - start - 0.1).toFixed(2), '-i', out, '-frames:v', '1', '-q:v', '4', path.join(OUT, l, 'game-m.jpg')]);
    console.log(`${l}/game-m.mp4 (${rec.frames.length} кадрів, ${(fs.statSync(out).size / 1e6).toFixed(2)} МБ)`);
    fs.rmSync(rec.dir, {recursive: true, force: true});
  }

  if (!only || only === 'themes') for (const l of LANGS) {
    await setup(l);
    await ev(`S.rw = {...(S.rw || {}), fx: {}}; S.ach = S.ach || {}; S.ach.got = {...S.ach.got, aTheme: keyOf(new Date())}; { const rw = rwSet; window.rwSet = () => new Set([...rw(), 'bglive', 'bg:stars']); } S.cardStyle = 'glass'; save(); 1`);
    const rec = record(), marks = []; await rec.start();
    for (const [i, th] of THEMES.entries()) {
      const [bg, col] = THEME_BG[th];
      await ev(`hideModal(); S.theme = '${th}'; applyTheme(); S.rw.live = '${bg}'; S.rw.fx['${bg}'] = {col: '${col}', den: 2, spd: 1.2}; UI.page = 'home'; render({nav: true}); window.scrollTo(0, 0); 1`);
      await sleep(i ? 120 : 2500);
      marks.push(rec.frames.at(-1).t);
      await sleep((THEME_SEC + THEME_FADE + 0.4) * 1000);
    }
    await rec.stop();
    const raw = path.join(rec.dir, 'raw.mp4'), out = path.join(OUT, l, 'themes-m.mp4'), L = THEME_SEC + THEME_FADE, X = THEME_FADE; fs.mkdirSync(path.dirname(out), {recursive: true});
    execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(rec.dir, 'list.txt'), '-fps_mode', 'cfr', '-r', '30', '-an', '-vf', SCALE, '-aspect', `${OW}:${OH}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '14', '-preset', 'fast', raw]);
    const starts = [...marks, marks[0]].map(m => (m - rec.frames[0].t + 0.25).toFixed(3));
    const inputs = starts.flatMap(t => ['-ss', t, '-t', L.toFixed(3), '-i', raw]);
    let g = starts.map((t, i) => `[${i}:v]settb=AVTB,setpts=PTS-STARTPTS,fps=30[s${i}]`).join(';'), prev = 's0';
    for (let k = 1; k < starts.length; k++) { g += `;[${prev}][s${k}]xfade=transition=fade:duration=${X}:offset=${(k * THEME_SEC).toFixed(3)}[x${k}]`; prev = 'x' + k; }
    g += `;[${prev}]trim=start=${X}:end=${(X + THEMES.length * THEME_SEC).toFixed(3)},setpts=PTS-STARTPTS[v]`;
    execFileSync(FFMPEG_FULL, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', g, '-map', '[v]', '-an', '-aspect', `${OW}:${OH}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', process.env.CRF_THEMES || '27', '-preset', 'slow', '-movflags', '+faststart', out]);
    execFileSync(FF, ['-y', '-loglevel', 'error', '-ss', '0.3', '-i', out, '-frames:v', '1', '-q:v', '4', path.join(OUT, l, 'themes-m.jpg')]);
    console.log(`${l}/themes-m.mp4 (${(fs.statSync(out).size / 1e6).toFixed(2)} МБ)`);
    fs.rmSync(rec.dir, {recursive: true, force: true});
  }
} finally { ws.close(); chrome.kill(); srv.close(); try { fs.rmSync(prof, {recursive: true, force: true}); } catch {} }
