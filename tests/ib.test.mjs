import test from 'node:test';
import assert from 'node:assert/strict';
import { SECTIONS, GROUPS } from '../ib-dive/sections.mjs';
import { CLUBS, TIMERS, buildMock, mixLabel } from '../ib-dive/clubs.mjs';
import { caseStages } from '../ib-dive/cases.mjs';
import { sizingStages, FACTS } from '../ib-dive/sizing.mjs';
import { TMAY, WHY } from '../ib-dive/fit.mjs';
import { LEARN } from '../ib-dive/learn.mjs';
import {
  freshState, loadState, saveState, clearState, startLevel, startDaily, viewItem, viewTwin, answerMC, answerSay, answerTwin,
  advance, finishRound, recordSetItem, levelUnlocked, sectionMastered, dueReviews, recordReview, addDays, seededRng,
  scoreRun, mockSummary, treasureFor, levelScore, PASS, DAILY_SIZE, STORAGE_KEY, INTERVALS,
  startReview, missedIds, viewById, checkTyped, parseTyped, unitFor, DEPTH_STEP,
} from '../ib-dive/logic.mjs';
import { TREAD, TREAD_SECS, TREAD_SIZE, readingCard, pickQuestions, startTread, treadView, answerTread, treadNext, treadIds } from '../ib-dive/treadmill.mjs';

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const byId = Object.fromEntries(SECTIONS.map(s => [s.id, s]));
const ROUND = SECTIONS.filter(s => s.kind === 'round');
const TECH = ['core', 'acct', 'adv', 'ev', 'dcf', 'merger', 'lbo'];
// Sprites the app can draw (econ-dive's CREATURES table, reused in ib-dive/app.mjs).
const SPRITES = ['sanddollar', 'conch', 'starfish', 'key', 'gem', 'seachart', 'coin', 'bottle', 'pearl', 'anchor', 'compass', 'chest', 'ring', 'crown'];
const TODAY = '2026-12-19';

// Every question and twin in the round banks, with where it lives.
function* roundItems() {
  for (const sec of ROUND) for (const [l, lv] of sec.levels.entries()) for (const [i, q] of lv.items.entries()) {
    yield { sec, l, i, q, where: `${sec.id}-${l + 1}-${i + 1}` };
    if (q.tw) yield { sec, l, i, q: { t: 'mc', ...q.tw }, where: `${sec.id}-${l + 1}-${i + 1} (similar)` };
  }
}

test('sections: plan order, groups, unique treasures', () => {
  assert.deepEqual(SECTIONS.map(s => s.id), ['core', 'acct', 'adv', 'ev', 'dcf', 'merger', 'lbo', 'tmay', 'behav', 'why', 'teasers', 'cases', 'sizing', 'drill']);
  assert.deepEqual(SECTIONS.map(s => s.n), SECTIONS.map((_, k) => k + 1));
  const groups = GROUPS.map(g => g.id);
  for (const s of SECTIONS) {
    assert.ok(groups.includes(s.group), s.id);
    assert.ok(s.title && s.blurb && s.src && s.short, s.id);
    if (s.kind !== 'tool') {
      assert.ok(SPRITES.includes(s.treasure.sprite), `${s.id} treasure sprite`);
      assert.equal(s.levels.length, 3, s.id);
      assert.equal(s.levelNames.length, 3, s.id);
    }
  }
  const sprites = SECTIONS.filter(s => s.treasure).map(s => s.treasure.sprite);
  assert.equal(new Set(sprites).size, sprites.length, 'each section finds its own treasure');
  const names = SECTIONS.filter(s => s.treasure).flatMap(s => [0, 1, 2].map(l => treasureFor(s, l).name));
  for (const n of names) assert.doesNotMatch(n, /(silver|golden) (silver|golden|brass)/i, n);
  assert.equal(treasureFor(byId.core, 0).name, 'Sand dollar');
  assert.equal(treasureFor(byId.core, 2).name, 'Golden sand dollar');
});

