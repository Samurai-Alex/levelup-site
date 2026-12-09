import fs from 'node:fs';
import path from 'node:path';
import {ORIGIN, HOME, LANGS, LOCALE, DOC_NAMES, docUrl, esc, ANALYTICS, OG_IMAGE, fileVer, docHeader, docFooter, swap} from './site.mjs';

export function buildDocs(site, names = DOC_NAMES) {
  const css = `/docs.css?v=${fileVer('docs.css')}`, js = `/docs.js?v=${fileVer('docs.js')}`, og = OG_IMAGE();
  for (const d of names) {
    const src = fs.readFileSync(path.join(site, 'tools', 'docs', d + '.html'), 'utf8');
    const arts = {};
    for (const m of src.matchAll(/\n?<article data-l="(\w+)" data-desc="([^"]*)">[\s\S]*?<\/article>\n?/g)) arts[m[1]] = {all: m[0], desc: m[2]};
    if (Object.keys(arts).sort().join() !== [...LANGS].sort().join()) throw new Error(`tools/docs/${d}.html: потрібні статті з data-desc для ${LANGS}`);
    for (const l of LANGS) {
      const h1 = (arts[l].all.match(/<h1>([^<]*)<\/h1>/) || [])[1];
      if (!h1) throw new Error(`${d}.html (${l}): немає <h1>`);
      const title = l === 'ru' ? src.match(/<title>([^<]*)<\/title>/)[1] : `${h1} — LEVEL UP`, desc = arts[l].desc, url = ORIGIN + docUrl(l, d);
      const head = [`<link rel="canonical" href="${url}">`,
        ...LANGS.map(k => `<link rel="alternate" hreflang="${k}" href="${ORIGIN + docUrl(k, d)}">`),
        `<link rel="alternate" hreflang="x-default" href="${ORIGIN + docUrl('en', d)}">`,
        `<meta property="og:type" content="website">`, `<meta property="og:locale" content="${LOCALE[l]}">`, `<meta property="og:site_name" content="LEVEL UP">`,
        `<meta property="og:title" content="${title}">`, `<meta property="og:description" content="${esc(desc)}">`, `<meta property="og:url" content="${url}">`,
        `<meta property="og:image" content="${og}">`, `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`,
        `<meta name="twitter:card" content="summary_large_image">`].join('\n');
      let s = src;
      for (const k of LANGS) if (k !== l) s = swap(s, arts[k].all, '\n');
      s = swap(s, arts[l].all, m => m.replace(/<article data-l="(\w+)" data-desc="[^"]*">/, '<article data-l="$1" class="on">'));
      s = swap(s, /<html lang="[^"]*">/, `<html lang="${l}">`);
      s = swap(s, /<title>[^<]*<\/title>/, () => `<title>${title}</title>`);
      s = swap(s, /(<meta name="description" content=")[^"]*/, (m, a) => a + esc(desc));
      s = swap(s, /<link rel="canonical"[^\n]*/, () => head);
      s = swap(s, 'href="docs.css"', `href="${css}"`);
      s = swap(s, 'src="docs.js"', `src="${js}"`);
      s = swap(s, '</head>', ANALYTICS.head + '\n</head>');
      s = swap(s, '<body>\n', `<body>\n${docHeader(l, k => docUrl(k, d))}\n`);
      s = swap(s, '</main>\n', `</main>\n${docFooter(l, d)}\n`);
      s = swap(s, '</body>', ANALYTICS.body + '\n</body>');
      s = s.replace(/(href|src)="img\//g, '$1="/img/')   // root paths: the page also lives in /uk/ and /en/
        .replace(/href="\.\/"/g, `href="${HOME[l]}"`)
        .replace(/href="(\w+)\.html"/g, (m, f) => DOC_NAMES.includes(f) ? `href="${docUrl(l, f)}"` : m)
        .replace(/\n{3,}/g, '\n\n');
      const out = path.join(site, docUrl(l, d));
      fs.mkdirSync(path.dirname(out), {recursive: true});
      fs.writeFileSync(out, s);
    }
  }
}
