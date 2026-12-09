const REPO = 'Samurai-Alex/habit-tracker-updates', FILE = `https://github.com/${REPO}/releases/download/levelup/Level-Up-setup.exe`;
const RELEASE = `https://api.github.com/repos/${REPO}/releases/tags/levelup`, VER_TTL = 3600, VER_FAIL_TTL = 60;
const ORIGIN = 'https://dl.levelup-tracker.com';
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|lighthouse/i;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' };
const TEXT = { 'Content-Type': 'text/plain; charset=utf-8' };

// Site buttons and sections: the event filter, the report and the page test are all built from these lists.
export const LANGS = ['ru', 'uk', 'en'];
export const BUTTONS = [['head', 'шапка'], ['hero', 'первый экран'], ['price', 'цены'], ['inst', 'установка'], ['fin', 'внизу']];
export const STAGES = [['lvl1', 'LVL 1 Игра'], ['lvl2', 'LVL 2 Привычки'], ['lvl3', 'LVL 3 Деньги'], ['lvl4', 'LVL 4 ИИ'], ['lvl5', 'LVL 5 Под себя'], ['more', 'А ещё'], ['inst', 'Как установить'], ['price', 'Цены'], ['faq', 'Вопросы'], ['fin', 'Финальный призыв']];
const STEPS = [['onb', 'Прошли знакомство'], ['habit', 'Выбрали или создали привычку'], ['done', 'Отметили выполнение']];
const ACTIONS = [['theme', 'переключали тему'], ['howto', 'нажали «Как установить»'], ['share', 'отправили ссылку с телефона на ПК']];
const VIA = 'direct|ref_[a-z0-9]{1,20}|src_[a-z0-9]{1,12}';
const keys = l => l.map(x => x[0]).join('|');
// only known events, so nobody can fill the database with arbitrary keys
export const EV = new RegExp(`^(view_(${LANGS.join('|')})|mob|win|${keys(STAGES)}|${keys(ACTIONS)}|review|dl_(${keys(BUTTONS)})|cc_[A-Z]{2}|${VIA}|dlv_(${VIA}))$`);
const VK = LANGS.map(l => 'view_' + l), DK = BUTTONS.map(([k]) => 'dl_' + k);
const MAX_RV_DAY = 3, MAX_PENDING = 50, TOP = 5, DAY = 864e5;

// days follow Kyiv time, so the report's "today" turns over at local midnight
const KYIV = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv' });
export const day = (d = new Date()) => KYIV.format(d);

const same = (a, b) => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
const keyed = (req, env) => !!env.REPORT_KEY && same(req.headers.get('x-key') || '', env.REPORT_KEY);
// header for scripts; ?key= stays for opening the report in a browser
const authed = (req, url, env) => keyed(req, env) || !!env.REPORT_KEY && same(url.searchParams.get('key') || '', env.REPORT_KEY);
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const token = () => hex(crypto.getRandomValues(new Uint8Array(16)));

