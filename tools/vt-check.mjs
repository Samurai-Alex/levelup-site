// The key is the Windows user variable VT_API_KEY; it never goes to output or files.
import {execSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {gateSnapshot, gateDiff} from './vt-gate.mjs';

const SITE = path.resolve(import.meta.dirname, '..');
const STATE = path.join(SITE, '.claude', 'vt-state.json');
const GATE = process.argv.includes('--gate') && path.join(SITE, '.claude', 'vt-gate.json');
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

const card = async () => { try { return (await (await vt(`/files/${hash}`)).json()).data?.attributes; } catch {} };
let a = await card();
if (!a) {
  const bin = await (await fetch(asset.browser_download_url)).arrayBuffer();
  const fd = new FormData(); fd.append('file', new Blob([bin]), FILE);
  const up = await vt('/files', {method: 'POST', body: fd});
  console.log('Загружен на VT:', up.status);
  // a fresh upload takes minutes to analyse; the card has no date until then
  for (let i = 0; i < 20 && !a?.last_analysis_date; i++) { await wait(30000); a = await card(); }
}
if (!a?.last_analysis_date) { console.log(GATE ? 'CHANGED: new upload still queued on VT' : 'Файл ещё в очереди на VirusTotal, повтори проверку позже'); process.exit(0); }
if ((Date.now() / 1000 - a.last_analysis_date) / 3600 > 20) {
  // older than a day: rescan to see detections removed after false-positive reports
  // (the file card updates with a delay, so the verdict comes from the analysis itself)
  const an = await (await vt(`/files/${hash}/analyse`, {method: 'POST'})).json();
  if (!an.data?.id) console.log('Пересканировать не удалось:', JSON.stringify(an.error || an));
  else for (let i = 0; i < 20; i++) {
    await wait(30000);
    // a reply without data (rate limit, network) must not crash the script: retry next round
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

if (GATE) {
  const diff = gateDiff(fs.existsSync(GATE) ? JSON.parse(fs.readFileSync(GATE, 'utf8')) : undefined, st);
  fs.writeFileSync(GATE, JSON.stringify(gateSnapshot(st)));
  console.log(diff ? 'CHANGED: ' + diff : 'UNCHANGED');
  process.exit(0);
}

console.log(`LEVEL UP ${version}  sha256 ${hash}`);
console.log(`Скан: ${st.scanned}  вредоносно ${stats.malicious}, подозрительно ${stats.suspicious}, чисто ${stats.undetected}`);
console.log(st.clean ? 'ИТОГ: ЧИСТО' : 'ИТОГ: ЕСТЬ СРАБАТЫВАНИЯ');
for (const [k, v] of Object.entries(flagged)) console.log(`  ${k}: ${v}${st.complained[k] ? `  (жалоба отправлена ${st.complained[k]})` : '  (ЖАЛОБЫ НЕТ)'}`);
console.log(st.report);
