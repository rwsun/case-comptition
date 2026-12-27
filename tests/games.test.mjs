import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { genres, slug } from '../games/data.mjs';
import { newGame, begin, raise, pass, take, give, canBid, canPass } from '../games/rules.mjs';

const ITEMS = Array.from({ length: 10 }, (_, i) => `Item ${i}`);
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const game = (first = 0) => {
  const g = newGame(['A', 'B'], ITEMS);
  // Deal again until the coin lands on the side this test needs.
  return g.first === first ? g : game(first);
};
// Plays one bidding item so that `winner` pays `price`.
function win(g, winner, price) {
  begin(g);
  assert.equal(g.phase, 'bid');
  if (g.turn !== winner) raise(g, 1);
  raise(g, price); pass(g);
}

test('games data: 6 subgenres, each with 40 or more items (20 or more for Hunger Games and Marvel) and distinct photo names', () => {
  const subs = genres.flatMap(g => g.subgenres);
  assert.equal(subs.length, 6);
  for (const s of subs) { assert.ok(s.items.length >= (['hunger-games', 'marvel'].includes(s.id) ? 20 : 40), s.name); assert.equal(new Set(s.items.map(slug)).size, s.items.length, s.name); }
  for (const s of subs) for (const i of s.items) assert.match(slug(i), /^[a-z]+(-[a-z]+)*$/);
  assert.equal(slug('Jalapeños'), 'jalapenos');
  assert.equal(slug('Tony Stark (Iron Man)'), 'tony-stark');
});

test('games: the starter must open at $1 or more, a pass hands it over, and the starter switches every item', () => {
  for (const first of [0, 1]) {
    const g = game(first);
    for (let i = 0; i < 6; i++) {
      assert.equal(g.starter, (first + i) % 2);
      const s = g.starter;
      begin(g);
      assert.deepEqual([g.turn, g.bid, canPass(g)], [s, 0, false]);
      assert.throws(() => pass(g), /must bid/); assert.throws(() => raise(g, 0));
      raise(g, 1); assert.equal(g.turn, 1 - s); pass(g);
      assert.deepEqual([g.last.who, g.last.price], [s, 1]);
    }
  }
});

test('games: only the winner pays, turns alternate, and bids stay in range', () => {
  const g = game(0);
  begin(g);
  raise(g, 1); assert.equal(g.turn, 1);
  assert.throws(() => raise(g, 1)); assert.throws(() => raise(g, 21)); assert.throws(() => raise(g, 2.5));
  raise(g, 5); assert.equal(g.turn, 0);
  raise(g, 20); assert.equal(g.turn, 1);
  assert.equal(canBid(g), false, "can't beat $20");
  assert.throws(() => raise(g, 21));
  pass(g);
  assert.deepEqual(g.players.map(p => p.money), [0, 20]);
  assert.throws(() => pass(g), /Not allowed/);
});

test('games: a player at $0 never bids; the other takes it for $1 or gives it away, even on their start', () => {
  const g = game(0);
  win(g, 0, 20);
  begin(g); assert.equal(g.phase, 'choice'); assert.equal(g.turn, 1);
  give(g); assert.deepEqual([g.last.who, g.last.price], [0, 0]);
  assert.equal(g.starter, 0);
  begin(g); assert.equal(g.phase, 'choice'); assert.equal(g.turn, 1);
  take(g); assert.deepEqual([g.last.who, g.last.price, g.players[1].money], [1, 1, 19]);
});

test('games: with both at $0 the rest go free in turn, skipping a full player', () => {
  const g = game(0);
  win(g, 0, 20); // A at $0
  begin(g); take(g); begin(g); take(g); // B has 2
  g.players[1].money = 1; // B's last dollar
  begin(g); take(g);
  const got = [];
  while (g.phase !== 'done') { assert.equal(g.mode, 'auto'); assert.equal(g.bid, 0); got.push(g.turn); begin(g); }
  assert.deepEqual(got, [0, 1, 0, 1, 0, 0]);
  assert.deepEqual(g.players.map(p => p.items.length), [5, 5]);
});