// One IPv6 user owns a whole /64, so only that prefix identifies the visitor.
export const visitor = ip => {
  if (!ip.includes(':')) return ip;
  const [a, b = ''] = ip.toLowerCase().split('::'), head = a ? a.split(':') : [], tail = b ? b.split(':') : [];
  return [...head, ...Array(8 - head.length - tail.length).fill('0'), ...tail].slice(0, 4).map(g => g.replace(/^0+(?=.)/, '')).join(':');
};
// How many times this visitor did k today. The IP is kept only as a hash salted with the secret key and the day, so it cannot be recovered or linked across days.
// Without the key the salt would be public, so nothing is counted.
async function hits(env, req, k) {
  if (!env.REPORT_KEY) return Infinity;
  const d = day(), h = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${env.REPORT_KEY}|${d}|${visitor(req.headers.get('cf-connecting-ip') || '')}`))).slice(0, 16);
  return (await env.DB.prepare('INSERT INTO seen (day, h, k, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT (day, h, k) DO UPDATE SET n = n + 1 RETURNING n').bind(d, h, k).first()).n;
}
const add = (env, ks) => { const d = day(); return env.DB.batch(ks.map(k => env.DB.prepare('INSERT INTO ev (day, k, n) VALUES (?1, ?2, 1) ON CONFLICT (day, k) DO UPDATE SET n = n + 1').bind(d, k))); };
const addOnce = async (env, req, ks) => { const fresh = []; for (const k of ks) if (await hits(env, req, k) === 1) fresh.push(k); if (fresh.length) await add(env, fresh); };

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), human = !BOT.test(req.headers.get('user-agent') || '');
    if (url.pathname === '/dl') {
      // HEAD and bots are not counted, so link checkers do not inflate the number.
      // Counting runs after the redirect: a database error must never break the download.
      if (req.method === 'GET' && human) ctx.waitUntil((async () => {
        if (await hits(env, req, 'dl') === 1) await env.DB.prepare('UPDATE c SET n = n + 1 WHERE id = 1').run();
        await addOnce(env, req, ['dl_' + url.searchParams.get('from'), 'dlv_' + url.searchParams.get('v')].filter(x => EV.test(x)));
      })().catch(() => {}));
      return Response.redirect(FILE, 302);
    }
    if (url.pathname === '/ver') return ver(ctx);
    if (url.pathname === '/count') return Response.json({ n: (await env.DB.prepare('SELECT n FROM c WHERE id = 1').first()).n }, { headers: CORS });
    if (url.pathname === '/report' && authed(req, url, env)) return new Response(await report(env, url.searchParams.get('all') === '1' ? 0 : 7, url.searchParams.get('send') !== '0'), { headers: TEXT });
    if (url.pathname === '/e') {
      if (human) {
        const ks = [...new Set((url.searchParams.get('k') || '').split(',').slice(0, 12))].filter(k => EV.test(k));
        if (ks.some(k => k.startsWith('view_')) && req.cf && /^[A-Z]{2}$/.test(req.cf.country || '')) ks.push('cc_' + req.cf.country);   // country from the Cloudflare network; the IP is never stored
        await addOnce(env, req, ks);
      }
      return new Response(null, { status: 204, headers: CORS });
    }
    // anonymous random install id (the same S.fbAid as review replies) and version; no IP is stored
    if (url.pathname === '/a') {
      const id = (url.searchParams.get('id') || '').toLowerCase(), v = url.searchParams.get('v') || '';
      if (/^[0-9a-z]{16,36}$/.test(id) && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v)) {
        await env.DB.prepare('INSERT OR IGNORE INTO act (day, id, v) VALUES (?1, ?2, ?3)').bind(day(), id, v).run();
        const steps = [...new Set((url.searchParams.get('s') || '').split(','))].filter(e => STEPS.some(([k]) => k === e));
        if (steps.length) await env.DB.batch(steps.map(e => env.DB.prepare('INSERT OR IGNORE INTO st (id, e, day) VALUES (?1, ?2, ?3)').bind(id, e, day())));
      }
      return new Response(null, { status: 204 });
    }
    if (url.pathname === '/pending' && authed(req, url, env)) {
      const { results } = await env.DB.prepare('SELECT id, at, lang, name, stars, text FROM rv WHERE ok = 0 ORDER BY id LIMIT 20').all();
      return Response.json(results);
    }
    if (url.pathname === '/reviews') {
      const { results } = await env.DB.prepare('SELECT name, stars, text, lang, at FROM rv WHERE ok = 1 ORDER BY id DESC LIMIT 30').all();
      return Response.json(results, { headers: CORS });
    }
    if (url.pathname === '/review' && req.method === 'POST') return review(req, env, url, human);
    if (url.pathname === '/rv') return moderate(req, env, url);
    return new Response('Not found', { status: 404 });
  },
  async scheduled(ev, env) {
    await env.DB.prepare('DELETE FROM seen WHERE day < ?1').bind(day()).run();
    await report(env);
  },
};

// Versions and sizes for the site, read from the update manifests: the levelup tag is reused, so the release itself has no reliable version or date.
// Cached for an hour, so visitors never hit the GitHub API limit.
export async function release() {
  const gh = async u => { const r = await fetch(u, { headers: { 'user-agent': 'levelup-counter', accept: 'application/json' } }); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); };
  const rel = await gh(RELEASE), asset = n => rel.assets.find(a => a.name === n) || {};
  const [pc, apk] = await Promise.all(['latest.json', 'android.json'].map(n => gh(asset(n).browser_download_url)));
  const info = (v, a) => {
    if (!/^\d+\.\d+\.\d+$/.test(v) || !Number.isFinite(a.size) || !Date.parse(a.updated_at)) throw new Error('bad manifest or asset');
    return { v, size: a.size, at: a.updated_at };
  };
  return { pc: info(pc.version, asset('Level-Up-setup.exe')), apk: info(apk.version, asset('Level-Up.apk')) };
}
async function ver(ctx) {
  const key = new Request(ORIGIN + '/ver'), hit = await caches.default.match(key);
  if (hit) return hit;
  const data = await release().catch(() => null);
  // a failure is cached briefly too: otherwise every visit during a GitHub outage spends the API limit
  const r = Response.json(data, { status: data ? 200 : 502, headers: { ...CORS, 'Cache-Control': 'public, max-age=' + (data ? VER_TTL : VER_FAIL_TTL) } });
  ctx.waitUntil(caches.default.put(key, r.clone()));
  return r;
}

// urlencoded form: no CORS preflight
// Honeypot: hidden field web, humans leave it empty.
export async function review(req, env, url, human) {
  const f = await req.formData().catch(() => null), H = { headers: CORS };
  if (!f || !human) return Response.json({ ok: false }, { status: 400, ...H });
  if (f.get('web')) return Response.json({ ok: true }, H);   // bot: pretend it was accepted
  const clean = (v, n) => String(v || '').replace(/[\u0000-\u0009\u000B-\u001F\u007F<>]/g, '').trim().slice(0, n);
  const name = clean(f.get('name'), 40), text = clean(f.get('text'), 700), stars = Math.round(+f.get('stars')), lang = LANGS.includes(f.get('lang')) ? f.get('lang') : 'ru';
  if (name.length < 2 || text.length < 10 || !(stars >= 1 && stars <= 5)) return Response.json({ ok: false }, { status: 400, ...H });
  const pending = (await env.DB.prepare('SELECT COUNT(*) n FROM rv WHERE ok = 0').first()).n;
  if (pending >= MAX_PENDING || await hits(env, req, 'rv') > MAX_RV_DAY) return Response.json({ ok: false }, { status: 429, ...H });
  const r = await env.DB.prepare('INSERT INTO rv (at, lang, name, stars, text, ok, tok) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6) RETURNING id, tok').bind(day(), lang, name, stars, text, token()).first();
  // the review is saved: a Telegram failure must not make the visitor resend it; the bot's /pending lists every pending review
  await deliver(env, `Новый отзыв #${r.id} (${lang}) · ${stars5(stars)}\n${name}:\n${text}\n\nПроверить: ${rvLink(url.origin, r)}`).catch(() => {});
  return Response.json({ ok: true }, H);
}

