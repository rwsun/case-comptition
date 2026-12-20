// Bundles ib-dive/ into one self-contained HTML file, like build-econ.mjs, and lays out the deployed site:
// Vercel serves ib-dive/dist (see vercel.json), so the IB edition is the main page at /, and the econ edition
// (built first by build-econ.mjs) is copied to /econ/.
import { readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises';
import { minifyJs, minifyCss } from './minify.mjs';

const dir = new URL('../ib-dive/', import.meta.url);
const read = name => readFile(new URL(name, dir), 'utf8');
// Dependency order: each module may only import the ones before it.
const modules = ['logic', 'sound', 'core', 'acct', 'adv', 'ev', 'dcf', 'merger', 'lbo', 'fit', 'teasers', 'cases', 'sizing', 'drills', 'clubs', 'learn', 'treadmill', 'sections'];

// Each module runs in its own scope; imports become destructuring from that scope.
function wrap(name, code) {
  const exported = [...code.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  return `const __m_${name} = (() => {\n${code.replace(/^export\s+/gm, '')}\nreturn { ${exported.join(', ')} };\n})();`;
}
const rewriteImports = code => code
  .replace(/^import\s*\{([^}]+)\}\s*from\s*["']\.\/(\w+)\.mjs["'];?/gm, (_, names, mod) => `const {${names}} = __m_${mod};`)
  .replace(/^import\s*\{([^}]+)\}\s*from\s*["']@vercel\/analytics["'];?/gm, (_, names) => `const {${names}} = __m_vercel_analytics;`);
// @vercel/analytics ships one plain ES module; its closing `export { ... }` block becomes the return value.
async function vercelAnalytics() {
  const code = (await readFile(new URL('../node_modules/@vercel/analytics/dist/index.mjs', import.meta.url), 'utf8')).replace(/^\/\/# sourceMappingURL=.*$/m, '');
  const tail = code.match(/^export\s*\{([^}]*)\};?\s*$/m);
  if (!tail) throw new Error('Unexpected @vercel/analytics module shape');
  const names = tail[1].split(',').map(s => s.trim()).filter(s => s && !/\bas\s+default$/.test(s));
  return `const __m_vercel_analytics = (() => {\n${code.replace(tail[0], '')}\nreturn { ${names.join(', ')} };\n})();`;
}

const parts = [await vercelAnalytics()], done = new Set(['vercel_analytics']);
for (const name of modules) {
  const code = rewriteImports(await read(name + '.mjs'));
  if (/^\s*(import|export)\s*[{*]/m.test(code)) throw new Error(`Unsupported import/export form in ${name}.mjs`);
  for (const m of code.matchAll(/__m_(\w+)/g)) if (!done.has(m[1])) throw new Error(`${name}.mjs imports ${m[1]} before it is bundled`);
  parts.push(wrap(name, code)); done.add(name);
}
const app = rewriteImports(await read('app.mjs'));
if (/^\s*(import|export)\s/m.test(app)) throw new Error('Unbundled import/export left in app.mjs');
for (const m of app.matchAll(/__m_(\w+)/g)) if (!done.has(m[1])) throw new Error('app.mjs imports an unbundled module: ' + m[1]);
// Vercel Web Analytics is added here, not in app.mjs, so the unbuilt ib-dive/ still runs as plain ES modules
// (a bare "@vercel/analytics" import breaks it in Live Server or any static server).
parts.push('__m_vercel_analytics.inject();');
parts.push(`(() => {\n${app}\n})();`);

const font = (await readFile(new URL('../public/assets/vt323-latin-400-normal.woff2', import.meta.url))).toString('base64');
const css = minifyCss(await read('style.css')).replace("url('../public/assets/vt323-latin-400-normal.woff2')", `url(data:font/woff2;base64,${font})`);
let html = await read('index.html');
// Smaller download: comments and indentation go. Refuse to ship anything that no longer parses.
const script = parts.join('\n'), small = minifyJs(script);
for (const [name, js] of [['bundle', script], ['minified bundle', small]]) { try { new Function(js); } catch (e) { throw new Error(`The ${name} does not parse: ${e.message}`); } }
// Tolerant of formatters (Prettier writes `<link ... />` and may reflow attributes).
html = html.replace(/<link\s+rel="stylesheet"\s+href="style\.css"\s*\/?>/, () => `<style>\n${css}</style>`)
  .replace(/<script\s+type="module"\s+src="app\.mjs"\s*><\/script>/, () => `<script>\n"use strict";\n${small}\n</script>`);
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
// Icons, robots.txt and sitemap.xml at the site root.
for (const sub of ['icons/', 'root/'])
  for (const f of await readdir(new URL(sub, dir))) await copyFile(new URL(sub + f, dir), new URL('dist/' + f, dir));
// The econ edition moves from / to /econ/: point its canonical link, og:url and structured data there.
const econDist = new URL('../econ-dive/dist/', import.meta.url);
const econ = await readFile(new URL('index.html', econDist), 'utf8').catch(() => { throw new Error('Build the econ edition first: node scripts/build-econ.mjs'); });
const econMoved = econ.replaceAll('https://www.rencase.com/"', 'https://www.rencase.com/econ/"');
if (econMoved === econ) throw new Error('The econ page has no rencase.com root links to move to /econ/');
await mkdir(new URL('dist/econ/', dir), { recursive: true });
await writeFile(new URL('dist/econ/index.html', dir), econMoved);
for (const f of await readdir(new URL('../econ-dive/icons/', import.meta.url))) await copyFile(new URL('../econ-dive/icons/' + f, import.meta.url), new URL('dist/econ/' + f, dir));
console.log(`Built ib-dive/dist/index.html (${(html.length / 1024).toFixed(0)} KB) and ib-dive/dist/econ/ (the econ edition)`);
