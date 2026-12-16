// Pure game rules: no DOM, so they run in Node tests and in the browser.

export const STORAGE_KEY = "comm171-econ-dive-v1";
export const ROUND_SIZE = 10;
// Metres moved per answer: sink when right, rise a little when close, rise more when far off.
export const DEPTH_STEP = { correct: 120, near: -30, far: -80 };

// Combo dives: every correct answer in a row sinks 20 m further than the last, up to +120 m.
export const COMBO = { step: 20, cap: 6 };
export const comboStep = combo => DEPTH_STEP.correct + COMBO.step * Math.min(Math.max(combo, 1) - 1, COMBO.cap);
// The sea floor at Challenger Deep: the sub cannot sink below it.
export const MAX_DEPTH = 10935;
// Depth zones: crossing one for the first time shows its name and sends one of its creatures past the sub.
export const ZONES = [
  { m: 200, name: "Twilight zone", creature: "lanternfish", fact: "Sunlight fades. Lanternfish glow here with light organs called photophores." },
  { m: 1000, name: "Midnight zone", creature: "anglerfish", fact: "No sunlight reaches this deep. Anglerfish lure prey with a glowing rod." },
  { m: 2000, name: "Sperm whale depth", creature: "whale", fact: "Sperm whales dive to about 2,000 m to hunt squid." },
  { m: 4000, name: "Abyssal zone", creature: "dumbo", fact: "Near-freezing and pitch black. Dumbo octopuses flap ear-like fins to swim." },
  { m: 6000, name: "Hadal zone", creature: "amphipod", fact: "The ocean trenches. Scavenging amphipods crowd onto anything that sinks." },
  { m: 8000, name: "Snailfish depths", creature: "snailfish", fact: "Snailfish are the deepest fish ever filmed, at about 8,300 m." },
  { m: 10900, name: "Challenger Deep", creature: "flag", fact: "The deepest point in the ocean. Plant your flag: you reached the bottom." },
];

// Boss question: the last question of every week round is that week's hardest concept
// (graphs, tables, draw prompts and calculations score highest). Beating it sinks a bonus.
export const BOSS_BONUS = 100;
const hardness = q => (q.qg ? 3 : 0) + (q.tb ? 3 : 0) + (q.d ? 2 : 0) + (q.o.filter(o => /\d/.test(o)).length >= 3 ? 1.5 : 0) + q.q.length / 150;
export function bossSlot(week) {
  const scores = week.slots.map(v => v.reduce((a, q) => a + hardness(q), 0) / v.length);
  return scores.indexOf(Math.max(...scores));
}

// Treasure: a perfect round on a week drops that week's treasure into the collection.
export const TREASURES = {
  2: { name: "Sand dollar", sprite: "sanddollar" },
  3: { name: "Conch shell", sprite: "conch" },
  4: { name: "Starfish", sprite: "starfish" },
  5: { name: "Silver key", sprite: "key" },
  7: { name: "Emerald", sprite: "gem" },
  8: { name: "Old sea chart", sprite: "seachart" },
  12: { name: "Pirate doubloon", sprite: "coin" },
  13: { name: "Message in a bottle", sprite: "bottle" },
  14: { name: "Black pearl", sprite: "pearl" },
  15: { name: "Ship's anchor", sprite: "anchor" },
  16: { name: "Brass compass", sprite: "compass" },
  17: { name: "Treasure chest", sprite: "chest" },
  18: { name: "Ruby ring", sprite: "ring" },
  19: { name: "Sea king's crown", sprite: "crown" },
};

// Krill costumes, each unlocked by reaching a depth.
export const SKINS = [
  { id: "red", name: "Classic krill", m: 0 },
  { id: "gold", name: "Gold krill", m: 1000 },
  { id: "glow", name: "Glow krill", m: 4000 },
  { id: "ghost", name: "Ghost krill", m: 6000 },
  { id: "legend", name: "Legend krill", m: 10900 },
];
export const skinUnlocked = (state, id) => { const k = SKINS.find(x => x.id === id); return !!k && state.best >= k.m; };