test('round banks: 3 levels of 10, at least 3 say-it-out-loud per level, well-formed items', () => {
  for (const sec of ROUND) for (const [l, lv] of sec.levels.entries()) {
    assert.equal(lv.items.length, 10, `${sec.id} L${l + 1}`);
    assert.ok(lv.items.filter(q => q.t === 'say').length >= 3, `${sec.id} L${l + 1} say count`);
    if (TECH.includes(sec.id)) assert.ok(lv.items.some(q => q.t === 'mc' && q.why), `${sec.id} L${l + 1} has an explain-why question`);
  }
  const texts = new Set();
  for (const { q, where } of roundItems()) {
    assert.ok(q.q && q.q.length > 8, where);
    assert.ok(!texts.has(q.q), `duplicate question text at ${where}`); texts.add(q.q);
    if (q.t === 'mc') {
      assert.equal(q.o.length, 4, where);
      assert.equal(new Set(q.o).size, 4, `duplicate options at ${where}`);
      const a = q.a ?? 0;
      for (const n of q.n || []) assert.ok(n >= 0 && n < 4 && n !== a, `near index at ${where}`);
      assert.ok(q.e && q.e.length > 20, `explanation at ${where}`);
    } else {
      assert.equal(q.t, 'say', where);
      assert.ok([60, 90, 120].includes(q.s || 60), `timer at ${where}`);
      assert.ok(q.a && q.a.length > 40, `model answer at ${where}`);
      assert.ok(q.k.length >= 3 && q.k.length <= 6, `checklist size ${q.k.length} at ${where}`);
      assert.ok(q.f && q.f.q && q.f.a, `follow-up at ${where}`);
    }
  }
  // Every multiple-choice slot in the technical sections has a similar question for when you miss it.
  for (const id of TECH) for (const lv of byId[id].levels) for (const q of lv.items) if (q.t === 'mc') assert.ok(q.tw, `${id}: ${q.q}`);
});

test('numbers: every checked answer (x) matches the correct option', () => {
  const nums = s => [...String(s).replace(/[−–]/g, '-').matchAll(/-?\d[\d,]*(?:\.\d+)?/g)].map(m => Number(m[0].replace(/,/g, '')));
  const close = (a, b) => Math.abs(a - b) <= Math.max(0.051, Math.abs(b) * 0.006) || Math.abs(Math.abs(a) - Math.abs(b)) <= 0.051;
  let checked = 0;
  for (const { q, where } of roundItems()) {
    if (q.t !== 'mc' || q.x == null) continue;
    const text = q.o[q.a ?? 0];
    assert.ok(nums(text).some(n => close(n, q.x)), `${where}: x=${q.x} not in "${text}"`);
    checked++;
  }
  assert.ok(checked >= 100, `only ${checked} numeric answers checked`);
});

