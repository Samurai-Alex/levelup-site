// Full URLs: Git Bash turns /uk/ into a Windows path and IndexNow answers 422.
// The key is a public <key>.txt in the site root (the protocol requires it, not a secret).
import fs from 'node:fs';
import path from 'node:path';

const SITE = path.resolve(import.meta.dirname, '..'), HOST = 'levelup-tracker.com';
const key = fs.readdirSync(SITE).map(f => f.match(/^([0-9a-f]{32})\.txt$/)?.[1]).find(Boolean);
if (!key) throw new Error('немає файлу ключа <32 hex>.txt у корені сайту');
const args = process.argv.slice(2);
const urls = args.length ? args.map(u => new URL(u, `https://${HOST}`).href)
  : [...fs.readFileSync(path.join(SITE, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const r = await fetch('https://api.indexnow.org/indexnow', {method: 'POST', headers: {'Content-Type': 'application/json; charset=utf-8'},
  body: JSON.stringify({host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList: urls})});
console.log(`IndexNow: ${urls.length} адрес(ів) → ${r.status} ${r.statusText}`, (await r.text()).slice(0, 300));
