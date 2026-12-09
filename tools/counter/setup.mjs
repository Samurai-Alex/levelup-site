import {spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {SCHEMA} from './schema.mjs';

const DIR = import.meta.dirname, CFG = path.join(os.homedir(), '.tauri', 'feedback.json');
// Deploy replaces all counter code: from a side branch it wipes changes made on main.
// So: main only, with no uncommitted changes in tools/counter.
const git = a => spawnSync('git', a, {cwd: DIR, encoding: 'utf8'}).stdout.trim();
if (git(['branch', '--show-current']) !== 'main') throw new Error('лічильник розгортається лише з гілки main — спершу злийте правки в main');
if (git(['status', '--porcelain', '--', '.'])) throw new Error('у tools/counter є незбережені зміни — спершу закомітьте їх у main');
const cfg = JSON.parse(fs.readFileSync(CFG, 'utf8'));
if (!cfg.token || !cfg.chat) throw new Error('feedback.json: немає token або chat');
if (!cfg.reportKey) { cfg.reportKey = crypto.randomBytes(16).toString('hex'); fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2)); }
// wrangler from levelup-bot: npx refetches it every time and breaks on the npm cache
const BOTW = path.resolve(DIR, '../../../levelup-bot/node_modules/.bin/wrangler.cmd'), W = fs.existsSync(BOTW) ? `"${BOTW}"` : 'npx wrangler';
const run = (args, input) => {
  const r = spawnSync(W, args, {cwd: DIR, input, encoding: 'utf8', shell: true});
  if (r.status !== 0) throw new Error(`wrangler ${args[0]}: ${(r.stderr || r.stdout || '').slice(-600)}`);
  return r.stdout + r.stderr;
};

for (const sql of SCHEMA) run(['d1', 'execute', 'levelup-counter', '--remote', '--command', `"${sql}"`]);
console.log('D1: таблиці c, ev, rv, act і st є');
run(['deploy']); console.log('лічильник розгорнуто');
for (const [k, v] of [['BOT_TOKEN', cfg.token], ['ADMIN_CHAT', String(cfg.chat)], ['REPORT_KEY', cfg.reportKey]]) { run(['secret', 'put', k], v); console.log('секрет', k, '— збережено'); }
const r = await fetch(`https://dl.levelup-tracker.com/report?key=${cfg.reportKey}`);
console.log('пробний звіт у Telegram:', r.ok ? 'надіслано' : `помилка ${r.status}`);