const stars5 = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const rvLink = (origin, r) => `${origin}/rv?id=${r.id}&t=${r.tok}`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const page = body => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Отзыв</title><body style="font:16px system-ui;max-width:600px;margin:40px auto;padding:0 16px">${body}`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
// GET only shows the review: link previews in Telegram and mail open links, so publishing and deleting need a POST from the buttons.
// The bot's /pending buttons act by id with the x-key header only (a leaked ?key= link must not moderate) and get plain text for a Telegram toast.
export async function moderate(req, env, url) {
  const post = req.method === 'POST', f = post ? await req.formData().catch(() => null) : url.searchParams;
  const bot = post && keyed(req, env), say = bot ? s => new Response(s, { headers: TEXT }) : page;
  const id = +(f && f.get('id')), t = String((f && f.get('t')) || '');
  const r = id && (bot || t) && await env.DB.prepare('SELECT id, name, stars, text, tok FROM rv WHERE id = ?1 AND ok = 0').bind(id).first();
  const gone = bot ? `Отзыв #${id} уже проверен или удалён.` : 'Ссылка устарела: отзыв уже проверен или удалён.';
  if (!r || !bot && !(r.tok && same(t, r.tok))) return say(gone);
  if (!post) return page(`<p><b>${esc(r.name)}</b> · ${stars5(r.stars)}</p><p style="white-space:pre-wrap">${esc(r.text)}</p>
<form method="post"><input type="hidden" name="id" value="${r.id}"><input type="hidden" name="t" value="${esc(t)}"><button name="ok" value="1">Опубликовать</button> <button name="ok" value="0">Удалить</button></form>`);
  const ok = f.get('ok');
  // ok = 0 and the token again: a second click on the same link must not undo the first
  const sql = ok === '1' ? 'UPDATE rv SET ok = 1, tok = NULL' : ok === '0' ? 'DELETE FROM rv' : '';
  if (!sql) return say('Не выбрано действие.');
  const q = bot ? env.DB.prepare(sql + ' WHERE id = ?1 AND ok = 0').bind(id) : env.DB.prepare(sql + ' WHERE id = ?1 AND ok = 0 AND tok = ?2').bind(id, r.tok);
  if (!(await q.run()).meta.changes) return say(gone);
  return say(`Отзыв #${id} ${ok === '1' ? 'опубликован' : 'удалён'}.`);
}

