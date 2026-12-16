import test from 'node:test';
import assert from 'node:assert/strict';
import { WEEKS } from '../econ-dive/questions.mjs';
import { renderGraph } from '../econ-dive/graphs.mjs';
import { freshState, loadState, saveState, startRound, viewQuestion, answerCurrent, advance, finishRound, pickVariant, DEPTH_STEP, ROUND_SIZE, STORAGE_KEY, COMBO, comboStep, MAX_DEPTH, ZONES, BOSS_BONUS, bossSlot, TREASURES, SKINS, startDaily, dailyStreak, DAILY_SIZE, seededRng, isMath, conceptGroups } from '../econ-dive/logic.mjs';

function seeded(seed = 7) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };

function playRound(state, weekIndex, rng, pick) {
  startRound(state, WEEKS, weekIndex, rng);
  const seen = [];
  for (let k = 0; k < ROUND_SIZE; k++) {
    const v = viewQuestion(WEEKS, state.round);
    seen.push(v.id);
    answerCurrent(state, WEEKS, pick(v, k));
    advance(state);
  }
  return { summary: finishRound(state, WEEKS), seen };
}
const right = v => v.correct;

test('bank: weeks in order, 10 slots, 3+ variants, well-formed questions', () => {
  assert.deepEqual(WEEKS.map(w => w.id), [2, 3, 4, 5, 7, 8, 12, 13, 14, 15, 16, 17, 18, 19]);
  assert.deepEqual(WEEKS.filter(w => w.pre).map(w => w.id), [2, 3, 4, 5, 7, 8], 'pre-midterm weeks come first');
  for (const w of WEEKS) {
    assert.equal(w.slots.length, 10, `week ${w.id}`);
    for (const [s, variants] of w.slots.entries()) {
      assert.ok(variants.length >= 3, `week ${w.id} slot ${s + 1} has ${variants.length}`);
      for (const q of variants) {
        assert.equal(q.o.length, 4, q.q);
        assert.equal(new Set(q.o).size, 4, `duplicate options: ${q.q}`);
        const correct = q.a ?? 0;
        assert.ok(correct >= 0 && correct < 4);
        for (const n of q.n) assert.ok(n >= 0 && n < 4 && n !== correct, `bad near index: ${q.q}`);
        assert.ok(q.e.length > 20 && q.e.length <= 170, `explanation length ${q.e.length}: ${q.q}`);
        if (q.g) assert.ok(renderGraph(q.g).svg.startsWith('<svg'), `graph: ${q.q}`);
      }
    }
  }
  const bank = WEEKS.filter(w => w.id !== 19);
  const unique = new Set(bank.flatMap(w => w.slots.flat().map(q => q.q)));
  assert.equal(unique.size, bank.length * 10 * 3, 'every question outside the mixed review is distinct');
});

test('graphs: required types render with labels', () => {
  assert.match(renderGraph({ t: 'adas', from: 'lr', ad: -1 }).svg, /LRAS/);
  assert.match(renderGraph({ t: 'adas', from: 'lr', ad: -1 }).caption, /AD shifts left: P falls, Y falls \(recessionary gap\)/);
  assert.match(renderGraph({ t: 'adas', from: 'lr', ad: 1, then: { sras: 'toYP' } }).caption, /Y back to YP, P rises/);
  assert.match(renderGraph({ t: 'adas', from: 'lr', ad: -1, sras: -1 }).caption, /P unchanged/);
  assert.match(renderGraph({ t: 'trade', mode: 'tariff' }).svg, /PW \+ t/);
  assert.match(renderGraph({ t: 'money', ms: 1 }).caption, /MS shifts right: r falls/);
  assert.match(renderGraph({ t: 'money', ms: 1, then: { md: 1 } }).caption, /returns to r₁/);
  assert.match(renderGraph({ t: 'fx', s: 1, cur: 'US$', other: 'yen' }).caption, /depreciates/);
});

test('grading: correct sinks most, near rises a little, far rises more', () => {
  assert.ok(DEPTH_STEP.correct > 0 && DEPTH_STEP.near < 0 && DEPTH_STEP.far < DEPTH_STEP.near);
  const state = freshState();
  startRound(state, WEEKS, 0, seeded(3));
  const v = viewQuestion(WEEKS, state.round);
  assert.equal(answerCurrent(state, WEEKS, v.correct).grade, 'correct');
  assert.equal(state.depth, DEPTH_STEP.correct);
  advance(state);
  const v2 = viewQuestion(WEEKS, state.round);
  const near = v2.near[0];
  if (near != null) { assert.equal(answerCurrent(state, WEEKS, near).grade, 'near'); assert.equal(state.depth, DEPTH_STEP.correct + DEPTH_STEP.near); advance(state); }
  const v3 = viewQuestion(WEEKS, state.round);
  const far = [0, 1, 2, 3].find(k => k !== v3.correct && !v3.near.includes(k));
  const before = state.depth;
  assert.equal(answerCurrent(state, WEEKS, far).grade, 'far');
  assert.equal(state.depth, Math.max(0, before + DEPTH_STEP.far));
});

