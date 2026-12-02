// Документи (про проєкт, умови, конфіденційність, контакти, «Що нового») — окрема сторінка на кожну мову,
// щоб пошуковик бачив українську й англійську версії: /about.html (ru), /uk/about.html, /en/about.html.
// Джерела — tools/docs/<назва>.html: голова російською і три статті <article data-l="…" data-desc="опис для пошуку">.
// Правити тексти там, потім `node tools/pages.mjs` (його викликають і news.mjs / changes.mjs).
import fs from 'node:fs';
import path from 'node:path';

export const DOC_NAMES = ['about', 'terms', 'privacy', 'contact', 'news', 'delete-data'];   // delete-data — для Google Play: як видалити дані
const URL0 = 'https://levelup-tracker.com', HOME = {ru: '/', uk: '/uk/', en: '/en/'}, LOCALE = {ru: 'ru_RU', uk: 'uk_UA', en: 'en_US'};
export const docUrl = (l, d) => HOME[l] + d + '.html';
const esc = v => String(v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

export function buildDocs(site, names = DOC_NAMES) {
  for (const d of names) {
    const src = fs.readFileSync(path.join(site, 'tools', 'docs', d + '.html'), 'utf8').replace(/\r\n/g, '\n');
    const arts = {};
    for (const m of src.matchAll(/\n?<article data-l="(\w+)" data-desc="([^"]*)">[\s\S]*?<\/article>\n?/g)) arts[m[1]] = {all: m[0], desc: m[2]};
    if (Object.keys(arts).sort().join() !== 'en,ru,uk') throw new Error(`tools/docs/${d}.html: потрібні три статті з data-desc (ru, uk, en)`);
    for (const l of Object.keys(HOME)) {
      const h1 = (arts[l].all.match(/<h1>([^<]*)<\/h1>/) || [])[1];
      if (!h1) throw new Error(`${d}.html (${l}): немає <h1>`);
      // ru — заголовок із джерела, інші мови — «<h1> — LEVEL UP»
      const title = l === 'ru' ? src.match(/<title>([^<]*)<\/title>/)[1] : `${h1} — LEVEL UP`, desc = arts[l].desc, url = URL0 + docUrl(l, d);
      const head = [`<link rel="canonical" href="${url}">`,
        ...Object.keys(HOME).map(k => `<link rel="alternate" hreflang="${k}" href="${URL0 + docUrl(k, d)}">`),
        `<link rel="alternate" hreflang="x-default" href="${URL0 + docUrl('en', d)}">`,
        `<meta property="og:type" content="website">`, `<meta property="og:locale" content="${LOCALE[l]}">`, `<meta property="og:site_name" content="LEVEL UP">`,
        `<meta property="og:title" content="${title}">`, `<meta property="og:description" content="${esc(desc)}">`, `<meta property="og:url" content="${url}">`,
        `<meta property="og:image" content="${URL0}/img/og.png?v=3">`, `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`,
        `<meta name="twitter:card" content="summary_large_image">`].join('\n');
      let s = src;
      for (const k of Object.keys(arts)) if (k !== l) s = s.replace(arts[k].all, '\n');
      s = s.replace(arts[l].all, m => m.replace(/<article data-l="(\w+)" data-desc="[^"]*">/, '<article data-l="$1" class="on">'))
        .replace(/<html lang="[^"]*">/, `<html lang="${l}">`)
        .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
        .replace(/(<meta name="description" content=")[^"]*/, (m, a) => a + esc(desc))
        .replace(/<link rel="canonical"[^\n]*/, () => head)
        .replace(/(href|src)="(img\/|docs\.)/g, '$1="/$2')   // шляхи від кореня: сторінка лежить і в /uk/, /en/
        .replace(/href="\.\/"/g, `href="${HOME[l]}"`)
        .replace(/href="(\w+)\.html"/g, (m, f) => DOC_NAMES.includes(f) ? `href="${docUrl(l, f)}"` : m)
        .replace(/\n{3,}/g, '\n\n');
      const out = path.join(site, docUrl(l, d));
      fs.mkdirSync(path.dirname(out), {recursive: true});
      fs.writeFileSync(out, s);
    }
  }
}
