// Bundles econ-dive/ into one self-contained HTML file (no server, no network) for phones.
import { readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises';

const dir = new URL('../econ-dive/', import.meta.url);
const read = name => readFile(new URL(name, dir), 'utf8');
const modules = ['figures', 'micro', 'questions', 'graphs', 'logic', 'sound'];

// Each module runs in its own scope; imports become destructuring from that scope.
function wrap(name, code) {
  const exported = [...code.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  return `const __m_${name} = (() => {\n${code.replace(/^export\s+/gm, '')}\nreturn { ${exported.join(', ')} };\n})();`;
}
function rewriteImports(code) {
  return code
    .replace(/^import\s*\{([^}]+)\}\s*from\s*["']\.\/(\w+)\.mjs["'];?/gm, (_, names, mod) => `const {${names}} = __m_${mod};`)
    .replace(/^import\s*\{([^}]+)\}\s*from\s*["']@vercel\/analytics["'];?/gm, (_, names) => `const {${names}} = __m_vercel_analytics;`);
}
// @vercel/analytics ships one plain ES module; its closing `export { ... }` block becomes the return value.
async function vercelAnalytics() {
  const code = (await readFile(new URL('../node_modules/@vercel/analytics/dist/index.mjs', import.meta.url), 'utf8'))
    .replace(/^\/\/# sourceMappingURL=.*$/m, '');
  const tail = code.match(/^export\s*\{([^}]*)\};?\s*$/m);
  if (!tail) throw new Error('Unexpected @vercel/analytics module shape');
  const names = tail[1].split(',').map(s => s.trim()).filter(s => s && !/\bas\s+default$/.test(s));
  return `const __m_vercel_analytics = (() => {\n${code.replace(tail[0], '')}\nreturn { ${names.join(', ')} };\n})();`;
}

const parts = [await vercelAnalytics()];
for (const name of modules) parts.push(wrap(name, rewriteImports(await read(name + '.mjs'))));
const app = rewriteImports(await read('app.mjs'));
if (/^\s*(import|export)\s/m.test(app)) throw new Error('Unbundled import/export left in app.mjs');
parts.push(`(() => {\n${app}\n})();`);
const missing = [...parts.join('\n').matchAll(/__m_(\w+)/g)].map(m => m[1]).filter(n => !modules.includes(n) && n !== 'vercel_analytics');
if (missing.length) throw new Error('Modules imported but not bundled: ' + [...new Set(missing)].join(', '));

const font = (await readFile(new URL('../public/assets/vt323-latin-400-normal.woff2', import.meta.url))).toString('base64');
const css = (await read('style.css')).replace("url('../public/assets/vt323-latin-400-normal.woff2')", `url(data:font/woff2;base64,${font})`);
let html = await read('index.html');
html = html.replace('<link rel="stylesheet" href="style.css">', `<style>\n${css}</style>`)
  .replace('<script type="module" src="app.mjs"></script>', () => `<script>\n"use strict";\n${parts.join('\n')}\n</script>`);
// Inline the krill art (costumes and favicon) so the page needs no other files. The pixel SVGs are one
// <path> per run of pixels; merging runs by colour and skipping base64 cuts them to about a third.
const packSvg = svg => {
  const runs = new Map();
  const body = svg.replace(/<path fill="([^"]+)" d="([^"]+)"\/>/g, (_, fill, d) => { runs.set(fill, (runs.get(fill) || '') + d); return ''; });
  const merged = body.replace('</svg>', [...runs].map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join('') + '</svg>');
  return 'data:image/svg+xml,' + merged.replace(/\s*\n\s*/g, '').replace(/"/g, "'").replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E');
};
for (const name of new Set(html.match(/\.\.\/public\/assets\/[\w-]+\.svg/g) || [])) {
  const uri = packSvg(await readFile(new URL('../public/assets/' + name.split('/').pop(), import.meta.url), 'utf8'));
  html = html.split(name).join(uri);
}
if (html.includes('../public/assets/')) throw new Error('A local asset path was left in the bundle');
if (html.includes('src="app.mjs"') || html.includes('href="style.css"')) throw new Error('Bundle placeholders not replaced');

await mkdir(new URL('dist/', dir), { recursive: true });
await writeFile(new URL('dist/comm171-econ-dive.html', dir), html);
await writeFile(new URL('dist/index.html', dir), html); // Vercel serves econ-dive/dist at /
// Real icon files at the site root, so search engines and home screens can fetch them (the inline one can't be).
for (const sub of ['icons/', 'root/']) // root/ holds robots.txt and sitemap.xml
  for (const f of await readdir(new URL(sub, dir))) await copyFile(new URL(sub + f, dir), new URL('dist/' + f, dir));
await mkdir(new URL('../public/econ/', dir), { recursive: true });
await writeFile(new URL('../public/econ/index.html', dir), html);
console.log(`Built econ-dive/dist/comm171-econ-dive.html and public/econ/index.html (${(html.length / 1024).toFixed(0)} KB)`);
