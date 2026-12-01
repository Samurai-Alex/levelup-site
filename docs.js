// Шапка й підвал сторінок-документів. Кожна мова — окрема сторінка (/about.html, /uk/about.html, /en/about.html; збирає tools/docs.mjs),
// мова береться з <html lang>, перемикач веде на ту саму сторінку іншою мовою й запамʼятовує вибір (спільний з головною localStorage 'lang').
const DOC_T = {
  uk: {about: 'Про проєкт', terms: 'Умови використання', privacy: 'Конфіденційність', contact: 'Контакти'},
  ru: {about: 'О проекте', terms: 'Условия использования', privacy: 'Конфиденциальность', contact: 'Контакты'},
  en: {about: 'About', terms: 'Terms of use', privacy: 'Privacy', contact: 'Contacts'},
};
const DOC_PAGES = ['about', 'terms', 'privacy', 'contact'], HOME = {ru: '/', uk: '/uk/', en: '/en/'};
const lang = DOC_T[document.documentElement.lang] ? document.documentElement.lang : 'ru';
const here = (location.pathname.split('/').pop() || '').replace('.html', '');
const docUrl = (l, d) => HOME[l] + d + '.html';
document.body.insertAdjacentHTML('afterbegin', `<header><div class="wrap bar"><a class="logo" href="${HOME[lang]}"><img src="/img/icon.png" alt=""><span>LEVEL UP</span></a>
  <div class="lang" role="group" aria-label="Language">${['uk', 'ru', 'en'].map(l => `<a href="${docUrl(l, here)}" hreflang="${l}" data-l="${l}"${l === lang ? ' class="on"' : ''}>${l === 'uk' ? 'UA' : l.toUpperCase()}</a>`).join('')}</div></div></header>`);
document.body.insertAdjacentHTML('beforeend', `<footer><div class="wrap foot"><span class="cp">© 2026 LEVEL UP</span>${DOC_PAGES.map(p => `<a href="${docUrl(lang, p)}"${p === here ? ' aria-current="page"' : ''}>${DOC_T[lang][p]}</a>`).join('')}</div></footer>`);
document.querySelectorAll('.lang a').forEach(a => a.onclick = () => { try { localStorage.setItem('lang', a.dataset.l); } catch (e) { /* приватне вікно */ } });
try { localStorage.setItem('lang', lang); } catch (e) { /* */ }
