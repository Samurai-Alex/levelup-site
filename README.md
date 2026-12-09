# LEVEL UP — website

Source of [levelup-tracker.com](https://levelup-tracker.com), the site of LEVEL UP, a habit, finance and health tracker for Windows and Android.

A static site served by GitHub Pages. No build step for hosting: the HTML in this repo is what is served.

## Languages and generated pages
The site is in Russian (root), Ukrainian (`/uk/`) and English (`/en/`). Most pages are generated; edit the sources, then run:

```
node tools/pages.mjs
```

| Edit this | Generates |
|---|---|
| `index.html` (texts for all languages in the object `L`) | `uk/index.html`, `en/index.html` |
| `tools/docs/<name>.html` (one `<article>` per language) | `<name>.html`, `uk/<name>.html`, `en/<name>.html` |
| `tools/landing.mjs`, `tools/packs.mjs`, `tools/compare.mjs` | search landing pages in all languages |
| `changes.js` | the list on `news.html` |
| any of the above | `sitemap.xml` |

Do not edit generated pages by hand: the next run overwrites them.

## Preview locally
Serve the repo root with any static server, for example:

```
npx http-server -p 8776 .
```

and open http://localhost:8776/.

## Requirements
Node.js for the scripts in `tools/` (checked with Node 26). Screenshot scripts also need Chrome and ffmpeg.

## Contact
support@levelup-tracker.com
