// Shared by every page builder: languages, addresses, document links, analytics, asset versions.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const SITE = path.resolve(import.meta.dirname, '..');
export const ORIGIN = 'https://levelup-tracker.com';
export const HOME = {ru: '/', uk: '/uk/', en: '/en/', pl: '/pl/'};
export const LANGS = Object.keys(HOME);
const SWITCH = ['uk', 'ru', 'en', 'pl'];
export const LOCALE = {ru: 'ru_RU', uk: 'uk_UA', en: 'en_US', pl: 'pl_PL'};
const langLabel = l => l === 'uk' ? 'UA' : l.toUpperCase();

export const DOC_NAMES = ['about', 'terms', 'privacy', 'contact', 'news', 'delete-data'];
export const FOOT_DOCS = ['about', 'contact', 'terms', 'privacy'];
export const DOC_T = {
  uk: {about: 'Про проєкт', terms: 'Умови використання', privacy: 'Конфіденційність', contact: 'Контакти'},
  ru: {about: 'О проекте', terms: 'Условия использования', privacy: 'Конфиденциальность', contact: 'Контакты'},
  en: {about: 'About', terms: 'Terms of use', privacy: 'Privacy', contact: 'Contacts'},
  pl: {about: 'O projekcie', terms: 'Warunki korzystania', privacy: 'Prywatność', contact: 'Kontakt'},
};
export const docUrl = (l, d) => HOME[l] + d + '.html';

export const esc = v => String(v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

export const ANALYTICS = {
  head: '<script defer src="https://analytics.plegoo.com/s.js" data-site="020a5691f9ac"></script>',
  body: `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "4bdae1f94f8e42ca974cc4a9470ef2e1"}'></script>`,
};
// pages served as written (index.html, test.html) keep the tags; the build rewrites them from here
export const syncAnalytics = s => {
  const out = s.replace(/<script defer src="https:\/\/analytics\.plegoo\.com\/[^\n]*/, ANALYTICS.head)
    .replace(/<script defer src="https:\/\/static\.cloudflareinsights\.com\/[^\n]*/, ANALYTICS.body);
  if (!out.includes(ANALYTICS.head) || !out.includes(ANALYTICS.body)) throw new Error('analytics tags not found');
  return out;
};

// cache-busting by content: a changed file gets a new ?v= without anyone bumping it
const hash = buf => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
export const fileVer = f => hash(fs.readFileSync(path.join(SITE, f)));
export const dirVer = dir => {
  const h = crypto.createHash('sha1');
  for (const f of fs.readdirSync(path.join(SITE, dir), {recursive: true}).sort()) {
    const p = path.join(SITE, dir, f);
    if (fs.statSync(p).isFile()) h.update(f).update(fs.readFileSync(p));
  }
  return h.digest('hex').slice(0, 8);
};
export const OG_IMAGE = () => `${ORIGIN}/img/og.png?v=${fileVer('img/og.png')}`;

// theme video timing: tools/capture*.mjs record with it, the home page captions follow it
export const THEME_VIDEO = {sec: 2.4, fade: 0.6};

export const docHeader = (l, hrefOf) => `<header><div class="wrap bar"><a class="logo" href="${HOME[l]}"><img src="/img/icon.png" alt=""><span>LEVEL UP</span></a>
  <div class="lang" role="group" aria-label="Language">${SWITCH.map(k => `<a href="${hrefOf(k)}" hreflang="${k}" data-l="${k}"${k === l ? ' class="on"' : ''}>${langLabel(k)}</a>`).join('')}</div></div></header>`;
export const docFooter = (l, here) => `<footer><div class="wrap foot"><span class="cp">© 2026 LEVEL UP</span>${FOOT_DOCS.map(p => `<a href="${docUrl(l, p)}"${p === here ? ' aria-current="page"' : ''}>${DOC_T[l][p]}</a>`).join('')}</div></footer>`;

// String.replace that fails loudly when the pattern stops matching (a reworded tag would otherwise be skipped silently)
export const swap = (s, re, to, n = 1) => {
  const hits = typeof re === 'string' ? s.split(re).length - 1 : (s.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')) || []).length;
  if (n === '+' ? !hits : hits !== n) throw new Error(`${re}: ${hits} matches, expected ${n}`);
  return typeof re === 'string' ? s.split(re).join(typeof to === 'function' ? to(re) : to) : s.replace(re, to);
};
