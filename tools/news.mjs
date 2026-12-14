import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {buildDocs} from './docs.mjs';
import {esc, LANGS} from './site.mjs';

export function readChanges(site) {
  const f = path.join(site, 'changes.js');
  if (!fs.existsSync(f)) return [];
  const ctx = {window: {}};
  vm.runInNewContext(fs.readFileSync(f, 'utf8'), ctx);
  return ctx.window.CHANGES || [];
}

const vNum = v => v.split('.').reduce((n, x) => n * 1000 + +x, 0);

// The app ships only the versions an install can show, so older ones live on here.
export const mergeChanges = (prev, fresh, n = 3) =>
  [...fresh, ...prev.filter(p => !fresh.some(f => f.v === p.v))].sort((a, b) => vNum(b.v) - vNum(a.v)).slice(0, n);

export function renderNews(site) {
  const list = readChanges(site);
  const f = path.join(site, 'tools', 'docs', 'news.html'), h = fs.readFileSync(f, 'utf8');
  const s = h.replace(/(<article data-l="(\w+)"[^>]*>[\s\S]*?<div class="nw">)[\s\S]*?(<\/div><p>)/g, (m, a, l, b) =>
    a + list.map(c => `<h2>v${esc(c.v)}</h2><ul>${(c[l] || c.en).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('') + b);
  if ((s.match(/<div class="nw"><h2>/g) || []).length !== LANGS.length) throw new Error('news.html: not every language article was filled');
  if (s !== h) fs.writeFileSync(f, s);
  buildDocs(site, ['news']);
}
