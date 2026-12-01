// «Що нового» (джерело tools/docs/news.html → /news.html, /uk/news.html, /en/news.html): список змін із changes.js пишеться прямо в HTML кожної мовної статті,
// щоб пошуковик бачив текст без JavaScript. Викликають tools/pages.mjs і tools/changes.mjs.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {buildDocs} from './docs.mjs';

const esc = s => String(s).replace(/[<>&]/g, c => ({'<': '&lt;', '>': '&gt;', '&': '&amp;'}[c]));

export function renderNews(site) {
  const ctx = {window: {}};
  vm.runInNewContext(fs.readFileSync(path.join(site, 'changes.js'), 'utf8'), ctx);
  const list = ctx.window.CHANGES || [];
  const f = path.join(site, 'tools', 'docs', 'news.html'), h = fs.readFileSync(f, 'utf8');
  const s = h.replace(/(<article data-l="(\w+)"[^>]*>[\s\S]*?<div class="nw">)[\s\S]*?(<\/div><p>)/g, (m, a, l, b) =>
    a + list.map(c => `<h2>v${esc(c.v)}</h2><ul>${(c[l] || c.en).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('') + b);
  if ((s.match(/<div class="nw"><h2>/g) || []).length !== 3) throw new Error('news.html: не заповнились три статті');
  if (s !== h) fs.writeFileSync(f, s);
  buildDocs(site, ['news']);
}