test('round logic: all 10 right clears the week and points to the next one; every week is open', () => {
  const state = freshState(), rng = seeded(11);
  const { summary } = playRound(state, 0, rng, right);
  assert.equal(summary.passed, true);
  assert.equal(summary.score, 10);
  assert.equal(state.cleared[WEEKS[0].id], true);
  assert.equal(summary.nextWeek, 1);
  for (let w = 0; w < WEEKS.length; w++) assert.equal(startRound(freshState(), WEEKS, w, rng).week, w, 'a fresh player can start any week');
  assert.throws(() => startRound(state, WEEKS, WEEKS.length, rng), /No such week/);
});

test('round logic: one wrong repeats the week with different questions on the same concepts', () => {
  const state = freshState(), rng = seeded(5);
  const wrongOnce = (v, k) => k === 6 ? (v.correct + 1) % 4 : v.correct;
  const first = playRound(state, 0, rng, wrongOnce);
  assert.equal(first.summary.passed, false);
  assert.equal(first.summary.score, 9);
  assert.equal(first.summary.missed.length, 1);
  assert.equal(first.summary.nextWeek, 0);
  assert.equal(state.cleared[WEEKS[0].id], undefined);
  const slots = ids => ids.map(id => id.split('-').slice(0, 2).join('-')).sort();
  for (let attempt = 0; attempt < 20; attempt++) {
    const prev = playRound(state, 0, rng, wrongOnce);
    const again = playRound(state, 0, rng, right);
    assert.deepEqual(slots(again.seen), slots(prev.seen), 'same 10 concepts');
    const prevBySlot = Object.fromEntries(prev.seen.map(id => [id.slice(0, -2), id]));
    for (const id of again.seen) assert.notEqual(id, prevBySlot[id.slice(0, -2)], 'each concept uses a different variant');
    assert.equal(again.summary.passed, true);
  }
});

test('full game: clearing every week in order finishes the dive', () => {
  const state = freshState(), rng = seeded(21);
  for (let w = 0; w < WEEKS.length; w++) {
    const { summary } = playRound(state, w, rng, right);
    assert.equal(summary.passed, true);
    assert.equal(summary.finished, w === WEEKS.length - 1);
  }
  // 80 right in a row: the combo grows to its cap, and the sub stops at the sea floor.
  let expected = BOSS_BONUS * WEEKS.length; for (let k = 1; k <= WEEKS.length * 10; k++) expected += comboStep(k);
  assert.equal(state.depth, Math.min(MAX_DEPTH, expected));
  assert.equal(state.combo, WEEKS.length * 10);
});

test('depth never goes above the surface', () => {
  const state = freshState(), rng = seeded(9);
  playRound(state, 0, rng, v => [0, 1, 2, 3].find(k => k !== v.correct && !v.near.includes(k)) ?? (v.correct + 1) % 4);
  assert.equal(state.depth, 0);
});

test('pickVariant never repeats the previous variant', () => {
  const rng = seeded(2);
  for (let i = 0; i < 500; i++) { const prev = i % 3; assert.notEqual(pickVariant(3, prev, rng), prev); }
});

test('storage: saves, restores mid-round, survives broken or blocked storage', () => {
  const store = memory(), state = freshState();
  startRound(state, WEEKS, 0, seeded(4));
  answerCurrent(state, WEEKS, viewQuestion(WEEKS, state.round).correct);
  assert.equal(saveState(store, state), true);
  const back = loadState(store);
  assert.deepEqual(back.round, state.round);
  assert.equal(back.depth, DEPTH_STEP.correct);
  store.setItem(STORAGE_KEY, '{not json');
  assert.deepEqual(loadState(store), freshState());
  const blocked = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceeded'); } };
  assert.deepEqual(loadState(blocked), freshState());
  assert.equal(saveState(blocked, state), false);
  assert.deepEqual(loadState(null), freshState());
});

test('site root serves Econ Dive and the krill game moves to /krill', async () => {
  const { default: worker } = await import('../src/worker.mjs');
  const seen = [];
  const env = { ASSETS: { fetch: async req => { seen.push(new URL(req.url).pathname); return new Response('<!DOCTYPE html><title>Econ Dive</title>', { headers: { 'Content-Type': 'text/html' } }); } } };
  const root = await worker.fetch(new Request('http://localhost:3051/'), env, {});
  assert.equal(root.status, 200);
  assert.equal(seen[0], '/econ/');
  assert.match(await root.text(), /Econ Dive/);
  const krill = await worker.fetch(new Request('http://localhost:3051/krill'), env, {});
  assert.equal(krill.status, 200);
  const html = await krill.text();
  assert.ok(html.includes('Krillion Game') && html.includes('href="/krill?lang=zh"'));
});

