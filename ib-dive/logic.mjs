// Pure game rules: no DOM, so they run in Node tests and in the browser.

export const STORAGE_KEY = "krillcomm-ib-v1";
export const ROUND_SIZE = 10;
export const PASS = 8;     // score on a level that opens the next level
export const MASTER = 9;   // every level at this score or better marks a section mastered
export const DAILY_SIZE = 7;
// Spaced repetition: a missed question comes back after 1, 3, 7, 14 and 30 days while you keep getting it right.
export const INTERVALS = [1, 3, 7, 14, 30];

// Metres moved per scored answer: sink when right, rise a little when close, rise more when far off.
// Depth tracks what you know: practice (similar questions, retries, mock stages, Learn cards) never moves it.
// A case or sizing question moves it once, the first time you pass it.
export const DEPTH_STEP = { correct: 120, near: -30, far: -80, setPass: 120 };
export const COMBO = { step: 20, cap: 6 };
export const comboStep = combo => DEPTH_STEP.correct + COMBO.step * Math.min(Math.max(combo, 1) - 1, COMBO.cap);
export const MAX_DEPTH = 10935;
export const BOSS_BONUS = 100;
export const ZONES = [
  { m: 200, name: "Twilight zone", creature: "lanternfish", fact: "Sunlight fades. Lanternfish glow here with light organs called photophores." },
  { m: 1000, name: "Midnight zone", creature: "anglerfish", fact: "No sunlight reaches this deep. Anglerfish lure prey with a glowing rod." },
  { m: 2000, name: "Sperm whale depth", creature: "whale", fact: "Sperm whales dive to about 2,000 m to hunt squid." },
  { m: 4000, name: "Abyssal zone", creature: "dumbo", fact: "Near-freezing and pitch black. Dumbo octopuses flap ear-like fins to swim." },
  { m: 6000, name: "Hadal zone", creature: "amphipod", fact: "The ocean trenches. Scavenging amphipods crowd onto anything that sinks." },
  { m: 8000, name: "Snailfish depths", creature: "snailfish", fact: "Snailfish are the deepest fish ever filmed, at about 8,300 m." },
  { m: 10900, name: "Challenger Deep", creature: "flag", fact: "The deepest point in the ocean. Plant your flag: you reached the bottom." },
];
export const SKINS = [
  { id: "red", name: "Classic krill", m: 0 },
  { id: "gold", name: "Gold krill", m: 1000 },
  { id: "glow", name: "Glow krill", m: 4000 },
  { id: "ghost", name: "Ghost krill", m: 6000 },
  { id: "legend", name: "Legend krill", m: 10900 },
];
export const skinUnlocked = (state, id) => { const k = SKINS.find(x => x.id === id); return !!k && state.best >= k.m; };

// Treasure: 10/10 on a level (or every item of a case / sizing level) finds that level's treasure.
// Each section has its own treasure; level 2 finds the silver one and level 3 the gold one.
export const TIERS = ["", "Silver ", "Golden "];
export const treasureFor = (sec, lvl) => ({ key: levelKey(sec.id, lvl), name: TIERS[lvl] + sec.treasure.name.toLowerCase().replace(/^./, c => lvl ? c : c.toUpperCase()), sprite: sec.treasure.sprite, tier: lvl });