test('games: after 5 items the rest go to the other player for $1 each, then free', () => {
  const g = game(0);
  g.players[1].money = 3;
  for (let i = 0; i < 5; i++) { begin(g); if (g.turn === 1) raise(g, 1); raise(g, g.bid + 1); pass(g); }
  assert.equal(g.players[0].items.length, 5);
  const paid = [];
  while (g.phase !== 'done') { assert.equal(g.mode, 'auto'); assert.equal(g.turn, 1); begin(g); paid.push(g.last.price); }
  assert.deepEqual(paid, [1, 1, 1, 0, 0]);
});

test('games: 5,000 random games always end 5 to 5 with every item used once and no debt', () => {
  const any = n => Math.floor(Math.random() * n);
  for (let n = 0; n < 5000; n++) {
    const g = newGame(['A', 'B'], ITEMS);
    for (let steps = 0; g.phase !== 'done'; steps++) {
      assert.ok(steps < 500);
      if (g.phase === 'next') begin(g);
      else if (g.phase === 'choice') (any(2) ? take : give)(g);
      else if (!canPass(g) || (canBid(g) && any(3))) raise(g, g.bid + 1 + any(g.players[g.turn].money - g.bid));
      else pass(g);
      for (const p of g.players) assert.ok(p.money >= 0 && p.items.length <= 5);
    }
    for (const p of g.players) assert.equal(20 - p.items.reduce((s, i) => s + i.price, 0), p.money);
    assert.deepEqual(g.players.flatMap(p => p.items.map(i => i.item)).sort(), ITEMS);
  }
});

test('games page: noindex, unlisted, and separate from the rest of the site', () => {
  const html = read('games/index.html');
  assert.match(html, /<meta name="robots" content="noindex/);
  assert.match(read('vercel.json'), /build-ib\.mjs && node scripts\/build-games\.mjs/);
  assert.match(read('.gitignore'), /^images-raw\/$/m);
  for (const f of ['ib-dive/index.html', 'ib-dive/app.mjs', 'econ-dive/index.html', 'econ-dive/app.mjs', 'ib-dive/root/sitemap.xml', 'ib-dive/root/robots.txt', 'econ-dive/root/sitemap.xml', 'econ-dive/root/robots.txt'])
    assert.doesNotMatch(read(f), /\/games\b/, f);
  for (const f of ['games/index.html', 'games/app.mjs', 'games/style.css'])
    for (const [, path] of read(f).matchAll(/(?:src|href)="(\/[^"]*)"/g)) assert.match(path, /^\/games\//, `${f} loads ${path}`);
});

test('games: each game deals 10 random items, and a rematch deals 10 new ones', () => {
  const pool = genres[0].subgenres[0].items, seen = new Set();
  for (let n = 0; n < 300; n++) {
    const a = newGame(['A', 'B'], pool), b = newGame(['A', 'B'], pool, { skip: a.order });
    assert.equal(new Set(a.order).size, 10);
    assert.equal(new Set([...a.order, ...b.order]).size, 20);
    a.order.forEach(i => seen.add(i));
  }
  assert.equal(seen.size, pool.length, 'every item in the pool comes up');
});

test('games photos: every item has one, and every Wikimedia photo is credited', () => {
  const credits = JSON.parse(read('games/credits.json')), page = read('games/credits.html');
  assert.match(page, /noindex/);
  for (const s of genres.flatMap(g => g.subgenres)) for (const i of s.items)
    assert.ok(existsSync(new URL(`../games/images/${s.id}/${slug(i)}.webp`, import.meta.url)), `${s.id}/${slug(i)}`);
  for (const c of Object.values(credits)) assert.ok(c.license && page.includes(c.page.replace(/[&<>"]/g, x => `&#${x.charCodeAt(0)};`)), c.item);
});

test('games photos: every photo in use is under 100KB, and the build leaves out unused ones', () => {
  const dir = new URL('../games/images/', import.meta.url);
  if (!existsSync(dir)) return;
  assert.match(read('scripts/build-games.mjs'), /used\.has/);
  const known = new Set(genres.flatMap(g => g.subgenres).flatMap(s => s.items.map(i => `${s.id}/${slug(i)}.webp`)));
  for (const sub of readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()))
    for (const f of readdirSync(new URL(sub.name + '/', dir)).filter(f => !f.startsWith('.'))) {
      if (!known.has(`${sub.name}/${f}`)) continue;
      assert.ok(readFileSync(new URL(`${sub.name}/${f}`, dir)).length < 100_000, f);
    }
});