test('accuracy rules: tax rate stated wherever tax is applied, no real names', () => {
  const taxMath = /×\s*\(1\s*[−-]\s*\d|\btax(es)?\b[^.]*\$\d|after-tax[^.]*\$\d|\$\d[^.]*after[- ]tax/i;
  for (const { q, where } of roundItems()) {
    const body = q.t === 'mc' ? q.e : q.a;
    const numeric = /\$\d/.test(q.q) || /\d+%/.test(q.q);
    if (numeric && taxMath.test(body)) assert.match(q.q, /tax/i, `${where} applies tax but the question doesn't state the rate`);
  }
  const all = JSON.stringify(SECTIONS, (k, v) => typeof v === 'function' ? undefined : v);
  assert.doesNotMatch(all, /\bRenran\b|\bRen Sun\b|\brwsun\b/i);
});

test('cases: 30 staged cases, every exhibit calculation recomputes', () => {
  const cases = byId.cases;
  let calcs = 0;
  for (const [l, lv] of cases.levels.entries()) {
    assert.equal(lv.items.length, 10, `cases L${l + 1}`);
    for (const cs of lv.items) {
      assert.ok(cs.clarify.length >= 2 && cs.fw.check.length >= 3 && cs.rec.check.length >= 3, cs.id);
      assert.ok(cs.ex.length >= 1, cs.id);
      for (const x of cs.ex) for (const [label, expr, value] of x.calc || []) {
        assert.match(expr, /^(?:[\d+\-*/(). e,]|Math\.(?:pow|floor|round|sqrt))+$/, `${cs.id}: ${label}`);
        const got = Function(`return (${expr})`)();
        const dp = (String(value).split('.')[1] || '').length; // listed values are rounded for display
        assert.ok(Math.abs(got - value) <= Math.max(0.5 * 10 ** -dp + 1e-9, Math.abs(value) * 0.001),`${cs.id} ${label}: ${expr} = ${got}, listed ${value}`);
        calcs++;
      }
      const stages = caseStages(cs, TIMERS);
      assert.deepEqual([stages[1].secs, stages.at(-1).secs], [120, 60], cs.id);
      for (const s of stages.slice(2, -1)) assert.equal(s.secs, 180, cs.id);
    }
  }
  const types = new Set(cases.levels.flatMap(l => l.items.map(c => c.type)));
  for (const t of ['Profitability', 'Market entry', 'Growth', 'Pricing']) assert.ok([...types].some(x => x.startsWith(t)), `case type ${t}`);
  assert.ok([...types].some(x => /non-profit|social/i.test(x)), 'a non-profit / social-impact case');
  assert.ok(calcs >= 150, `${calcs} calculations`);
});

test('market sizing: solution trees add up, level 3 ends in a recommendation', () => {
  const ops = { '×': (a, b) => a * b, '+': (a, b) => a + b, '÷': (a, b) => a / b };
  const check = (node, id) => {
    const [label, value, op, kids] = node;
    assert.equal(typeof value, 'number', `${id}: ${label}`);
    if (!op) return;
    const vals = kids.map(k => (check(k, id), k[1]));
    if (op === '÷') assert.equal(kids.length, 2, `${id}: ${label}`);
    const got = vals.reduce(ops[op]);
    assert.ok(Math.abs(got - value) <= Math.abs(value) * 0.01 + 1e-9, `${id} ${label}: ${got} vs ${value}`);
  };
  for (const [l, lv] of byId.sizing.levels.entries()) {
    assert.equal(lv.items.length, 10);
    for (const it of lv.items) {
      check(it.tree, it.id);
      const stages = sizingStages(it, TIMERS);
      assert.equal(stages[0].secs, 300);
      assert.equal(stages.length, l === 2 ? 2 : 1, `${it.id} recommendation stage`);
    }
  }
  assert.deepEqual(FACTS.map(f => f.key), ['canada', 'kingston', 'queens', 'queensUg']);
});

test('case math drills: 2,000 fuzzed rounds give 10 clean 30-second questions', () => {
  for (let r = 0; r < 2000; r++) {
    const lvl = r % 3, items = byId.drill.generate(lvl, seededRng('drill' + r));
    assert.equal(items.length, 10);
    for (const q of [...items, ...items.map(i => ({ t: 'mc', ...i.tw }))]) {
      assert.equal(q.timer, 30);
      assert.equal(new Set(q.o).size, 4, `${q.q}: ${q.o}`);
      assert.ok(q.o.every(o => !/NaN|Infinity|undefined/.test(o)), q.q);
    }
  }
});

test('levels: 8/10 unlocks the next, 10/10 finds treasure, misses come back by spaced repetition', () => {
  const state = freshState(), sec = byId.core;
  assert.ok(levelUnlocked(state, sec, 0) && !levelUnlocked(state, sec, 1));
  // 7 right: no unlock
  startLevel(state, SECTIONS, 'core', 0, seededRng('a'));
  for (let k = 0; k < 10; k++) {
    const v = viewItem(SECTIONS, state.round);
    if (v.kind === 'mc') answerMC(state, SECTIONS, k < 7 ? v.correct : (v.correct + 1) % 4, TODAY);
    else answerSay(state, SECTIONS, v.check.map(() => k < 7), TODAY);
    advance(state);
  }
  let s = finishRound(state, SECTIONS, TODAY);
  assert.equal(s.score, 7); assert.equal(s.unlocked, null); assert.equal(s.missed.length, 3);
  assert.equal(Object.keys(state.review).length, 3);
  assert.equal(dueReviews(state, TODAY).length, 0);
  assert.equal(dueReviews(state, addDays(TODAY, INTERVALS[0])).length, 3);
  // 10 right: unlock + treasure
  startLevel(state, SECTIONS, 'core', 0, seededRng('b'));
  for (let k = 0; k < 10; k++) {
    const v = viewItem(SECTIONS, state.round);
    if (v.kind === 'mc') answerMC(state, SECTIONS, v.correct, TODAY); else answerSay(state, SECTIONS, v.check.map(() => true), TODAY);
    assert.equal(advance(state), k === 9);
  }
  s = finishRound(state, SECTIONS, TODAY);
  assert.equal(s.score, 10); assert.equal(s.unlocked, 1); assert.equal(s.treasure.name, 'Sand dollar');
  assert.ok(levelUnlocked(state, sec, 1)); assert.ok(!sectionMastered(state, sec));
  assert.ok(state.depth > 0 && state.best === state.depth);
});

test('similar question after a miss, and a say checklist only counts with every point', () => {
  const state = freshState();
  startLevel(state, SECTIONS, 'merger', 1, seededRng('m'));
  const v = viewItem(SECTIONS, state.round);
  assert.equal(v.kind, 'mc');
  const res = answerMC(state, SECTIONS, (v.correct + 1) % 4, TODAY);
  assert.notEqual(res.grade, 'correct');
  const tw = viewTwin(SECTIONS, state.round);
  assert.ok(tw && tw.twin && tw.text !== v.text);
  assert.equal(answerTwin(state, SECTIONS, tw.correct).grade, 'correct');
  advance(state);
  // find a say item
  while (viewItem(SECTIONS, state.round).kind !== 'say') { const m = viewItem(SECTIONS, state.round); answerMC(state, SECTIONS, m.correct, TODAY); advance(state); }
  const say = viewItem(SECTIONS, state.round);
  assert.ok(say.follow && say.follow.q);
  const ticks = say.check.map((_, k) => k > 0);
  assert.notEqual(answerSay(state, SECTIONS, ticks, TODAY).grade, 'correct');
});

test('daily dive: 7 questions, past misses first, once a day, streak', () => {
  const state = freshState();
  state.review['acct-1-3'] = { due: TODAY, step: 0, misses: 1 };
  state.review['ev-1-2'] = { due: addDays(TODAY, 5), step: 0, misses: 1 };
  const r = startDaily(state, SECTIONS, TODAY);
  assert.equal(r.items.length, DAILY_SIZE);
  assert.deepEqual(r.items[0].ref, { sec: 'acct', lvl: 0, i: 2 });
  assert.ok(r.items[0].review);
  assert.ok(r.items.every(it => byId[it.ref.sec].kind === 'round'));
  assert.ok(!r.items.slice(1).some(it => it.ref.sec === 'ev' && it.ref.i === 1 && it.review));
  for (let k = 0; k < DAILY_SIZE; k++) {
    const v = viewItem(SECTIONS, state.round);
    if (v.kind === 'mc') answerMC(state, SECTIONS, v.correct, TODAY); else answerSay(state, SECTIONS, v.check.map(() => true), TODAY);
    advance(state);
  }
  const s = finishRound(state, SECTIONS, TODAY);
  assert.equal(s.streak, 1); assert.equal(s.score, 7);
  assert.equal(state.review['acct-1-3'].step, 1, 'a due review answered right moves to the next gap');
  assert.throws(() => startDaily(state, SECTIONS, TODAY));
  recordReview(state, 'ev-1-2', true, TODAY);
  assert.equal(state.review['ev-1-2'].step, 0, 'not due yet: no change');
});

test('case and sizing levels count passed items; staged runs pass at 80%', () => {
  const state = freshState(), sec = byId.cases;
  for (let i = 0; i < 7; i++) recordSetItem(state, sec, 0, i, true);
  assert.equal(levelScore(state, sec, 0), 7); assert.ok(!levelUnlocked(state, sec, 1));
  const r = recordSetItem(state, sec, 0, 7, true);
  assert.equal(r.unlocked, 1);
  recordSetItem(state, sec, 0, 8, true);
  assert.equal(recordSetItem(state, sec, 0, 9, true).treasure.name, 'Compass');
  assert.deepEqual(scoreRun([{ hit: 4, total: 5 }]).passed, true);
  assert.deepEqual(scoreRun([{ hit: 3, total: 5 }]).passed, false);
});

test('club mode: mixes and timers match the brief', () => {
  assert.deepEqual(CLUBS.map(c => c.name), ['QUIC', 'Limestone', 'QPCG', 'FreshSight', 'CREO Solutions', 'QSC', 'QTMA']);
  const areas = id => buildMock(id, seededRng(id)).stages.map(s => s.area);
  for (const id of ['quic', 'limestone']) {
    // Stock pitch is off for now: the investing mock is two behaviorals and two technicals.
    assert.deepEqual(areas(id), ['Behavioral', 'Behavioral', 'Technicals', 'Technicals']);
    assert.equal(mixLabel(CLUBS.find(c => c.id === id).mix), 'Two behaviorals & Two Technicals');
  }
  for (const id of ['qpcg', 'freshsight', 'creo', 'qsc']) {
    const m = buildMock(id, seededRng(id)), a = m.stages.map(s => s.area);
    assert.ok(a.includes('Market sizing') && a.includes('Framework') && a.includes('Case math'), id);
    assert.equal(a.filter(x => x === 'Recommendation').length >= 1, true);
  }
  assert.deepEqual(areas('qtma'), ['Tell me about yourself', 'Behavioral', 'Behavioral', 'Why this club', 'Product sense']);
  // Timers from the brief
  assert.deepEqual(TIMERS, { behavioral: 60, why: 60, tmay: 120, tech: 60, techWalk: 90, pitch: 120, pushback: 60, markets: 60, sizing: 300, product: 300, caseFramework: 120, caseExhibit: 180, caseRec: 60, drill: 30 });
  assert.equal(TMAY.secs, 120); assert.equal(WHY.secs, 60);
  for (const id of CLUBS.map(c => c.id)) for (const st of buildMock(id, seededRng('t' + id)).stages) {
    assert.ok(st.prompt && st.check.length >= 3 && st.sample, `${id}: ${st.label}`);
    assert.ok(st.secs >= 0, `${id}: ${st.label}`);
  }
  const sum = mockSummary([{ area: 'A', hit: 1, total: 4 }, { area: 'B', hit: 4, total: 4, over: 20 }]);
  assert.deepEqual(sum.areas.map(a => a.area), ['A', 'B']);
  assert.deepEqual(sum.needsWork.map(a => a.area), ['A', 'B']);
});

test('saved progress survives a reload and can be cleared', () => {
  const store = memory(), state = freshState();
  state.levels['core-1'] = { best: 9, plays: 1 }; state.notes.tmay = 'Present: …'; state.notes.club.quic = { why: 'x' };
  saveState(store, state);
  const back = loadState(store);
  assert.equal(back.levels['core-1'].best, 9); assert.equal(back.notes.tmay, 'Present: …'); assert.equal(back.notes.club.quic.why, 'x');
  assert.ok(store.getItem(STORAGE_KEY));
  assert.deepEqual(clearState(store), freshState()); assert.equal(store.getItem(STORAGE_KEY), null);
  assert.equal(PASS, 8);
});

test('learn cards: every technical section, worked examples recompute, tax rate stated, explain-back checklist', () => {
  const nums = t => [...String(t).replace(/[−–]/g, '-').matchAll(/-?\d[\d,]*(?:\.\d+)?/g)].map(m => Number(m[0].replace(/,/g, '')));
  const taxMath = /×\s*\(1\s*[−-]\s*\d|\btax(es)?\b[^.]*\$\d/i;
  const ids = new Set();
  for (const sec of TECH) {
    const cards = LEARN[sec];
    assert.ok(cards && cards.length >= 4 && cards.length <= 6, `${sec}: 4–6 learn cards`);
    for (const c of cards) {
      const where = `${sec}/${c.id}`;
      assert.ok(!ids.has(where)); ids.add(where);
      assert.ok(c.title && c.sum.length >= 2 && c.sum.length <= 4 && c.ex.lines.length >= 1, where);
      assert.ok(c.sum.every(b => b.length <= 125), `${where}: keep bullets short`);
      // Diagram: a known type, and the numbers in it hang together.
      const v = c.viz;
      assert.ok(['flow', 'stack', 'bars', 'bridge', 'range', 'compare'].includes(v.t), `${where}: diagram`);
      if (v.t === 'bridge') { let run = 0; for (const [label, val, kind] of v.steps) { if (kind && kind !== 'start') assert.ok(Math.abs(run - val) < 1e-9, `${where}: bridge "${label}" is ${run}, not ${val}`); run = kind ? val : run + val; assert.ok(run >= 0, `${where}: bridge dips below zero`); } }
      if (v.t === 'stack') for (const r of v.rows) assert.ok(r.parts.every(p => p[1] > 0));
      if (v.t === 'bars') assert.ok(v.bars.every(b => b[1] >= 0));
      if (v.t === 'range') assert.ok(v.rows.every(([, lo, hi]) => v.min <= lo && lo < hi && hi <= v.max));
      if (v.t === 'compare') assert.ok(v.rows.every(r => r.length === v.cols.length));
      if (v.t === 'flow') assert.ok(v.nodes.length >= 2 && (!v.arrows || v.arrows.length === v.nodes.length - 1));
      // Quiz on the checklist: 2 questions, 4 distinct options, an explanation; tax rate stated where tax is applied.
      assert.equal(c.mc.length, 2, `${where}: 2 quiz questions`);
      for (const m of c.mc) {
        assert.ok(m.q && m.e && m.o.length === 4 && new Set(m.o).size === 4, `${where}: ${m.q}`);
        if (/\$\d/.test(m.q) && taxMath.test(m.e)) assert.match(m.q, /tax/i, `${where}: quiz applies tax without the rate`);
      }
      assert.ok(c.back.q && c.back.k.length >= 3 && c.back.k.length <= 5, `${where}: explain-back checklist of 3–5 points`);
      const text = [c.ex.title, ...c.ex.lines].join(' ');
      assert.ok(c.calc.length >= 1, `${where}: at least one checked number`);
      for (const [label, expr, v] of c.calc) {
        assert.match(expr, /^[\d\s.+\-*/()]+$/, `${where} ${label}: arithmetic only`);
        const got = Function(`return (${expr})`)(), dp = (String(v).split('.')[1] || '').length;
        assert.ok(Math.abs(got - v) <= 0.5 * 10 ** -dp + 1e-9, `${where} ${label}: ${got} ≠ ${v}`);
        assert.ok(nums(text).some(x => Math.abs(Math.abs(x) - Math.abs(v)) <= Math.max(0.006, Math.abs(v) * 0.001)), `${where} ${label}: ${v} isn't in the example`);
      }
      for (const line of [c.ex.title, ...c.ex.lines]) if (taxMath.test(line)) assert.match(text, /tax rate:?\s*(is\s*)?\d+%/i, `${where} applies tax without stating the rate`);
    }
  }
  assert.doesNotMatch(JSON.stringify(LEARN), /\bRenran\b|\bRen Sun\b|\brwsun\b/i);
});

test('typed numbers at levels 2 and 3: parsing, units, and the right option without the number is only close', () => {
  assert.equal(parseTyped('$1,102.50'), 1102.5); assert.equal(parseTyped('9.75%'), 9.75); assert.equal(parseTyped('−35'), -35); assert.equal(parseTyped('12.5x'), 12.5); assert.equal(parseTyped('abc'), null);
  assert.ok(checkTyped('9.75', 9.75) && checkTyped('9.8', 9.75) && checkTyped('$1,000', 1000) && !checkTyped('10.5', 9.75) && !checkTyped('', 5));
  // Rounding is fine; a wrong option's number (simple vs. compound interest) is not.
  assert.ok(checkTyped('1102.5', 1102.5, [1100, 1050]) && checkTyped('1103', 1102.5, [1100]) && !checkTyped('1100', 1102.5, [1100, 1050]) && !checkTyped('1095', 1102.5));
  assert.ok(checkTyped('19', 18.92) && !checkTyped('10', 9.75, [10]));
  assert.deepEqual(unitFor('$500 million', 500), { pre: '$', post: 'million' });
  assert.deepEqual(unitFor('9.75%', 9.75), { pre: '', post: '%' });
  let recall = 0;
  for (const sec of ROUND) for (let l = 0; l < 3; l++) {
    const state = freshState(); startLevel(state, SECTIONS, sec.id, l, seededRng(sec.id + l));
    for (let i = 0; i < 10; i++) {
      const v = viewItem(SECTIONS, state.round, i);
      if (l === 0) assert.equal(v.recall ?? null, null, 'level 1 stays multiple choice');
      if (v.recall) { recall++; assert.ok(checkTyped(String(v.recall.x), v.recall.x, v.recall.decoys), `${v.id}: typing the answer must count`); assert.match(v.options[v.correct], new RegExp(v.recall.unit.post.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'))); }
    }
  }
  assert.ok(recall >= 50, `${recall} typed-answer questions`);
  // Grading: typed right + right option = correct; typed wrong or skipped + right option = close, and it comes back for review.
  const state = freshState();
  startLevel(state, SECTIONS, 'dcf', 1, seededRng('t'));
  let i = 0;
  while (!viewItem(SECTIONS, state.round).recall) { const v = viewItem(SECTIONS, state.round); if (v.kind === 'mc') answerMC(state, SECTIONS, v.correct, TODAY, null); else answerSay(state, SECTIONS, v.check.map(() => true), TODAY); advance(state); i++; }
  const v = viewItem(SECTIONS, state.round);
  const wrong = answerMC(state, SECTIONS, v.correct, TODAY, String(v.recall.x * 3 + 7));
  assert.ok(v.recall.decoys.length >= 1);
  assert.equal(wrong.grade, 'near'); assert.ok(state.review[v.id]);
  const s2 = freshState(); s2.round = structuredClone(state.round); s2.round.answers.pop();
  assert.equal(answerMC(s2, SECTIONS, v.correct, TODAY, String(v.recall.x)).grade, 'correct');
  const s3 = freshState(); s3.round = structuredClone(state.round); s3.round.answers.pop();
  assert.equal(answerMC(s3, SECTIONS, v.correct, TODAY, null).grade, 'near');
});

test('depth tracks scored answers only: similar questions, misses practice and repeat case passes do not move it', () => {
  const state = freshState();
  startLevel(state, SECTIONS, 'merger', 0, seededRng('d'));
  const v = viewItem(SECTIONS, state.round);
  answerMC(state, SECTIONS, (v.correct + 1) % 4, TODAY);
  const before = state.depth, tw = viewTwin(SECTIONS, state.round);
  assert.equal(answerTwin(state, SECTIONS, tw.correct).delta, 0);
  assert.equal(state.depth, before);
  // A case question sinks once, on its first pass.
  const sec = byId.cases, d0 = state.depth;
  assert.equal(recordSetItem(state, sec, 0, 0, true).delta, DEPTH_STEP.setPass);
  assert.equal(recordSetItem(state, sec, 0, 0, true).delta, 0);
  assert.equal(recordSetItem(state, sec, 0, 1, false).delta, 0);
  assert.equal(state.depth, d0 + DEPTH_STEP.setPass);
  assert.equal(DEPTH_STEP.stage, undefined); assert.equal(DEPTH_STEP.twin, undefined);
});

test('my misses: grouped list data and a practice round that does not move depth', () => {
  const state = freshState();
  assert.throws(() => startReview(state, SECTIONS, []));
  startLevel(state, SECTIONS, 'acct', 0, seededRng('x'));
  for (let k = 0; k < 10; k++) {
    const v = viewItem(SECTIONS, state.round);
    if (v.kind === 'mc') answerMC(state, SECTIONS, k % 2 ? (v.correct + 1) % 4 : v.correct, TODAY); else answerSay(state, SECTIONS, v.check.map(() => k % 2 === 0), TODAY);
    advance(state);
  }
  finishRound(state, SECTIONS, TODAY);
  const ids = missedIds(state);
  assert.equal(ids.length, 5);
  for (const id of ids) { const v = viewById(SECTIONS, id); assert.equal(v.sec.id, 'acct'); assert.ok(v.text); if (v.kind === 'mc') assert.equal(v.options[v.correct], byId.acct.levels[v.lvl].items[parseInt(id.split('-')[2]) - 1].o[0]); }
  state.review[ids[1]].misses = 3; // most-missed first
  assert.equal(missedIds(state)[0], ids[1]);
  const depth = state.depth, combo = state.combo;
  startReview(state, SECTIONS, missedIds(state));
  assert.equal(state.round.items.length, 5);
  for (let k = 0; k < 5; k++) {
    const v = viewItem(SECTIONS, state.round);
    assert.ok(v.review && !v.boss);
    if (v.kind === 'mc') answerMC(state, SECTIONS, v.correct, TODAY, v.recall ? String(v.recall.x) : null); else answerSay(state, SECTIONS, v.check.map(() => true), TODAY);
    advance(state);
  }
  const s = finishRound(state, SECTIONS, TODAY);
  assert.ok(s.reviewRound); assert.equal(s.score, 5);
  assert.equal(state.depth, depth); assert.equal(state.combo, combo);
  assert.equal(missedIds(state).length, 5, 'not due yet: still on the list');
});

test('no emoji or colour-emoji glyphs in the IB edition: icons are drawn as one-colour pixel SVGs', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const files = readdirSync('ib-dive').filter(f => /\.(mjs|html|css)$/.test(f));
  for (const f of files) assert.doesNotMatch(readFileSync(`ib-dive/${f}`, 'utf8'), /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{25A0}-\u{25FF}⌂️]/u, `${f} has an emoji or symbol glyph`);
});

test('icons are never left as literal code inside plain strings', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync('ib-dive/app.mjs', 'utf8');
  assert.doesNotMatch(src, /[?:(,]\s*["'][^"'\n]*\$\{I\.[a-z]+\}/, 'an ${I.…} icon sits inside a quoted string and would print as text');
});

test('the unbuilt ib-dive/ runs in a plain static server: only relative imports', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = new URL('../ib-dive/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => f.endsWith('.mjs'))) {
    const bare = [...readFileSync(new URL(f, dir), 'utf8').matchAll(/^import\s[^;]*?from\s*["']([^"']+)["']/gm)].map(m => m[1]).filter(s => !s.startsWith('./'));
    assert.deepEqual(bare, [], `${f} imports ${bare.join(', ')}: browsers can't load package names without the build`);
  }
});

// ---------- Treadmill mode ----------
const SECS = Object.fromEntries(SECTIONS.map(s => [s.id, s]));
const mcIds = id => SECS[id].levels.flatMap((lv, l) => lv.items.map((q, i) => q && q.t === 'mc' ? `${id}-${l + 1}-${i + 1}` : null)).filter(Boolean);

test('treadmill: every card maps to its own section\'s multiple-choice questions, each question exactly once', () => {
  for (const id of TREAD_SECS) {
    assert.deepEqual(Object.keys(TREAD[id]).sort(), LEARN[id].map(c => c.id).sort(), `${id}: one entry per Learn card`);
    const ids = treadIds(id);
    assert.equal(new Set(ids).size, ids.length, `${id}: a question sits under two cards`);
    assert.deepEqual([...ids].sort(), mcIds(id).sort(), `${id}: every multiple-choice question is mapped`);
    for (const [card, [, , qs]] of Object.entries(TREAD[id])) {
      assert.ok(qs.length >= 2, `${id}/${card} needs at least 2 questions`);
      const pool = qs.length + qs.filter(q => SECS[id].levels[Number(q.split('-')[1]) - 1].items[Number(q.split('-')[2]) - 1].tw).length;
      assert.ok(pool >= TREAD_SIZE, `${id}/${card}: not enough questions with similar versions`);
    }
  }
});

test('treadmill: reading cards are short, come from the Learn card, and highlight a phrase it contains', () => {
  for (const id of TREAD_SECS) LEARN[id].forEach((c, k) => {
    const r = readingCard(id, k);
    assert.ok(c.sum.some(t => t.includes(r.key)), `${id}/${c.id}: highlight "${r.key}" is not in the bullets`);
    assert.ok(r.example.lines.length >= 1 && r.example.lines.every(Boolean), `${id}/${c.id}: missing example line`);
    const sentences = r.sentences.length + 1;
    assert.ok(sentences >= 3 && sentences <= 5, `${id}/${c.id}: ${sentences} sentences`);
    const words = [...r.sentences, r.example.title, ...r.example.lines].join(' ').split(/\s+/).length;
    assert.ok(words <= 130, `${id}/${c.id}: ${words} words is more than a minute's read on the move`);
  });
});

test('treadmill: 3 questions per card, easier to harder, due misses first', () => {
  const state = freshState(), rng = seededRng('tread');
  for (const id of TREAD_SECS) LEARN[id].forEach((_, k) => {
    const qs = pickQuestions(state, SECTIONS, id, k, '2026-01-10', rng);
    assert.equal(qs.length, TREAD_SIZE);
    const lv = qs.map(q => Number(q.split('-')[1]));
    assert.deepEqual(lv, [...lv].sort((a, b) => a - b), `${id}: not in level order`);
  });
  // a due miss is always picked
  state.review['core-3-10'] = { due: '2026-01-09', step: 0, misses: 1 };
  for (let n = 0; n < 5; n++) assert.ok(pickQuestions(state, SECTIONS, 'core', 2, '2026-01-10', rng).includes('core-3-10'));
});

test('treadmill: answers count for depth, misses and reviews, never for level scores or unlocks', () => {
  const state = freshState(), rng = seededRng('tread-2'), today = '2026-01-10';
  startTread(state, SECTIONS, 'core', 0, today, rng);
  assert.equal(state.tread.run.phase, 'read');
  treadNext(state, SECTIONS, today, rng);
  let v = treadView(SECTIONS, state.tread.run);
  assert.equal(v.recall, null); assert.equal(v.why, false);
  const right = answerTread(state, SECTIONS, v.correct, today);
  assert.equal(right.grade, 'correct'); assert.equal(state.depth, DEPTH_STEP.correct);
  treadNext(state, SECTIONS, today, rng);
  v = treadView(SECTIONS, state.tread.run);
  const wrong = answerTread(state, SECTIONS, (v.correct + 1) % 4, today);
  assert.notEqual(wrong.grade, 'correct');
  assert.ok(state.review[v.id.replace('~', '')], 'a treadmill miss goes on the review list');
  assert.ok(missedIds(state).includes(v.id.replace('~', '')));
  assert.deepEqual(state.levels, {}); assert.ok(!levelUnlocked(state, SECS.core, 1));
  assert.throws(() => answerTread(state, SECTIONS, 0, today), /No open/);
  treadNext(state, SECTIONS, today, rng); treadNext(state, SECTIONS, today, rng); // the second Next does nothing: answer first
  assert.equal(state.tread.run.qi, 2); assert.equal(state.tread.run.phase, 'q');
  answerTread(state, SECTIONS, 0, today);
  treadNext(state, SECTIONS, today, rng);
  assert.equal(state.tread.run.k, 1); assert.equal(state.tread.run.phase, 'read'); assert.equal(state.tread.run.total, 3);
  assert.equal(state.treadPos.core, 1);
  // the last card wraps to the first
  startTread(state, SECTIONS, 'core', LEARN.core.length, today, rng);
  assert.equal(state.tread.run.k, 0);
  // a due level question answered right in treadmill moves along its schedule, as in normal mode
  const s2 = freshState(); s2.review['core-1-1'] = { due: today, step: 0, misses: 1 };
  s2.tread = { on: true, run: { sec: 'core', k: 0, phase: 'q', qs: [{ id: 'core-1-1', perm: [0, 1, 2, 3] }], qi: 0, answers: [], right: 0, total: 0 } };
  answerTread(s2, SECTIONS, 0, today);
  assert.equal(s2.review['core-1-1'].step, 1);
});

test('treadmill: the switch is saved and old saves load with it off', () => {
  const store = memory(), state = loadState(store);
  assert.equal(state.tread.on, false);
  state.tread.on = true; saveState(store, state);
  assert.equal(loadState(store).tread.on, true);
  store.setItem(STORAGE_KEY, JSON.stringify({ v: 1, depth: 5 }));
  assert.equal(loadState(store).tread.on, false);
});

test('minifier: drops comments and indentation, keeps strings, regexes and templates exactly', async () => {
  const { minifyJs, minifyCss } = await import('../scripts/minify.mjs');
  const src = `// zzleading
const a = "x // not a comment /* nor this */", b = 'it\\'s';
  const re = /\\/\\/[a-z/]+/g, half = 10 / 2 / 1; /* gone */
const t = \`<p>
      \${a ? \`<b>\${ { k: "}" }.k }</b>\` : ""}
    </p>\`, plain = \`line 1
    line 2\`;
function f() {
  return /x\\/y/.test("x/y") // trailing
}`;
  const out = minifyJs(src);
  assert.doesNotMatch(out, /zzleading|gone|trailing/);
  assert.match(out, /"x \/\/ not a comment \/\* nor this \*\/"/);
  const run = js => new Function(js + '\nreturn [a, b, re.source, half, t.replace(/\\s+/g, " "), plain, f()];')();
  const [x, y] = [run(src), run(out)];
  assert.deepEqual(y.slice(0, 4), x.slice(0, 4)); assert.equal(y[4], x[4]); assert.equal(y[5], x[5], 'non-HTML template text keeps its indentation'); assert.equal(y[6], true);
  assert.equal(minifyCss('/* c */\na{color:red}\n   b{x:1}\n'), 'a{color:red}\nb{x:1}\n');
});
