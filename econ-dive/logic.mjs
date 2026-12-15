// Pure game rules: no DOM, so they run in Node tests and in the browser.

export const STORAGE_KEY = "comm171-econ-dive-v1";
export const ROUND_SIZE = 10;
// Metres moved per answer: sink when right, rise a little when close, rise more when far off.
export const DEPTH_STEP = { correct: 120, near: -30, far: -80 };

export function freshState() {
  return { v: 1, unlocked: 0, cleared: {}, depth: 0, best: 0, last: {}, attempts: {}, round: null, stats: { answered: 0, correct: 0 } };
}

export function loadState(storage) {
  try {
    const raw = storage && storage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const saved = JSON.parse(raw);
    if (!saved || saved.v !== 1) return freshState();
    return { ...freshState(), ...saved, stats: { ...freshState().stats, ...(saved.stats || {}) } };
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
  return { week: weekIndex, items: shuffled(chosen, rng).slice(0, ROUND_SIZE), i: 0, answers: [], attempt: (state.attempts[week.id] || 0) + 1 };
}

export function questionId(week, item) {
  return `${week.id}-${item.slot + 1}-${String.fromCharCode(97 + item.variant)}`;
}

// The question as the player sees it: options in display order, with the correct and near-miss positions.
export function viewQuestion(weeks, round, index = round.i) {
  const week = weeks[round.week];
  const item = round.items[index];
  const q = week.slots[item.slot][item.variant];
  const correctSource = q.a != null ? q.a : 0;
  const options = item.perm.map(source => q.o[source]);
  return {
    id: questionId(week, item), week, number: index + 1, text: q.q, options,
    correct: item.perm.indexOf(correctSource),
    near: (q.n || []).map(source => item.perm.indexOf(source)),
    explanation: q.e, graph: q.g || null, qgraph: q.qg || null, table: q.tb || null, draw: !!q.d,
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
  const before = state.depth;
  state.depth = Math.max(0, before + DEPTH_STEP[grade]);
  state.best = Math.max(state.best, state.depth);
  state.stats.answered++;
  if (grade === "correct") state.stats.correct++;
  round.answers.push({ choice, grade });
  return { view, grade, delta: state.depth - before };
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

// Close a finished round: 10/10 unlocks the next week; anything less repeats the week with new variants.
export function finishRound(state, weeks) {
  const round = state.round;
  if (!round || round.answers.length !== round.items.length) throw new Error("Round is not finished");
  const week = weeks[round.week];
  const score = round.answers.filter(a => a.grade === "correct").length;
  const passed = score === round.items.length;
  const missed = round.answers.map((a, k) => a.grade === "correct" ? null : viewQuestion(weeks, round, k)).filter(Boolean);
  if (passed) {
    state.cleared[week.id] = true;
    state.unlocked = Math.max(state.unlocked, Math.min(round.week + 1, weeks.length - 1));
  } else {
    state.attempts[week.id] = (state.attempts[week.id] || 0) + 1;
  }
  state.round = null;
  const finished = passed && round.week === weeks.length - 1;
  return { passed, score, total: round.items.length, missed, nextWeek: passed ? Math.min(round.week + 1, weeks.length - 1) : round.week, finished };
}

export function startRound(state, weeks, weekIndex, rng = Math.random) {
  if (weekIndex > state.unlocked) throw new Error("Week is locked");
  state.round = buildRound(weeks, weekIndex, state, rng);
  return state.round;
}
