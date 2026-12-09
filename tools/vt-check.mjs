// Проверка установщика LEVEL UP на VirusTotal (раз в день и после каждого релиза).
// node tools/vt-check.mjs  — берёт текущий установщик из релиза GitHub, при необходимости загружает его на VT
// или просит пересканировать (если последний скан старше суток), печатает итог и пишет .claude/vt-state.json.
// Ключ — пользовательская переменная Windows VT_API_KEY; в вывод и файлы не попадает.
import {execSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SITE = path.resolve(import.meta.dirname, '..');
const STATE = path.join(SITE, '.claude', 'vt-state.json');
const REPO = 'Samurai-Alex/habit-tracker-updates', TAG = 'levelup', FILE = 'Level-Up-setup.exe';
const VT = 'https://www.virustotal.com/api/v3';

const key = process.env.VT_API_KEY?.length === 64 ? process.env.VT_API_KEY
  : execSync(`powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('VT_API_KEY','User')"`).toString().trim();
if (key.length !== 64) { console.log('ОШИБКА: VT_API_KEY не найден или неверной длины'); process.exit(2); }
const vt = (p, o = {}) => fetch(VT + p, {...o, headers: {'x-apikey': key, ...o.headers}});
const wait = ms => new Promise(r => setTimeout(r, ms));

const rel = JSON.parse(execSync(`gh api repos/${REPO}/releases/tags/${TAG}`).toString());
const asset = rel.assets.find(a => a.name === FILE);
const hash = asset.digest.replace('sha256:', '');
let version = '?';
try { version = (await (await fetch(`https://github.com/${REPO}/releases/download/${TAG}/latest.json`)).json()).version; } catch {}

const old = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
const st = old.hash === hash ? old : {hash, version, firstSeen: new Date().toISOString(), complained: {}};

let r = await vt(`/files/${hash}`);
if (r.status === 404) {
  // На VT файла нет — загружаем сами
  const bin = await (await fetch(asset.browser_download_url)).arrayBuffer();
  const fd = new FormData(); fd.append('file', new Blob([bin]), FILE);
  const up = await vt('/files', {method: 'POST', body: fd});
  console.log('Загружен на VT:', up.status);
  await wait(90000);
  r = await vt(`/files/${hash}`);
}
let a = (await r.json()).data?.attributes;
const age = a ? (Date.now() / 1000 - a.last_analysis_date) / 3600 : 0;
if (a && age > 20) {
  // Скан старше суток — пересканировать, чтобы увидеть снятые жалобами срабатывания
  // (карточка файла обновляется с задержкой, поэтому итог берём из самого анализа)
  const an = await (await vt(`/files/${hash}/analyse`, {method: 'POST'})).json();
  if (!an.data?.id) console.log('Пересканировать не удалось:', JSON.stringify(an.error || an));
  else for (let i = 0; i < 20; i++) {
    await wait(30000);
    // ответ без data (лимит запросов, сбой сети) не должен ронять скрипт — ждём следующий круг
    let s; try { s = (await (await vt(`/analyses/${an.data.id}`)).json()).data?.attributes; } catch {}
    if (s?.status === 'completed') { a = {last_analysis_date: s.date, last_analysis_stats: s.stats, last_analysis_results: s.results}; break; }
  }
}
const stats = a.last_analysis_stats;
const flagged = Object.fromEntries(Object.entries(a.last_analysis_results)
  .filter(([, v]) => v.category === 'malicious' || v.category === 'suspicious').map(([k, v]) => [k, v.result || v.category]));
Object.assign(st, {version, checked: new Date().toISOString(), scanned: new Date(a.last_analysis_date * 1000).toISOString(),
  stats: {malicious: stats.malicious, suspicious: stats.suspicious, undetected: stats.undetected}, flagged,
  clean: !Object.keys(flagged).length, report: `https://www.virustotal.com/gui/file/${hash}`});
fs.mkdirSync(path.dirname(STATE), {recursive: true});
fs.writeFileSync(STATE, JSON.stringify(st, null, 2));

console.log(`LEVEL UP ${version}  sha256 ${hash}`);
console.log(`Скан: ${st.scanned}  вредоносно ${stats.malicious}, подозрительно ${stats.suspicious}, чисто ${stats.undetected}`);
console.log(st.clean ? 'ИТОГ: ЧИСТО' : 'ИТОГ: ЕСТЬ СРАБАТЫВАНИЯ');
for (const [k, v] of Object.entries(flagged)) console.log(`  ${k}: ${v}${st.complained[k] ? `  (жалоба отправлена ${st.complained[k]})` : '  (ЖАЛОБЫ НЕТ)'}`);
console.log(st.report);
