import {spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {SCHEMA, COLUMNS, DUPLICATE} from './schema.mjs';

const DIR = import.meta.dirname, CFG = path.join(os.homedir(), '.tauri', 'feedback.json'), DB = 'levelup-counter';
// Deploy replaces all counter code: from a side branch it wipes changes made on main.
// So: main only, with no uncommitted changes in tools/counter.
const git = a => { const r = spawnSync('git', a, {cwd: DIR, encoding: 'utf8'}); if (r.status !== 0) throw new Error('git не запустився: ' + (r.error?.message || r.stderr)); return r.stdout.trim(); };
if (git(['branch', '--show-current']) !== 'main') throw new Error('лічильник розгортається лише з гілки main — спершу злийте правки в main');
if (git(['status', '--porcelain', '--', '.'])) throw new Error('у tools/counter є незбережені зміни — спершу закомітьте їх у main');
const cfg = JSON.parse(fs.readFileSync(CFG, 'utf8'));
if (!cfg.token || !cfg.chat) throw new Error('feedback.json: немає token або chat');
if (!cfg.reportKey) { cfg.reportKey = crypto.randomBytes(16).toString('hex'); fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2)); }

// pinned wrangler from this folder, run through node without a shell, so SQL and secrets are never parsed by cmd
const WRANGLER = path.join(DIR, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
if (!fs.existsSync(WRANGLER) && spawnSync('npm', ['ci', '--no-audit', '--no-fund'], {cwd: DIR, stdio: 'inherit', shell: true}).status !== 0) throw new Error('npm ci не вдався');
const wrangler = (args, input) => spawnSync(process.execPath, [WRANGLER, ...args], {cwd: DIR, input, encoding: 'utf8'});
const run = (args, input) => {
  const r = wrangler(args, input);
  if (r.status !== 0) throw new Error(`wrangler ${args[0]}: ${(r.stderr || r.stdout || '').slice(-600)}`);
};

const sqlFile = path.join(os.tmpdir(), 'levelup-counter-schema.sql');
fs.writeFileSync(sqlFile, SCHEMA.map(s => s + ';').join('\n'));
try { run(['d1', 'execute', DB, '--remote', '-y', '--file', sqlFile]); } finally { fs.rmSync(sqlFile, {force: true}); }
for (const sql of COLUMNS) {
  const r = wrangler(['d1', 'execute', DB, '--remote', '-y', '--command', sql]);
  if (r.status !== 0 && !DUPLICATE.test(r.stderr + r.stdout)) throw new Error(`wrangler d1: ${(r.stderr || r.stdout).slice(-600)}`);
}
console.log('D1: схема актуальна');
run(['deploy']); console.log('лічильник розгорнуто');
for (const [k, v] of [['BOT_TOKEN', cfg.token], ['ADMIN_CHAT', String(cfg.chat)], ['REPORT_KEY', cfg.reportKey]]) { run(['secret', 'put', k], v); console.log('секрет', k, '— збережено'); }
const r = await fetch('https://dl.levelup-tracker.com/report', {headers: {'x-key': cfg.reportKey}});
console.log('пробний звіт у Telegram:', r.ok ? 'надіслано' : `помилка ${r.status}`);
