// Turns raw photos into square 600px WebP files under 100KB in games/images/<subgenre>/.
// Your own photos in images-raw/<subgenre>/ win over the Wikimedia ones in images-raw/_wikimedia/<subgenre>/
// (see games-photos.mjs). For food, the cut-outs in images-raw/_cutout/ (see games-cutout.swift) stand in for the
// Wikimedia originals, so food sits on white. Also writes games/credits.html for the Wikimedia photos in use.
// Usage: npm run images:games   (then npm run build)
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { genres, slug } from '../games/data.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const [from = join(root, 'images-raw'), to = join(root, 'games/images')] = process.argv.slice(2);
const SIZE = 600, MAX_BYTES = 100_000, TYPES = /^\.(jpe?g|jfif|png|webp|avif)$/i;

// Is the photo already on white? Checks the four corners.
async function onWhite(file) {
  const { data, info } = await sharp(file).rotate().flatten({ background: '#fff' }).toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: c } = info;
  return [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]].every(([x, y]) => [0, 1, 2].every(k => data[(y * w + x) * c + k % c] > 238));
}

async function convert(file, person) {
  const input = sharp(file).rotate(); // honour the camera's rotation
  const { width, height } = (await sharp(file).metadata()).autoOrient;
  // Tall photos of characters keep the top, where the head is. The rest keep the most eye-catching part.
  const position = person && height > width ? 'top' : sharp.strategy.attention;
  // Food on white is shown whole: trim the empty edges, then center it with an even margin.
  const square = !person && await onWhite(file)
    ? await sharp(await input.flatten({ background: '#fff' }).trim({ background: '#fff', threshold: 12 }).png().toBuffer())
      .resize(SIZE - 60, SIZE - 60, { fit: 'contain', background: '#fff' }).extend({ top: 30, bottom: 30, left: 30, right: 30, background: '#fff' }).png().toBuffer()
    : await input.resize(SIZE, SIZE, { fit: 'cover', position }).flatten({ background: '#333333' }).png().toBuffer();
  for (let quality = 80; quality >= 10; quality -= 6) {
    const out = await sharp(square).webp({ quality }).toBuffer();
    if (out.length < MAX_BYTES) return { out, small: Math.min(width, height) < SIZE };
  }
  throw new Error('could not get it under 100KB');
}

const wiki = join(from, '_wikimedia'), json = file => readFile(file, 'utf8').then(JSON.parse, () => ({}));
const sources = await json(join(wiki, 'credits.json')), creditsFile = join(root, 'games/credits.json');
const credits = await json(creditsFile);
let made = 0, failed = 0;
const missing = [], notes = [];
for (const sub of genres.flatMap(g => g.subgenres)) {
  const list = async dir => (await readdir(dir).catch(() => [])).filter(f => !f.startsWith('.'));
  const files = await list(join(from, sub.id)), wikiFiles = await list(join(wiki, sub.id));
  const cutouts = await list(join(from, '_cutout', sub.id));
  const used = new Set();
  for (const item of sub.items) {
    const name = slug(item), key = `${sub.id}/${name}`, matches = files.filter(f => slug(parse(f).name) === name && TYPES.test(parse(f).ext));
    const own = matches.length > 0;
    if (!own && wikiFiles.includes(name + '.jpg') && sources[key]) matches.push(name + '.jpg');
    if (!matches.length) { missing.push(`${sub.id}/${name}`); continue; }
    matches.forEach(f => used.add(f));
    if (matches.length > 1) notes.push(`${sub.id}/${name}: found ${matches.join(' and ')}, used ${matches[0]}`);
    try {
      const { out, small } = await convert(own ? join(from, sub.id, matches[0]) : cutouts.includes(name + '.png') ? join(from, '_cutout', sub.id, name + '.png') : join(wiki, sub.id, matches[0]), genres[0].subgenres.includes(sub));
      await mkdir(join(to, sub.id), { recursive: true });
      await writeFile(join(to, sub.id, `${name}.webp`), out);
      if (small) notes.push(`${sub.id}/${matches[0]}: smaller than ${SIZE}px, so it may look soft`);
      if (own) delete credits[key]; else credits[key] = { item, ...sources[key] };
      made++;
    } catch (e) { failed++; notes.push(`${sub.id}/${matches[0]}: FAILED, ${e.message}`); }
  }
  for (const f of files) if (!used.has(f)) notes.push(`${sub.id}/${f}: ignored, the name or file type doesn't match an item`);
}
for (const key of Object.keys(credits)) if (!genres.some(g => g.subgenres.some(s => s.items.some(i => `${s.id}/${slug(i)}` === key)))) delete credits[key];
if (process.argv.length === 2) {
  // A checklist of photos still from Wikimedia (actors, and food): a Google Images search and the filename to save as.
  const todo = genres.flatMap(g => g.subgenres).map(s => [s, s.items.filter(i => credits[`${s.id}/${slug(i)}`])]).filter(([, items]) => items.length);
  await writeFile(join(from, 'character-checklist.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Photo checklist</title>
<style>body{font:16px Arial;max-width:760px;margin:24px auto;padding:0 16px}td{padding:4px 12px 4px 0}input{width:260px;font:14px monospace}</style>
<h1>Photo checklist</h1>
<p>The movie characters still show actors. The food already has photos, so only replace ones you don't like.</p>
<p>Click a name to search, save the photo in the folder shown under the filename in the box, then run <code>npm run images:games</code> and <code>npm run build</code>. Finished ones drop off this list.</p>
${todo.map(([s, items]) => `<h2>${s.name} (${items.length} left)</h2><p>Folder: <code>images-raw/${s.id}/</code></p><table>${items.map(i => `<tr><td><a target="_blank" rel="noreferrer" href="https://www.google.com/search?udm=2&q=${encodeURIComponent(genres[0].subgenres.includes(s) ? `${i} ${s.name} movie character` : `${i} white background`)}">${i}</a></td><td><input readonly onclick="this.select()" value="${slug(i)}.jpg"></td></tr>`).join('')}</table>`).join('\n')}
`);
  const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const line = c => `<li>${esc(c.item)}: <a href="${esc(c.page)}">${esc(c.file.slice(5))}</a> by ${esc(c.artist)}, ${c.licenseUrl ? `<a href="${esc(c.licenseUrl)}">${esc(c.license)}</a>` : esc(c.license)}</li>`;
  const groups = genres.flatMap(g => g.subgenres).map(s => [s.name, Object.keys(credits).filter(k => k.startsWith(s.id + '/')).sort().map(k => line(credits[k]))]).filter(([, lines]) => lines.length);
  await writeFile(creditsFile, JSON.stringify(credits, null, 1) + '\n');
  await writeFile(join(root, 'games/credits.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Photo credits</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/games/style.css">
</head>
<body>
<main class="credits">
<h1>Photo credits</h1>
<p><a href="/games">Back</a></p>
<p>Photos from Wikimedia Commons, cropped and resized. Food photos are cut out and placed on white.</p>
${groups.map(([name, lines]) => `<h2>${esc(name)}</h2>\n<ul>\n${lines.join('\n')}\n</ul>`).join('\n')}
</main>
</body>
</html>
`);
}
console.log(`Made ${made} photos.`);
if (notes.length) console.log('\nCheck these:\n  ' + notes.join('\n  '));
if (missing.length) console.log(`\nNo raw photo for ${missing.length}:\n  ` + missing.join('\n  '));
if (failed) process.exitCode = 1;
