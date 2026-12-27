// Downloads freely licensed photos from Wikimedia Commons, as listed in games-sources.txt, into
// images-raw/_wikimedia/<subgenre>/, with their credits. Photos already there are kept.
// Usage: node scripts/games-photos.mjs   (then npm run images:games)
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { slug } from '../games/data.mjs';

const dir = fileURLToPath(new URL('../images-raw/_wikimedia/', import.meta.url));
const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(url, tries = 5) {
  for (let i = 1; ; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'PhotoFetchScript/1.0' } });
    if (res.ok) return res;
    if (i === tries || ![429, 500, 502, 503].includes(res.status)) throw new Error(`HTTP ${res.status}`);
    await wait(Math.max(2 ** i, Number(res.headers.get('retry-after')) || 0) * 1000);
  }
}
async function query(host, titles, params) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', titles: titles.slice(i, i + 50).join('|'), ...params });
    const { query: r } = await (await get(`https://${host}/w/api.php?${q}`)).json();
    const pages = new Map(r.pages.map(p => [p.title, p]));
    const moved = new Map([...(r.normalized || []), ...(r.redirects || [])].map(m => [m.from, m.to]));
    for (const t of titles.slice(i, i + 50)) { let to = t; for (let n = 0; n < 4 && moved.has(to); n++) to = moved.get(to); out.set(t, pages.get(to)); }
  }
  return out;
}

const wanted = [];
let sub = '';
for (const line of (await readFile(new URL('games-sources.txt', import.meta.url), 'utf8')).split('\n')) {
  if (/^\[/.test(line)) sub = line.slice(1, -1);
  else if (line.includes(' = ') && !line.startsWith('#')) { const [item, from] = line.split(' = '); wanted.push({ key: `${sub}/${slug(item)}`, from }); }
}
const creditsFile = dir + 'credits.json';
const credits = JSON.parse(await readFile(creditsFile, 'utf8').catch(() => '{}'));
const todo = [];
for (const w of wanted) if (credits[w.key]?.from !== w.from || !await access(dir + w.key + '.jpg').then(() => 1, () => 0)) todo.push(w);

const articles = await query('en.wikipedia.org', [...new Set(todo.map(w => w.from).filter(f => !f.startsWith('File:')))], { prop: 'pageimages', piprop: 'name', pilicense: 'free', pilimit: '50' });
for (const w of todo) w.file = w.from.startsWith('File:') ? w.from : articles.get(w.from)?.pageimage && 'File:' + articles.get(w.from).pageimage.replaceAll('_', ' ');
const files = await query('commons.wikimedia.org', [...new Set(todo.map(w => w.file).filter(Boolean))], { prop: 'imageinfo', iiprop: 'url|mime|extmetadata', iiurlwidth: '960' });

const text = html => (html || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const failed = [];
async function worker() {
  for (let w; (w = todo.shift());) {
    try {
      const info = w.file && files.get(w.file)?.imageinfo?.[0];
      if (!info) throw new Error('no free photo');
      const meta = info.extmetadata;
      const bytes = Buffer.from(await (await get(info.thumburl || info.url)).arrayBuffer());
      await mkdir(dir + w.key.split('/')[0], { recursive: true });
      await writeFile(dir + w.key + '.jpg', info.mime === 'image/jpeg' ? bytes : await sharp(bytes).flatten({ background: '#fff' }).jpeg({ quality: 92 }).toBuffer());
      credits[w.key] = { from: w.from, file: w.file, page: info.descriptionurl, artist: text(meta.Artist?.value).slice(0, 120) || 'Unknown', license: text(meta.LicenseShortName?.value), licenseUrl: meta.LicenseUrl?.value || '' };
      if (info.mime !== 'image/jpeg') console.log('not a JPEG:', w.key, info.mime);
    } catch (e) { failed.push(`${w.key} (${w.from}): ${e.message}`); }
  }
}
await worker(); // one at a time, as Wikimedia limits parallel downloads
await writeFile(creditsFile, JSON.stringify(credits, null, 1));
console.log(`${Object.keys(credits).length} photos ready.`);
if (failed.length) { console.log('No photo for:\n  ' + failed.join('\n  ')); process.exitCode = 1; }
