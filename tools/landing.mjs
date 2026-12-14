import fs from 'node:fs';
import path from 'node:path';
import {PACKS_LIVE, PACK_URLS, PACK_TEXT} from './packs.mjs';
import {VS_URLS, VS_TEXT} from './compare.mjs';
import {ART_URLS, ART_TEXT, ART_LIST} from './articles.mjs';
import {ORIGIN, HOME, esc, ANALYTICS, OG_IMAGE, fileVer, docHeader, docFooter} from './site.mjs';

export const LANDING = {
  habits: {ru: '/trekker-privychek.html', uk: '/uk/trekker-zvychok.html', en: '/en/habit-tracker.html', pl: '/pl/tracker-nawykow.html'},
  money: {ru: '/uchet-rashodov.html', uk: '/uk/oblik-vytrat.html', en: '/en/expense-tracker.html', pl: '/pl/kontrola-wydatkow.html'},
};
const UI = {
  ru: {dl: 'Скачать бесплатно', meta: 'Windows 10 / 11 и Android 7+ · без аккаунта · бесплатно в бете', faq: 'Вопросы', more: 'Все возможности LEVEL UP', alt: 'Окно программы LEVEL UP'},
  uk: {dl: 'Завантажити безкоштовно', meta: 'Windows 10 / 11 і Android 7+ · без облікового запису · безкоштовно в беті', faq: 'Питання', more: 'Усі можливості LEVEL UP', alt: 'Вікно програми LEVEL UP'},
  en: {dl: 'Download for free', meta: 'Windows 10 / 11 and Android 7+ · no account · free during the beta', faq: 'Questions', more: 'Everything LEVEL UP can do', alt: 'The LEVEL UP app window'},
  pl: {dl: 'Pobierz za darmo', meta: 'Windows 10 / 11 i Android 7+ · bez konta · za darmo w becie', faq: 'Pytania', more: 'Wszystko, co potrafi LEVEL UP', alt: 'Okno aplikacji LEVEL UP'},
};
const C = {
  habits: {
    img: 'game.jpg',
    ru: {t: 'Трекер привычек для Windows — бесплатно | LEVEL UP', d: 'Бесплатный трекер привычек для Windows 10 и 11: галочки дают опыт и уровни, серии дней, напоминания и статистика. Без аккаунта, работает офлайн.',
      h1: 'Трекер привычек для Windows', lead: 'LEVEL UP: программа для компьютера, в которой привычки превращаются в игру: каждая галочка даёт опыт, растёт уровень, открываются звания и награды. Бесплатно, пока идёт бета.',
      s: [['Что умеет', ['Готовые привычки на выбор или свои, с иконкой и цветом', 'Опыт за каждую галочку, уровни, 7 званий и 30+ достижений', 'Серии дней подряд и заморозка серии: 2 дня в месяц, если заболел', 'Напоминания в нужное время', 'Тепловые карты и итоги недели, месяца и года', '«Твой путь»: программы на 30 дней в три этапа, с медалью в конце']],
        ['Почему на компьютере', 'Телефон отвлекает уведомлениями, а за компьютером ты и так проводишь день. Привычки, деньги и спорт в одном окне, без аккаунта и рекламы. Данные хранятся только у тебя, интернет не нужен.'],
        ['Не только привычки', 'Ещё в программе: <a href="{money}">учёт расходов и бюджет</a>, спорт, здоровье и английский. Лишние вкладки можно спрятать.']],
      q: [['Это бесплатно?', 'Да. Если скачаешь программу до релиза, она останется для тебя бесплатной навсегда.'], ['На каких системах работает?', 'Windows 10 и 11, а также Android 7 и новее: файл APK скачивается с сайта. В Google Play идёт закрытое тестирование. Для iPhone и Mac пока нет.'], ['Нужен ли аккаунт?', 'Нет. Скачал, установил и сразу отмечаешь первую привычку.']]},
    uk: {t: 'Трекер звичок для Windows — безкоштовно | LEVEL UP', d: 'Безкоштовний трекер звичок для Windows 10 і 11: галочки дають досвід і рівні, серії днів, нагадування й статистика. Без облікового запису, працює офлайн.',
      h1: 'Трекер звичок для Windows', lead: 'LEVEL UP: програма для комп’ютера, у якій звички перетворюються на гру: кожна галочка дає досвід, росте рівень, відкриваються звання й нагороди. Безкоштовно, поки триває бета.',
      s: [['Що вміє', ['Готові звички на вибір або свої, з іконкою й кольором', 'Досвід за кожну галочку, рівні, 7 звань і 30+ досягнень', 'Серії днів поспіль і заморозка серії: 2 дні на місяць, якщо захворів', 'Нагадування в потрібний час', 'Теплові карти й підсумки тижня, місяця й року', '«Твій шлях»: програми на 30 днів у три етапи, з медаллю наприкінці']],
        ['Чому на комп’ютері', 'Телефон відволікає сповіщеннями, а за комп’ютером ти й так проводиш день. Звички, гроші й спорт в одному вікні, без облікового запису й реклами. Дані зберігаються лише в тебе, інтернет не потрібен.'],
        ['Не лише звички', 'У тій самій програмі є <a href="{money}">облік витрат і бюджет</a>, спорт, здоров’я й англійська. Зайві вкладки можна сховати.']],
      q: [['Це безкоштовно?', 'Так. Якщо завантажиш програму до релізу, вона залишиться для тебе безкоштовною назавжди.'], ['На яких системах працює?', 'Windows 10 і 11, а також Android 7 і новіші: файл APK завантажується із сайту. У Google Play триває закрите тестування. Для iPhone і Mac поки немає.'], ['Чи потрібен обліковий запис?', 'Ні. Завантажив, встановив і одразу відмічаєш першу звичку.']]},
    en: {t: 'Habit tracker for Windows — free | LEVEL UP', d: 'A free habit tracker for Windows 10 and 11: every tick earns XP and levels, with streaks, reminders and stats. No account, works offline.',
      h1: 'Habit tracker for Windows', lead: 'LEVEL UP is a desktop app that turns habits into a game: every tick earns XP, your level grows, titles and rewards unlock. Free during the beta.',
      s: [['What it does', ['Pick ready-made habits or add your own, with an icon and colour', 'XP for every tick, levels, 7 titles and 30+ achievements', 'Day streaks and a streak freeze: 2 days a month if you fall ill', 'Reminders at the right time', 'Heat maps and weekly, monthly and yearly reviews', 'Your path: 30-day programs in three stages, with a medal at the end']],
        ['Why on your computer', 'Your phone distracts you with notifications, and you spend the day at your computer anyway. Habits, money and fitness in one window, with no account and no ads. Your data stays on your PC; no internet needed.'],
        ['More than habits', 'The same app has <a href="{money}">expense tracking and budgets</a>, fitness, health and English practice. Hide the tabs you don’t need.']],
      q: [['Is it free?', 'Yes. Download it before release and it stays free for you forever.'], ['Which systems does it run on?', 'Windows 10 and 11, plus Android 7 and newer: the APK downloads from this site. A closed test is running on Google Play. No iPhone or Mac version yet.'], ['Do I need an account?', 'No. Download, install and tick your first habit right away.']]},
    pl: {t: 'Tracker nawyków na Windows — za darmo | LEVEL UP', d: 'Darmowy tracker nawyków na Windows 10 i 11: odhaczenia dają XP i poziomy, do tego serie dni, przypomnienia i statystyki. Bez konta, działa offline.',
      h1: 'Tracker nawyków na Windows', lead: 'LEVEL UP to aplikacja na komputer, w której nawyki stają się grą: każde odhaczenie daje XP, rośnie twój poziom, odblokowujesz tytuły i nagrody. Za darmo, dopóki trwa beta.',
      s: [['Co potrafi', ['Gotowe nawyki do wyboru albo własne, z ikoną i kolorem', 'XP za każde odhaczenie, poziomy, 7 tytułów i ponad 30 osiągnięć', 'Serie dni z rzędu i zamrożenie serii: 2 dni w miesiącu, gdy zachorujesz', 'Przypomnienia o wybranej porze', 'Mapy aktywności i podsumowania tygodnia, miesiąca i roku', '„Twoja ścieżka”: programy na 30 dni w trzech etapach, z medalem na końcu']],
        ['Dlaczego na komputerze', 'Telefon rozprasza powiadomieniami, a przy komputerze i tak spędzasz cały dzień. Nawyki, pieniądze i sport w jednym oknie, bez konta i bez reklam. Dane zostają tylko u ciebie, internet nie jest potrzebny.'],
        ['Nie tylko nawyki', 'W aplikacji jest też <a href="{money}">kontrola wydatków i budżet</a>, sport, zdrowie i angielski. Zbędne zakładki możesz ukryć.']],
      q: [['Czy to jest darmowe?', 'Tak. Jeśli pobierzesz aplikację przed premierą, zostanie dla ciebie darmowa na zawsze.'], ['Na jakich systemach działa?', 'Windows 10 i 11 oraz Android 7 i nowsze: plik APK pobierzesz z tej strony. W Google Play trwają zamknięte testy. Wersji na iPhone’a i Maca na razie nie ma.'], ['Czy potrzebuję konta?', 'Nie. Pobierasz, instalujesz i od razu odhaczasz pierwszy nawyk.']]},
  },
  money: {
    img: 'lvl3.webp',
    ru: {t: 'Учёт расходов на ПК — бесплатно для Windows | LEVEL UP', d: 'Программа для учёта расходов и доходов на компьютере: бюджет по категориям, лимиты, регулярные платежи и капитал по месяцам. Бесплатно, без аккаунта, офлайн.',
      h1: 'Учёт расходов на ПК', lead: 'LEVEL UP: программа для Windows, где трата записывается одной фразой. «Кофе 250», и расход уже в нужной категории. Видно, сколько можно тратить в день и куда уходят деньги.',
      s: [['Что умеет', ['Доходы и расходы по категориям, лимиты на месяц', 'Подсказка, сколько можно тратить в день, чтобы уложиться в лимит', 'Регулярные платежи и счета с напоминанием за 1 или 3 дня', 'Несколько валют и актуальные курсы', '«Капитал»: сколько у тебя всего денег и как они растут', 'Цели накоплений', 'С бесплатным ИИ фото чека сразу превращается в операции']],
        ['Почему не таблица', 'В Excel учёт легко забросить: нужно открыть файл, найти строку, не сломать формулы. Здесь трата записывается за пару секунд, а итоги и графики считаются сами.'],
        ['Твои деньги только у тебя', 'Без аккаунта и без подключения к банку. Всё хранится на твоём компьютере, автокопии в твоей папке, например OneDrive. А ещё в программе есть <a href="{habits}">трекер привычек</a> и спорт.']],
      q: [['Это бесплатно?', 'Да. Если скачаешь программу до релиза, она останется для тебя бесплатной навсегда.'], ['Программа подключается к банку?', 'Нет. Операции ты записываешь сам: фразой, вручную или по фото чека. Зато твои данные никуда не уходят.'], ['На каких системах работает?', 'Windows 10 и 11, а также Android 7 и новее (файл APK с сайта). Телефон и компьютер синхронизируются по коду, без регистрации.']]},
    uk: {t: 'Облік витрат на ПК — безкоштовно для Windows | LEVEL UP', d: 'Програма для обліку витрат і доходів на ПК: бюджет за категоріями, ліміти, регулярні платежі й капітал по місяцях. Безкоштовно, без облікового запису, офлайн.',
      h1: 'Облік витрат на ПК', lead: 'LEVEL UP: програма для Windows, де витрата записується однією фразою. «Кава 80», і витрата вже в потрібній категорії. Видно, скільки можна витрачати за день і куди йдуть гроші.',
      s: [['Що вміє', ['Доходи й витрати за категоріями, ліміти на місяць', 'Підказка, скільки можна витрачати за день, щоб вкластися в ліміт', 'Регулярні платежі й рахунки з нагадуванням за 1 або 3 дні', 'Кілька валют і актуальні курси', '«Капітал»: скільки в тебе всього грошей і як вони ростуть', 'Цілі накопичень', 'З безкоштовним ШІ фото чека одразу стає операціями']],
        ['Чому не таблиця', 'В Excel облік легко закинути: треба відкрити файл, знайти рядок, не зламати формули. Тут витрата записується за пару секунд, а підсумки й графіки рахуються самі.'],
        ['Твої гроші лише в тебе', 'Без облікового запису й без підключення до банку. Усе зберігається на твоєму комп’ютері, автокопії у твоїй папці, наприклад OneDrive. А ще в програмі є <a href="{habits}">трекер звичок</a> і спорт.']],
      q: [['Це безкоштовно?', 'Так. Якщо завантажиш програму до релізу, вона залишиться для тебе безкоштовною назавжди.'], ['Програма підключається до банку?', 'Ні. Операції ти записуєш сам: фразою, вручну або за фото чека. Зате твої дані нікуди не йдуть.'], ['На яких системах працює?', 'Windows 10 і 11, а також Android 7 і новіші (файл APK із сайту). Телефон і компʼютер синхронізуються за кодом, без реєстрації.']]},
    en: {t: 'Expense tracker for PC — free Windows app | LEVEL UP', d: 'A desktop app for tracking expenses and income: budgets by category, limits, recurring payments and net worth by month. Free, no account, works offline.',
      h1: 'Expense tracker for PC', lead: 'LEVEL UP is a Windows app where you log a purchase in one phrase: “coffee 5”, and the expense lands in the right category. You see how much you can spend per day and where your money goes.',
      s: [['What it does', ['Income and expenses by category, monthly limits', 'A hint of how much you can spend per day to stay within your limit', 'Recurring payments and bills, with a reminder 1 or 3 days ahead', 'Several currencies and live exchange rates', 'Capital: how much money you have in total and how it grows', 'Savings goals', 'With free AI, a receipt photo turns straight into entries']],
        ['Why not a spreadsheet', 'A spreadsheet is easy to abandon: open the file, find the row, don’t break the formulas. Here an expense takes a couple of seconds, and totals and charts add up by themselves.'],
        ['Your money stays with you', 'No account and no bank connection. Everything is stored on your computer, with automatic backups to a folder of your choice, such as OneDrive. The app also has a <a href="{habits}">habit tracker</a> and fitness.']],
      q: [['Is it free?', 'Yes. Download it before release and it stays free for you forever.'], ['Does it connect to my bank?', 'No. You log entries yourself: as a phrase, by hand or from a receipt photo. In return, your data goes nowhere.'], ['Which systems does it run on?', 'Windows 10 and 11, plus Android 7 and newer (APK from this site). Phone and computer sync by a code, with no sign-up.']]},
    pl: {t: 'Kontrola wydatków na PC — za darmo na Windows | LEVEL UP', d: 'Aplikacja do kontroli wydatków i przychodów na komputerze: budżet w kategoriach, limity, płatności cykliczne i majątek co miesiąc. Za darmo, bez konta, offline.',
      h1: 'Kontrola wydatków na PC', lead: 'LEVEL UP to aplikacja na Windows, w której wydatek zapisujesz jednym zdaniem. Wpisujesz „kawa 15” i wydatek od razu trafia do właściwej kategorii. Widzisz, ile możesz wydać dziennie i na co idą pieniądze.',
      s: [['Co potrafi', ['Przychody i wydatki w kategoriach, limity na miesiąc', 'Podpowiedź, ile możesz wydać dziennie, żeby zmieścić się w limicie', 'Płatności cykliczne i rachunki z przypomnieniem 1 lub 3 dni wcześniej', 'Kilka walut i aktualne kursy', '„Majątek”: ile masz pieniędzy w sumie i jak rosną', 'Cele oszczędnościowe', 'Z darmowym AI zdjęcie paragonu od razu zamienia się w operacje']],
        ['Dlaczego nie arkusz', 'Budżet w Excelu łatwo porzucić: trzeba otworzyć plik, znaleźć wiersz i nie zepsuć formuł. Tu wydatek zapisujesz w kilka sekund, a sumy i wykresy liczą się same.'],
        ['Twoje pieniądze zostają u ciebie', 'Bez konta i bez łączenia z bankiem. Wszystko jest zapisane na twoim komputerze, a kopie zapasowe trafiają do twojego folderu, na przykład w OneDrive. W aplikacji jest też <a href="{habits}">tracker nawyków</a> i sport.']],
      q: [['Czy to jest darmowe?', 'Tak. Jeśli pobierzesz aplikację przed premierą, zostanie dla ciebie darmowa na zawsze.'], ['Czy aplikacja łączy się z bankiem?', 'Nie. Operacje zapisujesz sam: jednym zdaniem, ręcznie albo ze zdjęcia paragonu. Za to twoje dane nigdzie nie wychodzą.'], ['Na jakich systemach działa?', 'Windows 10 i 11 oraz Android 7 i nowsze (plik APK z tej strony). Telefon i komputer synchronizują się przez kod, bez rejestracji.']]},
  },
};

