import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {LANDING, buildLanding} from './landing.mjs';
import {renderNews} from './news.mjs';
import {buildDocs} from './docs.mjs';
import {SITE, ORIGIN as URL0, HOME as PAGES, LOCALE, DOC_NAMES, DOC_T, FOOT_DOCS, docUrl, esc, syncAnalytics, OG_IMAGE, dirVer, THEME_VIDEO, swap} from './site.mjs';

const og = OG_IMAGE();
const src = [
  [/(<meta property="og:image" content=")[^"]*/, (m, a) => a + og],
  [/IMG_V = '[^']*'/, `IMG_V = '${dirVer('img')}'`],
  [/TH_SEC = [\d.]+, TH_FADE = [\d.]+;[^\n]*/, `TH_SEC = ${THEME_VIDEO.sec}, TH_FADE = ${THEME_VIDEO.fade};   // THEME_VIDEO in tools/site.mjs`],
].reduce((s, [re, to]) => swap(s, re, to), syncAnalytics(fs.readFileSync(path.join(SITE, 'index.html'), 'utf8')));
const test = path.join(SITE, 'test.html'), testSrc = fs.readFileSync(test, 'utf8'), testOut = syncAnalytics(testSrc);
if (testOut !== testSrc) fs.writeFileSync(test, testOut);
const lit = src.match(/\nconst L = (\{[\s\S]*?\}\});\n/);
if (!lit) throw new Error('не знайшов const L = {...}; в index.html');
const L = new Function(`return ${lit[1]}`)();

const keys = Object.keys(L.ru);
for (const l of Object.keys(PAGES)) { const miss = keys.filter(k => !(k in L[l])).concat(Object.keys(L[l]).filter(k => !(k in L.ru))); if (miss.length) throw new Error(`${l}: розходяться ключі ${miss.join(', ')}`); }
const used = [...src.matchAll(/data-i="([^"]+)"/g)].map(m => m[1]).filter(k => !(k in L.ru));
if (used.length) throw new Error('немає в L: ' + [...new Set(used)].join(', '));