// ---------- dates and randomness ----------
export const dayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const addDays = (key, n) => new Date(Date.parse(key + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
export function seededRng(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffled(list, rng = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------- saved state ----------
export function freshState() {
  return { v: 1, depth: 0, best: 0, combo: 0, skin: "red", stats: { answered: 0, correct: 0 },
    levels: {}, sets: {}, treasure: {}, review: {}, daily: null, round: null, run: null, learn: {},
    tread: { on: false, run: null }, treadPos: {}, treadSeen: {},
    notes: { tmay: "", story: {}, club: {} }, mocks: [] };
}
export function loadState(storage) {
  try {
    const raw = storage && storage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const saved = JSON.parse(raw);
    if (!saved || saved.v !== 1) return freshState();
    const f = freshState();
    return { ...f, ...saved, stats: { ...f.stats, ...(saved.stats || {}) }, notes: { ...f.notes, ...(saved.notes || {}) } };
  } catch { return freshState(); }
}
export function saveState(storage, state) {
  try { if (!storage) return false; storage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export function clearState(storage) {
  try { storage && storage.removeItem(STORAGE_KEY); } catch { /* storage unavailable */ }
  return freshState();
}

// ---------- levels, unlocks, mastery ----------
export const levelKey = (secId, lvl) => `${secId}-${lvl}`;
export const itemId = (secId, lvl, i) => `${secId}-${lvl + 1}-${i + 1}`;
export function parseItemId(id) {
  const m = /^([a-z]+)-(\d)-(\d+)$/.exec(id);
  return m ? { sec: m[1], lvl: Number(m[2]) - 1, i: Number(m[3]) - 1 } : null;
}
// Best score on a level: a round's best score, or for case and sizing levels the number of items passed.
export function levelScore(state, sec, lvl) {
  if (sec.kind === "set") return Object.keys(state.sets[levelKey(sec.id, lvl)] || {}).length;
  return state.levels[levelKey(sec.id, lvl)]?.best ?? null;
}
export const levelUnlocked = (state, sec, lvl) => lvl === 0 || (levelScore(state, sec, lvl - 1) ?? 0) >= PASS;
export const sectionMastered = (state, sec) => !!sec.levels && sec.levels.every((_, l) => (levelScore(state, sec, l) ?? 0) >= MASTER);
export const hasLevels = sec => sec.kind === "round" || sec.kind === "set" || sec.kind === "drill";

// ---------- spaced repetition ----------
export function recordMiss(state, id, today = dayKey()) {
  const r = state.review[id];
  state.review[id] = { due: addDays(today, INTERVALS[0]), step: 0, misses: (r?.misses || 0) + 1 };
}
// A review answered: right moves it to the next, longer gap (and off the list after the last); wrong starts over.
export function recordReview(state, id, ok, today = dayKey()) {
  const r = state.review[id]; if (!r) return;
  if (!ok) return recordMiss(state, id, today);
  if (r.due > today) return; // not due yet: answering it early doesn't move it along
  const step = r.step + 1;
  if (step >= INTERVALS.length) delete state.review[id];
  else state.review[id] = { ...r, step, due: addDays(today, INTERVALS[step]) };
}
export const dueReviews = (state, today = dayKey()) => Object.entries(state.review).filter(([, r]) => r.due <= today).sort((a, b) => a[1].due.localeCompare(b[1].due)).map(([id]) => id);

// ---------- rounds ----------
const sectionById = (sections, id) => sections.find(s => s.id === id);
export function getItem(sections, ref) {
  const sec = sectionById(sections, ref.sec);
  return sec && sec.levels[ref.lvl] && sec.levels[ref.lvl].items[ref.i];
}
export const permFor = (q, rng) => q && q.t === "mc" ? (q.fixed ? q.o.map((_, k) => k) : shuffled(q.o.map((_, k) => k), rng)) : null;

// A level round: its 10 questions in order (each level runs from easier to harder).
// Questions with a twin start from either version, so replays vary; the other one is the "similar question".
export function startLevel(state, sections, secId, lvl, rng = Math.random) {
  const sec = sectionById(sections, secId);
  if (!sec || !sec.levels[lvl]) throw new Error("No such level");
  let items;
  if (sec.kind === "drill") {
    items = sec.generate(lvl, rng).map((g, i) => ({ ref: { sec: secId, lvl, i }, g, perm: permFor(g, rng), twinPerm: permFor(g.tw, rng) }));
  } else {
    items = sec.levels[lvl].items.map((q, i) => {
      const flip = !!(q.tw && rng() < 0.5);
      return { ref: { sec: secId, lvl, i }, flip, perm: permFor(flip ? { ...q.tw, t: "mc" } : q, rng), twinPerm: q.tw ? permFor(flip ? q : { ...q.tw, t: "mc" }, rng) : null };
    });
  }
  state.round = { sec: secId, lvl, items, i: 0, answers: [], twin: null };
  return state.round;
}

const roundItem = (sections, rng, ref, review) => { const q = getItem(sections, ref); return { ref, flip: false, review, perm: permFor(q, rng), twinPerm: q.tw ? permFor({ ...q.tw, t: "mc" }, rng) : null }; };

// My misses: practise questions you missed, whenever you like (most-missed first, up to 10).
// Getting one right only moves it along the review schedule once it's due.
export function startReview(state, sections, ids, rng = Math.random) {
  const refs = ids.map(parseItemId).filter(r => r && getItem(sections, r)).slice(0, ROUND_SIZE);
  if (!refs.length) throw new Error("Nothing to review");
  state.run = null;
  state.round = { review: true, items: refs.map(ref => roundItem(sections, rng, ref, true)), i: 0, answers: [], twin: null };
  return state.round;
}
// Missed questions still on the review schedule, most-missed first, then soonest due.
export const missedIds = state => Object.entries(state.review).sort((a, b) => b[1].misses - a[1].misses || a[1].due.localeCompare(b[1].due)).map(([id]) => id);

// Daily dive: 7 mixed questions. Missed questions that are due come first; the rest are picked by the date
// from the levels you have opened in every question-bank section.
export function startDaily(state, sections, today = dayKey()) {
  if (state.daily && state.daily.last === today) throw new Error("Today's daily dive is done");
  const rng = seededRng("krillcomm-ib-daily-" + today);
  const due = dueReviews(state, today).map(parseItemId).filter(r => r && getItem(sections, r));
  const picked = due.slice(0, DAILY_SIZE);
  const pool = [];
  for (const sec of sections) if (sec.kind === "round" && sec.daily !== false)
    sec.levels.forEach((lv, lvl) => { if (levelUnlocked(state, sec, lvl)) lv.items.forEach((q, i) => pool.push({ sec: sec.id, lvl, i })); });
  const seen = new Set(picked.map(r => itemId(r.sec, r.lvl, r.i)));
  // Spread the fill across sections: shuffle, then take at most two from any one section.
  const per = {};
  for (const r of shuffled(pool, rng)) {
    if (picked.length >= DAILY_SIZE) break;
    const id = itemId(r.sec, r.lvl, r.i);
    if (seen.has(id) || (per[r.sec] || 0) >= 2) continue;
    seen.add(id); per[r.sec] = (per[r.sec] || 0) + 1; picked.push(r);
  }
  const items = picked.map(ref => roundItem(sections, rng, ref, due.some(d => d.sec === ref.sec && d.lvl === ref.lvl && d.i === ref.i)));
  state.round = { daily: today, items, i: 0, answers: [], twin: null };
  return state.round;
}

// ---------- typed answers ----------
const numbersIn = s => [...String(s).replace(/[−–]/g, "-").matchAll(/-?\d[\d,]*(?:\.\d+)?/g)].map(m => ({ v: Number(m[0].replace(/,/g, "")), at: m.index, len: m[0].length }));
// The unit around the answer in the correct option: "$500 million" → { pre: "$", post: "million" }.
export function unitFor(option, x) {
  const text = String(option).replace(/[−–]/g, "-");
  const hit = numbersIn(text).find(n => Math.abs(Math.abs(n.v) - Math.abs(x)) <= Math.max(0.051, Math.abs(x) * 0.006));
  if (!hit) return { pre: "", post: "" };
  const pre = /\$\s*$/.test(text.slice(0, hit.at)) ? "$" : "";
  const rest = text.slice(hit.at + hit.len);
  const m = /^\s*(%|°|km\/h\b|x\b|million\b|billion\b|years?\b|months?\b|days?\b|shares\b|minutes\b|cups\b)/i.exec(rest);
  return { pre, post: m ? m[1] : "" };
}
// A typed number counts when it's the answer, allowing only for rounding: off by at most half of the last digit you
// typed (or 0.2% of the answer). It never counts when it's nearer a wrong option's number (say $1,100 of simple
// interest against $1,102.50 compounded). Signs are ignored: the options carry the direction.
export function parseTyped(text) {
  const t = String(text).replace(/[−–]/g, "-").replace(/[$,%x\s]/gi, "");
  const m = /^-?\d*\.?\d+(?:e-?\d+)?/i.exec(t);
  return m ? Number(m[0]) : null;
}
export function checkTyped(text, x, decoys = []) {
  const v = parseTyped(text);
  if (v == null) return false;
  const dp = (/\.(\d+)/.exec(String(text).replace(/,/g, ""))?.[1] || "").length;
  const off = d => Math.abs(Math.abs(v) - Math.abs(d)), miss = off(x);
  if (miss > Math.max(0.5 * 10 ** -dp + 1e-9, Math.abs(x) * 0.002)) return false;
  return !decoys.some(d => Math.abs(Math.abs(d) - Math.abs(x)) > 1e-9 && off(d) < miss);
}

// The question as the player sees it.
export function view(sec, lvl, q, perm, extra) {
  const base = { sec, lvl, text: q.q, why: !!q.why, story: !!q.story, ...extra };
  if (q.t === "say") return { ...base, kind: "say", secs: q.s || 60, answer: q.a, check: q.k, follow: q.f || null };
  const correctSource = q.a ?? 0;
  return { ...base, kind: "mc", options: perm.map(k => q.o[k]), correct: perm.indexOf(correctSource), near: (q.n || []).map(k => perm.indexOf(k)), explanation: q.e, table: q.tb || null, timer: q.timer || 0, hasTwin: !!q.tw,
    // Levels 2 and 3: questions with a checked number ask you to type it before the options appear.
    recall: lvl >= 1 && typeof q.x === "number" && numbersIn(q.o[correctSource]).length === 1
      ? { x: q.x, unit: unitFor(q.o[correctSource], q.x), decoys: q.o.filter((_, k) => k !== correctSource).flatMap(o => numbersIn(o).map(n => n.v)) } : null };
}
export function viewItem(sections, round, index = round.i) {
  const it = round.items[index], sec = sectionById(sections, it.ref.sec);
  const base = it.g || sec.levels[it.ref.lvl].items[it.ref.i];
  const q = it.flip ? { ...base.tw, t: "mc", tw: base } : base;
  return view(sec, it.ref.lvl, q, it.perm, { id: itemId(it.ref.sec, it.ref.lvl, it.ref.i), number: index + 1, total: round.items.length,
    boss: !round.daily && !round.review && index === round.items.length - 1, review: !!it.review, hasTwin: !!base.tw });
}
// A question by its id, options in their original order (for the My misses list).
export function viewById(sections, id) {
  const ref = parseItemId(id), q = ref && getItem(sections, ref);
  if (!q) return null;
  const sec = sectionById(sections, ref.sec);
  return view(sec, ref.lvl, q, q.t === "mc" ? q.o.map((_, k) => k) : null, { id, number: ref.i + 1, total: sec.levels[ref.lvl].items.length });
}
// The similar question shown right after a missed multiple-choice question.
export function viewTwin(sections, round, index = round.i) {
  const it = round.items[index], sec = sectionById(sections, it.ref.sec);
  const base = it.g || sec.levels[it.ref.lvl].items[it.ref.i];
  if (!base.tw) return null;
  const q = it.flip ? base : { ...base.tw, t: "mc" };
  return view(sec, it.ref.lvl, q, it.twinPerm, { id: itemId(it.ref.sec, it.ref.lvl, it.ref.i) + "-similar", number: index + 1, total: round.items.length, twin: true });
}

export const gradeChoice = (v, choice) => choice === v.correct ? "correct" : v.near.includes(choice) ? "near" : "far";
// Say-it-out-loud: correct only if every checklist point was hit; half or more is "near".
export const gradeTicks = ticks => ticks.every(Boolean) ? "correct" : ticks.filter(Boolean).length * 2 >= ticks.length ? "near" : "far";

// Practising your misses is practice: no depth, no combo change.
const STILL = state => ({ delta: 0, combo: state.combo || 0, lostCombo: 0, bossBeaten: false, zones: [], skins: [] });
export function move(state, grade, boss) {
  const before = state.depth, prevBest = state.best, prevCombo = state.combo || 0;
  const combo = grade === "correct" ? prevCombo + 1 : 0;
  const bonus = grade === "correct" && boss ? BOSS_BONUS : 0;
  const step = grade === "correct" ? comboStep(combo) + bonus : DEPTH_STEP[grade];
  state.combo = combo;
  state.depth = Math.min(MAX_DEPTH, Math.max(0, before + step));
  state.best = Math.max(state.best, state.depth);
  state.stats.answered++; if (grade === "correct") state.stats.correct++;
  return { delta: state.depth - before, combo, lostCombo: grade === "correct" ? 0 : prevCombo, bossBeaten: bonus > 0,
    zones: ZONES.filter(z => z.m > prevBest && z.m <= state.best), skins: SKINS.filter(k => k.m > prevBest && k.m <= state.best) };
}
// Sinking outside a round (the first pass of a case or sizing question): no combo change.
export function sinkBonus(state, metres) {
  const prevBest = state.best, before = state.depth;
  state.depth = Math.min(MAX_DEPTH, state.depth + metres); state.best = Math.max(state.best, state.depth);
  return { delta: state.depth - before, zones: ZONES.filter(z => z.m > prevBest && z.m <= state.best), skins: SKINS.filter(k => k.m > prevBest && k.m <= state.best) };
}

function settle(state, v, grade, today) {
  if (v.id && !v.id.includes("-similar") && !/^drill-/.test(v.id)) {
    if (grade !== "correct") recordMiss(state, v.id, today);
    else recordReview(state, v.id, true, today);
  }
}
// typed: what the player typed for a recall question (null = skipped). The right option after a wrong or
// skipped number counts as "close", not correct: you recognised the answer but couldn't produce it.
export function answerMC(state, sections, choice, today = dayKey(), typed) {
  const round = state.round;
  if (!round || round.answers.length > round.i) throw new Error("No open question to answer");
  const v = viewItem(sections, round);
  if (v.kind !== "mc") throw new Error("Not a multiple-choice question");
  const recalled = !v.recall || (typed != null && checkTyped(typed, v.recall.x, v.recall.decoys));
  let grade = gradeChoice(v, choice);
  if (grade === "correct" && !recalled) grade = "near";
  const m = round.review ? STILL(state) : move(state, grade, v.boss);
  settle(state, v, grade, today);
  round.answers.push({ choice, grade, delta: m.delta, combo: m.combo, boss: m.bossBeaten, typed: typed ?? null, recalled });
  return { view: v, grade, ...m };
}
export function answerSay(state, sections, ticks, today = dayKey()) {
  const round = state.round;
  if (!round || round.answers.length > round.i) throw new Error("No open question to answer");
  const v = viewItem(sections, round);
  if (v.kind !== "say") throw new Error("Not a say-it-out-loud question");
  const grade = gradeTicks(ticks), m = round.review ? STILL(state) : move(state, grade, v.boss);
  settle(state, v, grade, today);
  round.answers.push({ ticks, grade, delta: m.delta, combo: m.combo, boss: m.bossBeaten });
  return { view: v, grade, ...m };
}
export function answerTwin(state, sections, choice) {
  const round = state.round, v = viewTwin(sections, round);
  if (!v) throw new Error("No similar question here");
  const grade = gradeChoice(v, choice);
  round.twin = { i: round.i, choice, grade };
  return { view: v, grade, delta: 0, zones: [], skins: [] }; // practice: no depth
}
export function advance(state) {
  const round = state.round;
  if (!round || round.answers.length <= round.i) return false;
  round.i++; round.twin = null;
  return round.i >= round.items.length;
}

export function finishRound(state, sections, today = dayKey()) {
  const round = state.round;
  if (!round || round.answers.length !== round.items.length) throw new Error("Round is not finished");
  const score = round.answers.filter(a => a.grade === "correct").length, total = round.items.length;
  const missed = round.answers.map((a, k) => a.grade === "correct" ? null : viewItem(sections, round, k)).filter(Boolean);
  state.round = null;
  if (round.review) return { reviewRound: true, score, total, missed };
  if (round.daily) {
    const d = state.daily || { streak: 0, bestStreak: 0 };
    const streak = (d.last === round.daily || d.last === addDays(round.daily, -1) ? d.streak : 0) + 1;
    state.daily = { last: round.daily, streak, bestStreak: Math.max(d.bestStreak || 0, streak), score, total };
    return { daily: true, score, total, missed, streak, bestStreak: state.daily.bestStreak };
  }
  const sec = sectionById(sections, round.sec), key = levelKey(sec.id, round.lvl);
  const before = levelScore(state, sec, round.lvl) ?? 0;
  const rec = state.levels[key] || { best: 0, plays: 0 };
  state.levels[key] = { best: Math.max(rec.best, score), plays: rec.plays + 1, last: score, date: today };
  let treasure = null;
  if (score === total && !state.treasure[key]) { state.treasure[key] = true; treasure = treasureFor(sec, round.lvl); }
  const unlocked = before < PASS && score >= PASS && round.lvl < sec.levels.length - 1 ? round.lvl + 1 : null;
  return { sec: sec.id, lvl: round.lvl, score, total, missed, treasure, unlocked, best: state.levels[key].best, mastered: sectionMastered(state, sec) };
}

// Case and sizing levels: each item is played on its own; passing it marks it done for the level.
export function recordSetItem(state, sec, lvl, i, passed) {
  const key = levelKey(sec.id, lvl), before = levelScore(state, sec, lvl), first = passed && !state.sets[key]?.[i];
  if (passed) state.sets[key] = { ...(state.sets[key] || {}), [i]: true };
  const sink = first ? sinkBonus(state, DEPTH_STEP.setPass) : { delta: 0, zones: [], skins: [] };
  const after = levelScore(state, sec, lvl);
  let treasure = null;
  if (after >= sec.levels[lvl].items.length && !state.treasure[key]) { state.treasure[key] = true; treasure = treasureFor(sec, lvl); }
  const unlocked = before < PASS && after >= PASS && lvl < sec.levels.length - 1 ? lvl + 1 : null;
  return { treasure, unlocked, done: after, total: sec.levels[lvl].items.length, ...sink };
}
// A staged run (case, sizing, mock) passes when you tick at least 80% of all its checklist points.
export const RUN_PASS = 0.8;
export function scoreRun(results) {
  const hit = results.reduce((a, r) => a + r.hit, 0), total = results.reduce((a, r) => a + r.total, 0);
  return { hit, total, pct: total ? hit / total : 0, passed: total > 0 && hit / total >= RUN_PASS };
}
// Mock summary: checklist score per area, weakest first, with the points you missed.
export function mockSummary(results) {
  const areas = {};
  for (const r of results) {
    const a = areas[r.area] || (areas[r.area] = { area: r.area, hit: 0, total: 0, over: 0, missed: [] });
    a.hit += r.hit; a.total += r.total; a.over += Math.max(0, r.over || 0); a.missed.push(...(r.missed || []));
  }
  const list = Object.values(areas).map(a => ({ ...a, pct: a.total ? a.hit / a.total : 1 })).sort((x, y) => x.pct - y.pct);
  return { ...scoreRun(results), areas: list, needsWork: list.filter(a => a.pct < RUN_PASS || a.over > 15) };
}