if (PACKS_LIVE) { Object.assign(LANDING, PACK_URLS); Object.assign(C, PACK_TEXT); }
Object.assign(LANDING, VS_URLS); Object.assign(C, VS_TEXT);
Object.assign(LANDING, ART_URLS); Object.assign(C, ART_TEXT);
for (const l of Object.keys(ART_LIST)) C.habits[l].s.push([ART_LIST[l], {links: Object.keys(ART_URLS)}]);

export function buildLanding(site) {
  const css = `/docs.css?v=${fileVer('docs.css')}`, og = OG_IMAGE();
  for (const [id, P] of Object.entries(LANDING)) for (const l of Object.keys(P)) {
    const T = C[id][l], U = UI[l], home = HOME[l] + '?s=seo';
    const fill = s => s.replace(/\{(\w+)\}/g, (m, k) => { if (!LANDING[k]) throw new Error(`${id}: немає сторінки {${k}}`); return LANDING[k][l]; });
    const table = rows => `<div class="tw"><table>${rows.map((r, i) => `<tr>${r.map((x, j) => i && j ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`).join('')}</tr>`).join('')}</table></div>`;
    const art = C[id].art, shot = C[id].img ? `<img class="shot" src="/img/${l}/${C[id].img}" alt="${esc(U.alt)}" loading="lazy">` : '';
    const body = b => b.table ? table(b.table) : b.links ? `<ul>${b.links.map(k => `<li><a href="${LANDING[k][l]}">${esc(C[k][l].h1)}</a></li>`).join('')}</ul>`
      : Array.isArray(b) ? `<ul>${b.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : b.split('\n\n').map(p => `<p>${fill(p)}</p>`).join('\n');
    const ld = art ? {'@context': 'https://schema.org', '@type': 'Article', headline: T.h1, description: T.d, url: ORIGIN + P[l], inLanguage: l, image: ORIGIN + '/img/og.png',
      author: {'@type': 'Organization', name: 'LEVEL UP'}, publisher: {'@type': 'Organization', name: 'LEVEL UP', logo: {'@type': 'ImageObject', url: ORIGIN + '/img/icon.png'}}}
      : {'@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'LEVEL UP', alternateName: 'LEVEL UP Tracker', operatingSystem: 'Windows 10, Windows 11, Android 7.0+', applicationCategory: id === 'money' ? 'FinanceApplication' : 'LifestyleApplication',
      description: T.d, url: ORIGIN + P[l], inLanguage: l, image: ORIGIN + '/img/og.png', offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'}};
    const faq = {'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: T.q.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))};
    const html = `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(T.t)}</title>
<meta name="description" content="${esc(T.d)}">
<link rel="canonical" href="${ORIGIN}${P[l]}">
${Object.entries(P).map(([k, p]) => `<link rel="alternate" hreflang="${k}" href="${ORIGIN}${p}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${ORIGIN}${P.en}">
<meta property="og:title" content="${esc(T.h1)} — LEVEL UP"><meta property="og:description" content="${esc(T.d)}"><meta property="og:image" content="${og}"><meta property="og:url" content="${ORIGIN}${P[l]}">
<link rel="icon" href="/img/icon.png">
<link rel="stylesheet" href="${css}">
<style>.lead{font-size:17px;color:var(--text)}.shot{display:block;width:100%;height:auto;margin:28px 0 8px;border:1px solid rgba(31,184,70,.45);border-radius:14px}
.cta{margin:36px 0 0;padding:26px;border:1px solid var(--line);border-radius:16px;background:var(--card);text-align:center}
.cta a.b{display:inline-block;background:var(--acc);color:#04130a;font-weight:800;text-decoration:none;padding:13px 26px;border-radius:12px}.cta p{margin:10px 0 0;font-size:13px;color:var(--muted)}
.tw{overflow-x:auto;margin:14px 0}table{width:100%;border-collapse:collapse;font-size:14px;min-width:480px}th,td{text-align:left;vertical-align:top;padding:10px 12px;border-bottom:1px solid var(--line)}tr:first-child th{color:var(--acc);font-size:13px}td{color:var(--muted)}td:nth-of-type(1){color:var(--text)}@media (max-width:600px){table{min-width:0;font-size:12.5px;line-height:1.45}th,td{padding:8px 5px}tr:first-child th{font-size:12px}}
details{border-bottom:1px solid var(--line);padding:12px 0}summary{cursor:pointer;font-weight:700}details p{margin:8px 0 0}@media (max-width:600px){.logo span{display:inline;font-size:11px;white-space:nowrap}}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script type="application/ld+json">${JSON.stringify(faq)}</script>
${ANALYTICS.head}
</head>
<body>
${docHeader(l, k => P[k])}
<main class="wrap">
<h1>${esc(T.h1)}</h1>
<p class="lead">${esc(T.lead)}</p>
${art ? '' : shot}
${T.s.map(([h, b]) => `<h2>${esc(h)}</h2>\n${body(b)}`).join('\n')}
<h2>${esc(U.faq)}</h2>
${T.q.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
${art ? shot + '\n' : ''}<div class="cta"><a class="b" href="${home}">${esc(U.dl)}</a><p>${esc(U.meta)}</p></div>
<p><a href="${HOME[l]}">${esc(U.more)}</a></p>
</main>
${docFooter(l)}
${ANALYTICS.body}
</body>
</html>
`;
    const out = path.join(site, P[l]);
    fs.mkdirSync(path.dirname(out), {recursive: true});
    fs.writeFileSync(out, html);
    console.log(P[l], '—', T.t);
  }
}