const ldJson = (l, p, T) => JSON.stringify([
  {'@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'LEVEL UP', alternateName: 'LEVEL UP Tracker', operatingSystem: 'Windows 10, Windows 11, Android 7.0+', applicationCategory: 'LifestyleApplication', description: T.mD, url: URL0 + p, inLanguage: l, image: og, offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'}},
  {'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: Object.keys(T).filter(k => /^a\d+$/.test(k)).map(k => ({'@type': 'Question', name: T[k], acceptedAnswer: {'@type': 'Answer', text: T[k + 'd']}}))},
]).replace(/</g, '\\u003c');
const alt = Object.entries(PAGES).map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${URL0}${p}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${URL0}/en/">`;
for (const [l, p] of Object.entries(PAGES)) {
  const T = L[l];
  let s = src
    .replace(/(<(\w+)\b[^>]*\bdata-i="([^"]+)"[^>]*>)[\s\S]*?(<\/\2>)/g, (m, open, tag, k, close) => open + (/\bdata-html\b/.test(open) ? T[k] : esc(T[k])) + close)
    .replace(/(<img\b[^>]*?\balt=")[^"]*("[^>]*\bdata-alt="([^"]+)")/g, (m, a, b, k) => a + esc(T[k]) + b)
    .replace(/<html lang="[^"]*">/, `<html lang="${l}">`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(T.mT)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (m, a) => a + esc(T.mD))
    .replace(/(<meta property="og:title" content=")[^"]*/, (m, a) => a + esc(T.oT))
    .replace(/(<meta property="og:description" content=")[^"]*/, (m, a) => a + esc(T.oD))
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${URL0}${p}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${URL0}${p}`)
    .replace(/\n<meta property="og:locale"[^\n]*/g, '').replace(/\n<link rel="alternate" hreflang[^\n]*/g, '')
    .replace(/(<link rel="canonical"[^\n]*)/, `$1\n${alt}\n<meta property="og:locale" content="${LOCALE[l]}">`)
    .replace(/(["`(])\/img\/(ru|uk|en)\//g, `$1/img/${l}/`)
    .replace(/\n<script type="application\/ld\+json">[^\n]*/g, '')
    .replace(/(<meta property="og:locale"[^\n]*)/, (m, a) => `${a}\n<script type="application/ld+json">${ldJson(l, p, T)}</script>`)   // a function: "$14.99" in the texts would be read as group $1 in a replacement string
    .replace(/href="\/(?:uk\/|en\/)?([a-z-]+)\.html"/g, (m, f) => { const id = Object.keys(LANDING).find(k => Object.values(LANDING[k]).some(u => u.endsWith('/' + f + '.html'))); return id ? `href="${LANDING[id][l]}"` : DOC_NAMES.includes(f) ? `href="${docUrl(l, f)}"` : m; })
    .replace(/<ul data-docs>[\s\S]*?<\/ul>/, () => `<ul data-docs>${FOOT_DOCS.map(d => `<li><a href="${docUrl(l, d)}">${DOC_T[l][d]}</a></li>`).join('')}</ul>`)
    .replace(/(<a [^>]*data-l="(\w+)"[^>]*?)( class="on")?>/g, (m, a, dl) => a + (dl === l ? ' class="on"' : '') + '>');
  if (/data-i="[^"]+"[^>]*><\/(h1|h2|p|span|li|summary)>/.test(s)) throw new Error(l + ': лишився порожній текст');
  const out = path.join(SITE, p, 'index.html');
  fs.mkdirSync(path.dirname(out), {recursive: true});
  fs.writeFileSync(out, s);
  console.log(path.relative(SITE, out), '—', T.mT);
}

buildLanding(SITE);
renderNews(SITE);

buildDocs(SITE);

// after buildLanding, so the dates see fresh files
const today = new Date().toISOString().slice(0, 10);
const git = a => execFileSync('git', ['-C', SITE, ...a], {encoding: 'utf8', maxBuffer: 64 << 20});
// two git calls for all pages: the last commit date of each file, today for files changed since
const committed = new Map(), dirty = new Set(git(['status', '--porcelain', '--no-renames']).split('\n').map(l => l.slice(3)));
let date;
for (const l of git(['log', '--format=%cs', '--name-only']).split('\n')) if (/^\d{4}-\d\d-\d\d$/.test(l)) date = l; else if (l && !committed.has(l)) committed.set(l, date);
const lm = u => { const f = u.endsWith('/') ? u.slice(1) + 'index.html' : u.slice(1);
  return `<lastmod>${dirty.has(f) ? today : committed.get(f) || today}</lastmod>`; };
const links = Object.entries(PAGES).map(([l, p]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${URL0}${p}"/>`).join('\n');
fs.writeFileSync(path.join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${Object.values(PAGES).map(p => `  <url><loc>${URL0}${p}</loc>${lm(p)}\n${links}\n  </url>`).join('\n')}
${DOC_NAMES.map(d => Object.keys(PAGES).map(l => `  <url><loc>${URL0}${docUrl(l, d)}</loc>${lm(docUrl(l, d))}\n${Object.keys(PAGES).map(k => `    <xhtml:link rel="alternate" hreflang="${k}" href="${URL0}${docUrl(k, d)}"/>`).join('\n')}\n  </url>`).join('\n')).join('\n')}
${Object.values(LANDING).map(P => Object.values(P).map(u => `  <url><loc>${URL0}${u}</loc>${lm(u)}\n${Object.entries(P).map(([k, x]) => `    <xhtml:link rel="alternate" hreflang="${k}" href="${URL0}${x}"/>`).join('\n')}\n  </url>`).join('\n')).join('\n')}
</urlset>
`);
console.log('sitemap.xml');
