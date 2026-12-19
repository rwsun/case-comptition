// Bundles ib-dive/ into one self-contained HTML file (no server, no network), like build-econ.mjs.
// Output stays in ib-dive/dist/: the IB edition is not wired into any deployed site yet.
import { readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises';

const dir = new URL('../ib-dive/', import.meta.url);
const read = name => readFile(new URL(name, dir), 'utf8');
// Dependency order: each module may only import the ones before it.
const modules = ['logic', 'sound', 'core', 'acct', 'adv', 'ev', 'dcf', 'merger', 'lbo', 'fit', 'teasers', 'cases', 'sizing', 'drills', 'clubs', 'learn', 'sections'];

// Each module runs in its own scope; imports become destructuring from that scope.
function wrap(name, code) {
  const exported = [...code.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  return `const __m_${name} = (() => {\n${code.replace(/^export\s+/gm, '')}\nreturn { ${exported.join(', ')} };\n})();`;
}
const rewriteImports = code => code.replace(/^import\s*\{([^}]+)\}\s*from\s*["']\.\/(\w+)\.mjs["'];?/gm, (_, names, mod) => `const {${names}} = __m_${mod};`);

const parts = [], done = new Set();
for (const name of modules) {
  const code = rewriteImports(await read(name + '.mjs'));
  if (/^\s*(import|export)\s*[{*]/m.test(code)) throw new Error(`Unsupported import/export form in ${name}.mjs`);
  for (const m of code.matchAll(/__m_(\w+)/g)) if (!done.has(m[1])) throw new Error(`${name}.mjs imports ${m[1]} before it is bundled`);
  parts.push(wrap(name, code)); done.add(name);
}
const app = rewriteImports(await read('app.mjs'));
if (/^\s*(import|export)\s/m.test(app)) throw new Error('Unbundled import/export left in app.mjs');
for (const m of app.matchAll(/__m_(\w+)/g)) if (!done.has(m[1])) throw new Error('app.mjs imports an unbundled module: ' + m[1]);
parts.push(`(() => {\n${app}\n})();`);

const font = (await readFile(new URL('../public/assets/vt323-latin-400-normal.woff2', import.meta.url))).toString('base64');
const css = (await read('style.css')).replace("url('../public/assets/vt323-latin-400-normal.woff2')", `url(data:font/woff2;base64,${font})`);
let html = await read('index.html');
html = html.replace('<link rel="stylesheet" href="style.css">', `<style>\n${css}</style>`)
  .replace('<script type="module" src="app.mjs"></script>', () => `<script>\n"use strict";\n${parts.join('\n')}\n</script>`);
// Inline the krill art (costumes and favicon), merging pixel runs by colour, as build-econ.mjs does.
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
await writeFile(new URL('dist/index.html', dir), html);
for (const f of await readdir(new URL('icons/', dir))) await copyFile(new URL('icons/' + f, dir), new URL('dist/' + f, dir));
console.log(`Built ib-dive/dist/index.html (${(html.length / 1024).toFixed(0)} KB)`);
