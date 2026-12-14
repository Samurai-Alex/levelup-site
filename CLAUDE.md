# levelup-tracker.com — LEVEL UP website

Instructions for an assistant working in this repo. This repo is public: write nothing here that should not be seen by everyone.
Service docs (deploy, counter, services, secrets locations, traps): private `../HabitTrackerApp/docs/site/` — read `README.md` there before publishing, deploying the counter or touching tracking.

## Working rules
- Answer the owner in Russian.
- Unclear → ask first. Any visible change: first reason as an experienced site designer-developer (what sells, what blocks downloads, phone, SEO), give an honest opinion, then 2–3 options with a recommendation; act after the owner picks.
- Site texts in four languages: Ukrainian, Russian, English, Polish.
- Style: dark background, green accent #1fb846, soft white text #ededed, secondary #8f948f (owner rejected milky #eadcc6), pixel headings and labels (Press Start 2P), body font Manrope. No emoji in the UI.
- Footer always links the documents. The phrase "information on the site is not a public offer" only in `terms.html` (removed from the footer at the owner's request).
- Prices and the buy button: object `SHOP` in `index.html`; changed only by the owner's decision.
- Never commit secrets. In documents the owner is just "LEVEL UP", contact support@levelup-tracker.com.
- Public pages describe only what the program really does; features that exist only in the private build of the app are never mentioned.
- Comments: only short English 'why' lines where code is easy to break; no Russian, no retelling the code.

## Sources and generated files
- `index.html` — home page and Russian version; markup only; texts in `tools/texts.mjs` (object `L`: uk/ru/en/pl, plus `mT`/`mD`/`oT`/`oD` for title, description, social), the build writes them into the markup and the current language into `const T`. Paths from the root (`/img/…`). First visit to `/` picks the browser language; the choice is kept in `localStorage.lang`.
- Doc pages (`about`, `terms`, `privacy`, `contact`, `news`, `delete-data`): edit `tools/docs/<name>.html` (four `<article data-l data-desc>`). Shared `docs.css`, `docs.js`; their `?v=`, analytics tags, header and footer are written by the build (`tools/site.mjs` holds languages, addresses, document titles, analytics).
- Search landing pages: texts in `tools/landing.mjs`, `tools/packs.mjs`, `tools/compare.mjs`.
- **After any edit of these sources run `node tools/pages.mjs`.** Never hand-edit `uk/`, `en/`, generated doc or landing pages, `sitemap.xml`.
- `img/<lang>/` — app screenshots and videos on demo data in each language's currency; `changes.js` — "What's new" list; `bg.js` — live background; `llms.txt` — facts for AI search engines, update together with site facts.

## Home page layout
Hero (title, buttons, badges), five LVL sections (quest card + screenshot in a green frame), "And also", install (Windows warning under a spoiler), "Who makes it", prices, reviews (form always open in a highlighted card, "Reviews" in the menu; the list shows above the form from three published reviews), FAQ, final call.

## Screenshots
`node tools/capture.mjs`. Check every image like a perfectionist designer: aligned widget columns, both states (done / not done) visible, no cut text, no other language or currency, no popups, no negative money. Found something — fix the demo in the script and reshoot.

## Local preview
Serve this folder on http://localhost:8776/ (`.claude/launch.json`, name `site`).

## Publishing
Commit in a branch, restore tag before larger changes. Push only on the owner's word, with
`git -c credential.helper= -c "credential.helper=!'C:/Program Files/GitHub CLI/gh.exe' auth git-credential" push origin main`
(plain `git push` hangs on a sign-in window). If rejected: `git fetch`, `git rebase origin/main` (GitHub adds its own `CNAME` commits).
Counter deploy (`tools/counter`) only from `main`, by the owner; tests: `node --test --test-concurrency=6 tools/counter`. Details in the private runbook.

## Consumers
The counter (`tools/counter/worker.js`, dl.levelup-tracker.com) serves other projects. Before changing a path, parameter, auth or response shape, update every consumer in step or ask its session to.
- levelup-bot (`src/admin.js`, `src/index.js`, `src/watch.js`): `GET /pending?key=` → JSON array `id, at, lang, name, stars, text` (also its health check); `POST /rv` with header `x-key`, form `id`, `ok` (1 publish, 0 delete) → plain text; `GET /report?key=&send=0[&all=1]` → plain text.
- LEVEL UP app (`app/js/feedback.js`): `GET /a?id=&v=[&s=onb,habit,done]` → 204; step keys must match `STEPS` in the worker.
- This site (`index.html`, `const CNT`): `/e?k=`, `/dl?from=`, `/reviews`, `POST /review`, `/count`, `/ver`.
- levelup-discord texts link `/dl?from=discord&v=src_…`.