// Daily dive: 5 questions from every week, picked by the date so each day is new.
export const DAILY_SIZE = 5;
export const dayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const prevDay = key => new Date(Date.parse(key + "T12:00:00Z") - 86400000).toISOString().slice(0, 10);
export function seededRng(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// The streak still alive today: it counts if the last daily dive was today or yesterday.
export function dailyStreak(state, today = dayKey()) {
  const d = state.daily;
  return d && (d.last === today || d.last === prevDay(today)) ? d.streak : 0;
}
export function startDaily(state, weeks, today = dayKey()) {
  if (state.daily && state.daily.last === today) throw new Error("Today's daily dive is done");
  const nomath = !!state.nomath, rng = seededRng("krillcomm-daily-" + (nomath ? "nm-" : "") + today), pool = [];
  weeks.forEach((week, w) => week.slots.forEach((variants, slot) => {
    const ok = variants.map((q, variant) => variant).filter(v => !nomath || !isMath(variants[v]));
    if (ok.length) pool.push({ w, slot, ok });
  }));
  const items = shuffled(pool, rng).slice(0, DAILY_SIZE).map(({ w, slot, ok }) => {
    const variant = ok[Math.floor(rng() * ok.length)], q = weeks[w].slots[slot][variant];
    return { week: w, slot, variant, perm: q.a != null ? [0, 1, 2, 3] : shuffled([0, 1, 2, 3], rng) };
  });
  state.round = { week: items[0].week, daily: today, nomath, items, i: 0, answers: [], attempt: 1 };
  return state.round;
}

// No-math mode: concept questions only (no tables, no numeric answers, no "calculate").
const MATH_WORDS = /\b(calculate|how much|by how much|what is the (inflation|unemployment|real|nominal|cpi|gdp|tariff|price|revenue|multiplier))/i;
export const isMath = q => !!q.tb || q.o.filter(o => /\d/.test(o)).length >= 3 || MATH_WORDS.test(q.q);
// Every concept question for a week, grouped by concept: one group per slot, plus each extra on its own.
export function conceptGroups(week) {
  const groups = week.slots.map((variants, slot) => variants.map((q, variant) => ({ slot, variant, q })).filter(c => !isMath(c.q))).filter(g => g.length);
  (week.extra || []).forEach((q, variant) => { if (!isMath(q)) groups.push([{ slot: -1, x: true, variant, q }]); });
  return groups;
}
function buildConceptRound(weeks, weekIndex, state, rng) {
  const week = weeks[weekIndex], used = new Set((state.lastNm || {})[week.id] || []);
  const key = c => (c.x ? "x" : c.slot) + "-" + c.variant;
  const groups = shuffled(conceptGroups(week), rng).map(g => shuffled(g, rng));
  const picked = [];
  // Questions not seen last round come first, one per concept per pass; seen ones only fill any gap.
  for (const fresh of [true, false])
    for (let pass = 0; picked.length < ROUND_SIZE && pass < 9; pass++)
      for (const g of groups) {
        const c = g.filter(c => used.has(key(c)) !== fresh && !picked.includes(c))[0];
        if (c && picked.length < ROUND_SIZE && (pass > 0 || !picked.some(p => g.includes(p)))) picked.push(c);
      }
  // The boss is the hardest concept question in the round.
  const boss = picked.reduce((b, c, k) => hardness(c.q) > hardness(picked[b].q) ? k : b, 0);
  picked.push(picked.splice(boss, 1)[0]);
  state.lastNm = { ...(state.lastNm || {}), [week.id]: picked.map(key) };
  const items = picked.map(c => ({ slot: c.slot, variant: c.variant, ...(c.x ? { x: true } : {}), perm: c.q.a != null ? [0, 1, 2, 3] : shuffled([0, 1, 2, 3], rng) }));
  return { week: weekIndex, items, boss: true, nomath: true, i: 0, answers: [], attempt: (state.attempts["nm" + week.id] || 0) + 1 };
}

export function freshState() {
  return { v: 1, cleared: {}, nmCleared: {}, nomath: false, lastNm: {}, treasure: {}, skin: "red", daily: null, depth: 0, best: 0, combo: 0, last: {}, attempts: {}, round: null, stats: { answered: 0, correct: 0 } };
}

export function loadState(storage) {
  try {
    const raw = storage && storage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const saved = JSON.parse(raw);
    if (!saved || saved.v !== 1) return freshState();
    const state = { ...freshState(), ...saved, stats: { ...freshState().stats, ...(saved.stats || {}) } };
    // Saves from before treasure existed: every week already cleared earns its treasure.
    if (!saved.treasure) state.treasure = { ...state.cleared };
    return state;
  } catch {
    return freshState();
  }
}

export function saveState(storage, state) {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState(storage) {
  try { storage && storage.removeItem(STORAGE_KEY); } catch { /* storage unavailable */ }
  return freshState();
}

function shuffled(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Choose a variant for one concept slot, never repeating the one used in the previous round.
export function pickVariant(count, previous, rng) {
  if (count <= 1) return 0;
  if (previous == null || previous < 0 || previous >= count) return Math.floor(rng() * count);
  let v = Math.floor(rng() * (count - 1));
  if (v >= previous) v++;
  return v;
}

export function buildRound(weeks, weekIndex, state, rng = Math.random) {
  const week = weeks[weekIndex];
  const previous = state.last[week.id] || [];
  const chosen = week.slots.map((variants, slot) => {
    const variant = pickVariant(variants.length, previous[slot], rng);
    const fixed = variants[variant].a != null;
    return { slot, variant, perm: fixed ? [0, 1, 2, 3] : shuffled([0, 1, 2, 3], rng) };
  });
  state.last[week.id] = chosen.map(c => c.variant);
  const boss = bossSlot(week);
  const items = shuffled(chosen.filter(c => c.slot !== boss), rng).slice(0, ROUND_SIZE - 1).concat(chosen[boss]);
  return { week: weekIndex, items, boss: true, i: 0, answers: [], attempt: (state.attempts[week.id] || 0) + 1 };
}

export function questionId(week, item) {
  if (item.x) return `${week.id}-x${item.variant + 1}`;
  return `${week.id}-${item.slot + 1}-${String.fromCharCode(97 + item.variant)}`;
}

// The question as the player sees it: options in display order, with the correct and near-miss positions.
export function viewQuestion(weeks, round, index = round.i) {
  const item = round.items[index];
  const week = weeks[item.week ?? round.week];
  const q = item.x ? week.extra[item.variant] : week.slots[item.slot][item.variant];
  const correctSource = q.a != null ? q.a : 0;
  const options = item.perm.map(source => q.o[source]);
  return {
    id: questionId(week, item), week, number: index + 1, text: q.q, options,
    correct: item.perm.indexOf(correctSource),
    near: (q.n || []).map(source => item.perm.indexOf(source)),
    explanation: q.e, graph: q.g || null, qgraph: q.qg || null, table: q.tb || null, draw: !!q.d,
    total: round.items.length, boss: !!round.boss && index === round.items.length - 1,
  };
}

export function gradeChoice(view, choice) {
  if (choice === view.correct) return "correct";
  return view.near.includes(choice) ? "near" : "far";
}

export function answerCurrent(state, weeks, choice) {
  const round = state.round;
  if (!round || round.answers.length > round.i) throw new Error("No open question to answer");
  const view = viewQuestion(weeks, round);
  const grade = gradeChoice(view, choice);
  const before = state.depth, prevBest = state.best, prevCombo = state.combo || 0;
  const combo = grade === "correct" ? prevCombo + 1 : 0;
  const bonus = grade === "correct" && view.boss ? BOSS_BONUS : 0;
  const step = grade === "correct" ? comboStep(combo) + bonus : DEPTH_STEP[grade];
  state.combo = combo;
  state.depth = Math.min(MAX_DEPTH, Math.max(0, before + step));
  state.best = Math.max(state.best, state.depth);
  state.stats.answered++;
  if (grade === "correct") state.stats.correct++;
  const delta = state.depth - before;
  const zones = ZONES.filter(z => z.m > prevBest && z.m <= state.best);
  const skins = SKINS.filter(k => k.m > prevBest && k.m <= state.best);
  round.answers.push({ choice, grade, delta, combo, zones: zones.map(z => z.m), boss: bonus > 0 });
  return { view, grade, delta, combo, lostCombo: grade === "correct" ? 0 : prevCombo, zones, skins, bossBeaten: bonus > 0 };
}

export function advance(state) {
  const round = state.round;
  if (!round || round.answers.length <= round.i) return false;
  round.i++;
  return round.i >= round.items.length;
}

export function roundComplete(state) {
  return !!state.round && state.round.answers.length === state.round.items.length;
}

// Close a finished round: 10/10 clears the week (every week is always open); anything less repeats the week with new variants.
export function finishRound(state, weeks) {
  const round = state.round;
  if (!round || round.answers.length !== round.items.length) throw new Error("Round is not finished");
  const score = round.answers.filter(a => a.grade === "correct").length;
  const missed0 = round.answers.map((a, k) => a.grade === "correct" ? null : viewQuestion(weeks, round, k)).filter(Boolean);
  if (round.daily) {
    const d = state.daily || { streak: 0, bestStreak: 0 };
    const streak = dailyStreak(state, round.daily) + 1;
    state.daily = { last: round.daily, streak, bestStreak: Math.max(d.bestStreak || 0, streak), score, total: round.items.length };
    state.round = null;
    return { daily: true, score, total: round.items.length, missed: missed0, streak, bestStreak: state.daily.bestStreak };
  }
  const week = weeks[round.week];
  if (round.nomath) {
    const passed = score === round.items.length;
    if (passed) state.nmCleared = { ...(state.nmCleared || {}), [week.id]: true };
    else state.attempts["nm" + week.id] = (state.attempts["nm" + week.id] || 0) + 1;
    state.round = null;
    return { nomath: true, week: round.week, passed, score, total: round.items.length, missed: missed0, nextWeek: passed ? Math.min(round.week + 1, weeks.length - 1) : round.week, finished: false, treasure: null };
  }
  const passed = score === round.items.length;
  const missed = missed0;
  let treasure = null;
  if (passed) {
    if (!state.treasure[week.id] && TREASURES[week.id]) treasure = { week: week.id, ...TREASURES[week.id] };
    state.treasure[week.id] = true;
    state.cleared[week.id] = true;
  } else {
    state.attempts[week.id] = (state.attempts[week.id] || 0) + 1;
  }
  state.round = null;
  const finished = passed && round.week === weeks.length - 1;
  return { passed, score, total: round.items.length, missed, nextWeek: passed ? Math.min(round.week + 1, weeks.length - 1) : round.week, finished, treasure };
}

export function startRound(state, weeks, weekIndex, rng = Math.random) {
  if (!weeks[weekIndex]) throw new Error("No such week");
  state.round = state.nomath ? buildConceptRound(weeks, weekIndex, state, rng) : buildRound(weeks, weekIndex, state, rng);
  return state.round;
}