test('practice-style extras: question graphs, tables and draw prompts are well formed', () => {
  let qGraphs = 0, tables = 0, draws = 0;
  for (const w of WEEKS.filter(w => w.id !== 19)) for (const variants of w.slots) for (const q of variants) {
    if (q.qg) { qGraphs++; assert.ok(renderGraph(q.qg).svg.startsWith('<svg'), q.q); }
    if (q.tb) { tables++; assert.ok(q.tb.length >= 2 && q.tb.every(r => r.length === q.tb[0].length), q.q); }
    if (q.d) { draws++; assert.match(q.q, /^Draw/, 'a draw question says so up front'); assert.ok(q.g, 'a draw question shows the correct graph after'); }
  }
  assert.ok(qGraphs >= 15 && tables >= 10 && draws >= 15, `${qGraphs} graphs, ${tables} tables, ${draws} draws`);
  const hi = renderGraph({ t: 'plot', xr: 10, yr: 10, areas: [{ l: 'd', p: [[1, 1], [2, 1], [2, 2]] }], hi: ['d'] }).svg;
  assert.match(hi, /#ffd16655/, 'answer graph fills the correct areas');
});

test('combo dives: each right answer in a row sinks further, capped, and a miss resets it', () => {
  assert.deepEqual([1, 2, 3, 7, 12].map(comboStep), [120, 140, 160, 240, 240]);
  const state = freshState();
  startRound(state, WEEKS, 0, seeded(5));
  const depths = [];
  for (let k = 0; k < 3; k++) { answerCurrent(state, WEEKS, viewQuestion(WEEKS, state.round).correct); depths.push(state.depth); advance(state); }
  assert.deepEqual(depths, [120, 260, 420]);
  assert.equal(state.combo, 3);
  const v = viewQuestion(WEEKS, state.round);
  const res = answerCurrent(state, WEEKS, (v.correct + 1) % 4);
  assert.equal(state.combo, 0); assert.equal(res.lostCombo, 3);
  advance(state);
  assert.equal(answerCurrent(state, WEEKS, viewQuestion(WEEKS, state.round).correct).delta, DEPTH_STEP.correct, 'a new combo starts from the base step');
});

test('depth zones: each zone is announced once, the first time the sub passes it', () => {
  const state = freshState(), seen = [];
  startRound(state, WEEKS, 0, seeded(8));
  for (let n = 0; n < 200 && state.depth < MAX_DEPTH; n++) {
    if (state.round && state.round.answers.length > state.round.i) advance(state);
    if (!state.round || state.round.i >= state.round.items.length) startRound(state, WEEKS, 0, seeded(n));
    const res = answerCurrent(state, WEEKS, viewQuestion(WEEKS, state.round).correct);
    seen.push(...res.zones.map(z => z.m));
  }
  assert.deepEqual(seen, ZONES.map(z => z.m));
  assert.equal(state.depth, MAX_DEPTH);
});

test('boss question: every week round ends on its hardest concept, and beating it sinks a bonus', () => {
  for (let w = 0; w < WEEKS.length; w++) {
    const state = freshState();
    const round = startRound(state, WEEKS, w, seeded(w + 30));
    assert.equal(round.items.length, ROUND_SIZE);
    assert.equal(round.items.at(-1).slot, bossSlot(WEEKS[w]));
    assert.equal(new Set(round.items.map(i => i.slot)).size, ROUND_SIZE, 'every concept still appears once');
    assert.ok(viewQuestion(WEEKS, round, ROUND_SIZE - 1).boss && !viewQuestion(WEEKS, round, 0).boss);
  }
  const state = freshState();
  startRound(state, WEEKS, 0, seeded(2));
  for (let k = 0; k < ROUND_SIZE - 1; k++) { answerCurrent(state, WEEKS, (viewQuestion(WEEKS, state.round).correct + 1) % 4); advance(state); }
  const res = answerCurrent(state, WEEKS, viewQuestion(WEEKS, state.round).correct);
  assert.ok(res.bossBeaten); assert.equal(res.delta, DEPTH_STEP.correct + BOSS_BONUS);
});

test('treasure: a perfect round drops the week treasure once; old saves get treasure for cleared weeks', () => {
  assert.equal(Object.keys(TREASURES).length, WEEKS.length);
  const state = freshState();
  assert.equal(playRound(state, 0, seeded(1), right).summary.treasure.name, TREASURES[WEEKS[0].id].name);
  assert.equal(playRound(state, 0, seeded(2), right).summary.treasure, null, 'replaying does not drop it again');
  assert.equal(playRound(state, 1, seeded(3), v => (v.correct + 1) % 4).summary.treasure, null);
  const mem = new Map([[STORAGE_KEY, JSON.stringify({ ...freshState(), treasure: undefined, cleared: { 12: true, 13: true } })]]);
  const loaded = loadState({ getItem: k => mem.get(k) });
  assert.deepEqual(loaded.treasure, { 12: true, 13: true });
});

test('daily dive: 5 questions from all weeks, same for a given day, once a day, with a streak', () => {
  const state = freshState();
  const a = startDaily(state, WEEKS, '2026-12-14');
  assert.equal(a.items.length, DAILY_SIZE);
  assert.ok(a.items.every(i => i.week >= 0 && i.week < WEEKS.length));
  assert.equal(new Set(a.items.map(i => i.week + '-' + i.slot)).size, DAILY_SIZE);
  const again = startDaily(freshState(), WEEKS, '2026-12-14');
  assert.deepEqual(again.items, a.items, 'same day, same questions');
  const play = day => { startDaily(state, WEEKS, day); for (let k = 0; k < DAILY_SIZE; k++) { answerCurrent(state, WEEKS, viewQuestion(WEEKS, state.round).correct); advance(state); } return finishRound(state, WEEKS); };
  state.round = null;
  assert.equal(play('2026-12-14').streak, 1);
  assert.throws(() => startDaily(state, WEEKS, '2026-12-14'), /done/);
  assert.equal(play('2026-12-15').streak, 2);
  assert.equal(dailyStreak(state, '2026-12-16'), 2, 'still alive the next day');
  assert.equal(dailyStreak(state, '2026-12-17'), 0, 'a missed day breaks it');
  assert.equal(play('2026-12-18').streak, 1);
  assert.equal(state.daily.bestStreak, 2);
  assert.deepEqual(state.cleared, {}, 'the daily dive never clears weeks');
  assert.equal(seededRng('x')(), seededRng('x')());
});

test('costumes unlock with depth', () => {
  const state = freshState();
  assert.equal(SKINS[0].m, 0);
  startRound(state, WEEKS, 0, seeded(6));
  state.best = state.depth = 950;
  const res = answerCurrent(state, WEEKS, viewQuestion(WEEKS, state.round).correct);
  assert.deepEqual(res.skins.map(k => k.id), ['gold']);
});

test('no-math mode: 10 concept questions per round, no calculations, retries use new questions, never clears the full week', () => {
  for (let w = 0; w < WEEKS.length; w++) {
    const total = conceptGroups(WEEKS[w]).flat().length;
    assert.ok(total >= 15, `week ${WEEKS[w].id} has ${total} concept questions`);
    const state = { ...freshState(), nomath: true };
    const round = startRound(state, WEEKS, w, seeded(w + 50));
    assert.equal(round.items.length, ROUND_SIZE);
    const views = round.items.map((_, k) => viewQuestion(WEEKS, round, k));
    assert.equal(new Set(views.map(v => v.id)).size, ROUND_SIZE);
    for (const v of views) assert.ok(!v.table && v.options.filter(o => /\d/.test(o)).length < 3, v.id);
  }
  const state = { ...freshState(), nomath: true };
  const first = playRound(state, 0, seeded(1), v => (v.correct + 1) % 4);
  assert.equal(first.summary.passed, false);
  const again = playRound(state, 0, seeded(2), right);
  assert.ok(again.seen.filter(id => first.seen.includes(id)).length <= 4, 'a retry mostly uses different questions');
  assert.equal(again.summary.passed, true);
  assert.equal(state.nmCleared[WEEKS[0].id], true);
  assert.equal(state.cleared[WEEKS[0].id], undefined, 'a no-math round does not clear the full week');
  assert.equal(again.summary.treasure, null);
  const w12 = WEEKS.findIndex(w => w.id === 12), s12 = { ...freshState(), nomath: true };
  const r1 = playRound(s12, w12, seeded(1), v => (v.correct + 1) % 4), r2 = playRound(s12, w12, seeded(2), right);
  assert.ok(r1.seen.concat(r2.seen).some(id => id.includes('-x')), 'no-math rounds use the extra concept questions');
  const daily = startDaily(state, WEEKS, '2026-12-20');
  assert.ok(daily.nomath && daily.items.every((_, k) => !isMath(WEEKS[daily.items[k].week].slots[daily.items[k].slot][daily.items[k].variant])));
});