const srcName = k => k === 'direct' ? 'прямые заходы' : k.startsWith('src_') ? 'метка ' + k.slice(4) : k.slice(4);
const fmt = s => s.slice(8, 10) + '.' + s.slice(5, 7);
export async function report(env, days = 7, send = true) {
  const ALL = !days, now = Date.now(), at = n => day(new Date(now - n * DAY));
  const today = at(0), tomorrow = at(-1), yesterday = at(1), week = at(7);
  const from = ALL ? '0000-00-00' : at(days), prev = ALL ? from : at(2 * days), to = ALL ? tomorrow : today;
  const q = (sql, ...a) => env.DB.prepare(sql).bind(...a);
  const sum = async (a, b) => { const { results } = await q('SELECT k, SUM(n) n FROM ev WHERE day >= ?1 AND day < ?2 GROUP BY k', a, b).all(); return Object.fromEntries(results.map(r => [r.k, r.n])); };
  const m = await sum(from, to), p = ALL ? {} : await sum(prev, from), t = ALL ? {} : await sum(today, tomorrow), g = k => m[k] || 0;
  const rv = await q('SELECT SUM(at >= ?1 AND at < ?2) n, SUM(ok = 0) w, SUM(ok = 1) o FROM rv', from, to).first();
  // one row per install is built inside SQLite; only the totals come back
  const a = await q(`WITH u AS (SELECT id, MIN(day) f, COUNT(*) c, MAX(day >= ?1 AND day < ?2) w, MAX(day = ?2) t FROM act GROUP BY id)
    SELECT COUNT(*) n, SUM(w) w, SUM(t) t, SUM(f >= ?3 AND f < ?2) fresh, SUM(f >= ?4 AND f < ?3) was, SUM(f >= ?4 AND f < ?3 AND w) back, SUM(f < ?5) old, SUM(f < ?5 AND c = 1) once FROM u`,
    week, today, from, prev, yesterday).first();
  const tot = (o, ks) => ks.reduce((s, k) => s + (o[k] || 0), 0);
  // c counts every redirect to the installer, dl_* only the site buttons
  const dlAll = ALL ? (await q('SELECT n FROM c WHERE id = ?1', 1).first()).n : 0;
  // % of visitors only from site button clicks (dlBtn): c also counts other sources
  const views = tot(m, VK), dlBtn = tot(m, DK), dl = Math.max(dlBtn, dlAll), pViews = tot(p, VK), num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const pc = n => views ? Math.round(n / views * 100) + '%' : '—';
  const dt = (n, was) => ALL || !pViews ? '' : !was ? (n ? ' (впервые)' : '') : ` (${n >= was ? '+' : ''}${Math.round((n - was) / was * 100)}% к прошлой неделе)`;
  const out = ALL ? ['📊 LEVEL UP · отчёт за всё время', 'Все данные с начала подсчёта по сегодня включительно']
    : [`📊 LEVEL UP · отчёт за ${days} дней`, `${fmt(from)} — ${fmt(yesterday)}, сегодняшний день не входит`];
  const tv = tot(t, VK), td = tot(t, DK), todayLine = [tv && `посещения ${tv}`, td && `скачали ${td}`, t.review && `отзывы ${t.review}`].filter(Boolean).join(' · ');
  if (todayLine) out.push(`Сегодня: ${todayLine}`);
  const sec = (title, lines) => { lines = lines.filter(Boolean); if (lines.length) out.push('', title, ...lines.map(l => '  ' + l)); };

  const btn = BUTTONS.filter(([k]) => g('dl_' + k)).map(([k, n]) => n + ' ' + g('dl_' + k)).join(' · ');
  sec('🌐 САЙТ', [
    views && `Посещения: ${num(views)}${dt(views, pViews)}`,
    views && `  языки: ${VK.filter(k => g(k)).map(k => k.slice(5) + ' ' + g(k)).join(' · ')}`,
    views && `  устройства: телефон ${pc(g('mob'))} · Windows ${pc(g('win'))}`,
    dl && `Скачали: ${num(dl)}${dt(dl, tot(p, DK))}`,
    dlBtn && views && (dl > dlBtn ? `  с кнопок сайта ${num(dlBtn)} — это ${pc(dlBtn)} посетителей, остальное — по прямой ссылке` : `  это ${pc(dl)} посетителей`),
    btn && `  какая кнопка: ${btn}`,
    !views && !dl && (todayLine ? 'За неделю посещений не было, только сегодня.' : 'Посещений пока не было.'),
  ]);

  const st = STAGES.filter(([k]) => g(k)), hint = [];
  if (views >= 10 && st.length > 1) { let w = null; for (let i = 1; i < st.length; i++) { const d = g(st[i - 1][0]) - g(st[i][0]); if (!w || d > w.d) w = { d, a: st[i - 1][1], b: st[i][1] }; } if (w.d > 0) hint.push(`💡 Больше всего уходят между «${w.a}» и «${w.b}» — ${pc(w.d)} посетителей`); }
  if (views) sec('📖 ДО КАКОГО РАЗДЕЛА ДОЧИТАЛИ (% посетителей)', [...st.map(([k, n]) => `${n}: ${pc(g(k))}`), ...hint]);

  const SRC = new RegExp(`^(${VIA})$`), src = Object.keys(m).filter(k => SRC.test(k)).sort((x, y) => g(y) - g(x));
  const via = src.slice(0, 6).map(k => `${srcName(k)} ${g(k)}${g('dlv_' + k) ? ` (скачали ${g('dlv_' + k)})` : ''}`).join(' · ');
  const best = src.filter(k => g(k) >= 5).map(k => ({ k, r: g('dlv_' + k) / g(k) })).sort((x, y) => y.r - x.r)[0];
  const cc = Object.entries(m).filter(([k]) => k.startsWith('cc_')).sort((x, y) => y[1] - x[1]).slice(0, TOP).map(([k, n]) => k.slice(3) + ' ' + n).join(' · ');
  sec('🌍 ОТКУДА ПРИШЛИ', [
    cc && `Страны: ${cc}`,
    via && `Источники: ${via}`,
    best && best.r > 0 && `💡 Лучше всего качают: ${srcName(best.k)} — ${Math.round(best.r * 100)}% (${g('dlv_' + best.k)} из ${g(best.k)})`,
  ]);

  sec('👆 ДЕЙСТВИЯ НА САЙТЕ', ACTIONS.map(([k, n]) => g(k) && `${n}: ${g(k)}`));

  if (a.n) {
    // SQLite takes v from the MAX(day) row (bare column with MAX)
    const ver = ALL ? (await q('SELECT v, COUNT(*) n FROM (SELECT id, v, MAX(day) d FROM act GROUP BY id) GROUP BY v').all()).results
      .sort((x, y) => y.v.localeCompare(x.v, 'en', { numeric: true })) : [];
    const verLine = ver.length && 'Версии: ' + [...ver.slice(0, 4).map(r => `${r.v} — ${r.n}`), ...(ver.length > 4 ? [`старее — ${ver.slice(4).reduce((s, r) => s + r.n, 0)}`] : [])].join(' · ');
    sec('💻 ПРОГРАММА', ALL ? [
      `Установок всего: ${num(a.n)}`,
      `Пользовались за последние 7 дней: ${a.w} · сегодня: ${a.t}`,
      a.old && `Открыли один день и бросили: ${a.once} из ${a.old}`,
      verLine,
    ] : [
      `Пользовались за 7 дней: ${a.w} · сегодня: ${a.t}`,
      `Новые установки: ${a.fresh}`,
      a.was && `Вернулись через неделю: ${a.back} из ${a.was} (кто установил неделей раньше)`,
    ]);
  }

  // Only installs since the app started sending steps: older ones send nothing and would skew the shares.
  const f = await q(`WITH u AS (SELECT id, MIN(day) f, COUNT(*) c FROM act GROUP BY id), s AS (SELECT MIN(day) d FROM st)
    SELECT (SELECT d FROM s) start, COUNT(*) n, SUM(c > 1) back, ${STEPS.map(([k]) => `SUM(EXISTS (SELECT 1 FROM st WHERE st.id = u.id AND st.e = '${k}')) ${k}`).join(', ')}
    FROM u WHERE f >= (SELECT d FROM s) AND f >= ?1 AND f < ?2`, from, to).first();
  if (f.n) {
    const pp = n => Math.round(n / f.n * 100) + '%', funnel = STEPS.map(([k, n]) => [n, f[k]]);
    // Returned is not a funnel step (one can return without a habit), so it is left out of the where-we-lose hint.
    let drop = null;
    [['Установили', f.n], ...funnel].forEach((r, i, l) => { if (i && (!drop || l[i - 1][1] - r[1] > drop.d)) drop = { d: l[i - 1][1] - r[1], a: l[i - 1][0], b: r[0] }; });
    sec(ALL ? `🚀 ПЕРВЫЕ ШАГИ В ПРОГРАММЕ (установки с ${fmt(f.start)})` : '🚀 ПЕРВЫЕ ШАГИ В ПРОГРАММЕ (кто установил за эти 7 дней)', [
      `Установили: ${f.n}`, ...[...funnel, ['Вернулись на другой день', f.back]].map(([n, c]) => `${n}: ${c} (${pp(c)})`),
      drop.d > 0 && f.n >= 5 && `💡 Больше всего теряем между «${drop.a}» и «${drop.b}» — ${drop.d} из ${f.n}`,
    ]);
  }

  if (rv.n || rv.w || (ALL && rv.o)) {
    sec('⭐ ОТЗЫВЫ НА САЙТЕ', [ALL ? `Опубликовано: ${rv.o || 0}` : `Пришло: ${rv.n || 0}`, rv.w && `⏳ Ждут проверки: ${rv.w}`]);
  }
  const text = out.join('\n');
  if (send) await deliver(env, text);
  return text;
}
async function deliver(env, text) {
  if (!env.BOT_TOKEN || !env.ADMIN_CHAT) return;
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: String(env.ADMIN_CHAT), text, disable_web_page_preview: true }) });
  if (!r.ok) throw new Error('Telegram: ' + r.status);
}
