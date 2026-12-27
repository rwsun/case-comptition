// Copies games/ to the deployed site as /games. It is plain HTML, CSS and JavaScript, so nothing is bundled.
// Photos of items no longer in data.mjs are left out.
// Run after build-ib.mjs, which lays out ib-dive/dist (the folder Vercel serves).
import { cp } from 'node:fs/promises';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { genres, slug } from '../games/data.mjs';

const from = fileURLToPath(new URL('../games', import.meta.url)), to = fileURLToPath(new URL('../ib-dive/dist/games', import.meta.url));
const used = new Set(genres.flatMap(g => g.subgenres).flatMap(s => s.items.map(i => `${s.id}/${slug(i)}.webp`)));
const wanted = path => !basename(path).startsWith('.') && (!path.endsWith('.webp') || used.has(path.split(/[\\/]/).slice(-2).join('/')));
await cp(from, to, { recursive: true, filter: wanted });
console.log('Built ib-dive/dist/games/');
