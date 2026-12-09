// Header, footer and language links are written by tools/docs.mjs; this only remembers the chosen language for the home page.
const store = l => { try { localStorage.setItem('lang', l); } catch (e) { /* private mode: localStorage may throw */ } };
store(document.documentElement.lang);
document.querySelectorAll('.lang a').forEach(a => a.onclick = () => store(a.dataset.l));
