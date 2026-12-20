// Treadmill mode: glance and tap only. Each Learn card (learn.mjs) becomes a short reading card, followed by
// 3 multiple-choice questions taken from its section's own levels, easier to harder. Nothing here is new
// content: the reading card is the Learn card's bullets and one line of its worked example, and the
// questions are the level questions (or their "similar question" versions), so answers feed the same
// depth, missed list and review schedule as normal mode. Treadmill answers never set level scores or unlocks.
import { LEARN } from "./learn.mjs";
import { getItem, parseItemId, view, permFor, gradeChoice, move, recordMiss, recordReview, dayKey, shuffled } from "./logic.mjs";

export const TREAD_SIZE = 3; // questions after each reading card
// Sections with reading cards, in home-screen order.
export const TREAD_SECS = ["core", "acct", "adv", "ev", "dcf", "merger", "lbo"];

// Per Learn card: [the phrase to highlight (from its bullets), example lines to show, level question ids].
// Question ids are sec-level-number; every multiple-choice question of these sections sits under one card.
export const TREAD = {
  core: {
    tvm: ["Discount rate = your opportunity cost", [0], ["core-1-1", "core-2-1", "core-2-2"]],
    npv: ["NPV = PV of the future cash flows − the upfront cost", [2, 3], ["core-1-3", "core-2-7", "core-2-10"]],
    irr: ["IRR = the discount rate at which NPV = 0", [0], ["core-1-6", "core-1-7", "core-1-9", "core-3-5", "core-3-10"]],
    wacc: ["WACC = % Equity × Cost of Equity + % Debt × Cost of Debt × (1 − tax rate)", [0, 1], ["core-2-5", "core-2-8", "core-3-2"]],
    value: ["Worth more with bigger, faster-growing or less risky cash flows", [0], ["core-1-4", "core-2-4", "core-3-3", "core-3-6", "core-3-8"]],
  },
  acct: {
    three: ["Assets = Liabilities + Equity", [0, 1], ["acct-1-1", "acct-2-6", "acct-3-5", "acct-3-10"]],
    walk: ["Income Statement → Cash Flow Statement → Balance Sheet", [0, 1], ["acct-2-1", "acct-2-3", "acct-3-2"]],
    wc: ["Working Capital = operational current assets − operational current liabilities", [0], ["acct-1-6", "acct-1-8", "acct-2-4", "acct-2-9", "acct-2-10", "acct-3-8"]],
    capex: ["Depreciation spreads the cost over the asset's life", [0], ["acct-1-5", "acct-2-7"]],
    fcf: ["FCF = Cash Flow from Operations − CapEx", [0, 1], ["acct-1-4", "acct-1-9"]],
    ratios: ["ROIC = NOPAT ÷ Invested Capital", [1], ["acct-3-3", "acct-3-7"]],
  },
  adv: {
    debt: ["Rates rise → Market Value falls", [1], ["adv-1-1", "adv-2-8", "adv-3-7"]],
    "equity-method": ["~20–50% stake: equity method", [0], ["adv-1-2", "adv-2-1", "adv-2-10", "adv-3-5", "adv-3-9"]],
    sbc: ["a non-cash expense", [0, 1], ["adv-1-5", "adv-3-3"]],
    lifo: ["Rising costs + LIFO → higher COGS, lower Net Income, lower taxes, more cash", [1], ["adv-1-6", "adv-2-2", "adv-3-2"]],
    dtl: ["Deferred Tax Liability: less cash tax now, more later", [1], ["adv-1-7", "adv-2-4", "adv-2-5", "adv-3-8"]],
    goodwill: ["the excess becomes Goodwill", [0, 2], ["adv-1-9", "adv-2-7"]],
  },
  ev: {
    "eqv-ev": ["Enterprise Value: the core business, to all investors", [1], ["ev-1-2", "ev-1-4", "ev-1-6"]],
    bridge: ["EV = Equity Value − Cash (and other non-core assets) + Debt + Preferred + NCI", [0], ["ev-1-3", "ev-2-1", "ev-3-3", "ev-3-4"]],
    tsm: ["Net new shares = options − shares bought back", [0, 1], ["ev-1-7", "ev-2-2", "ev-2-5", "ev-3-9"]],
    events: ["does the core business change, or just the financing?", [0, 1], ["ev-2-4", "ev-2-7", "ev-2-8", "ev-3-6", "ev-3-7"]],
    multiples: ["Match the top and bottom of a multiple to the same investors", [0], ["ev-1-9", "ev-2-9", "ev-3-1"]],
  },
  dcf: {
    ufcf: ["UFCF = EBIT × (1 − tax rate) + D&A − increase in Working Capital − CapEx", [0, 1], ["dcf-2-1", "dcf-3-8"]],
    capm: ["Cost of Equity = Risk-Free Rate + Beta × Equity Risk Premium", [0], ["dcf-2-2", "dcf-3-7"]],
    tv: ["Terminal Value = the value of all cash flows after the projection period", [0], ["dcf-1-5", "dcf-2-4", "dcf-2-5", "dcf-3-4", "dcf-3-5"]],
    discount: ["Discount each year's UFCF and the Terminal Value back at WACC", [0], ["dcf-1-8", "dcf-2-7", "dcf-2-8", "dcf-3-2", "dcf-3-10"]],
    comps: ["Usually higher: they include a control premium", [0, 1], ["dcf-1-1", "dcf-1-3", "dcf-1-6", "dcf-1-9", "dcf-2-9"]],
  },
  merger: {
    "why-buy": ["Buy when the expected return beats the price", [0, 1], ["merger-1-1", "merger-1-9", "merger-2-8", "merger-3-5"]],
    model: ["Combined EPS above the buyer's EPS → accretive", [1], ["merger-1-3", "merger-1-6", "merger-2-3", "merger-2-5", "merger-2-9"]],
    costs: ["Cost of Stock = 1 ÷ buyer's P / E", [2], ["merger-1-4", "merger-2-1", "merger-2-2", "merger-3-10"]],
    rule: ["Cost < yield → accretive", [0, 1], ["merger-2-6", "merger-3-2", "merger-3-7", "merger-3-8"]],
    synergies: ["Cost synergies", [0], ["merger-1-7", "merger-3-3"]],
  },
  lbo: {
    "lbo-why": ["Leverage: less Equity upfront → bigger returns, and bigger losses", [1], ["lbo-1-2", "lbo-1-3", "lbo-1-9", "lbo-3-8"]],
    su: ["Sources = Uses, so Equity is the plug", [1, 2], ["lbo-1-6", "lbo-2-2", "lbo-3-3"]],
    paydown: ["Exit Equity = Exit EV − remaining Debt", [1, 2], ["lbo-2-4", "lbo-2-10", "lbo-3-1", "lbo-3-7"]],
    returns: ["IRR = MoM^(1 ÷ years) − 1", [0, 1], ["lbo-2-1", "lbo-2-5", "lbo-2-7", "lbo-2-8", "lbo-3-10"]],
    drivers: ["EBITDA growth, Debt paydown, multiple expansion", [0], ["lbo-1-4", "lbo-1-7", "lbo-3-5"]],
  },
};

// The reading card for a section's k-th Learn card.
export function readingCard(secId, k) {
  const c = LEARN[secId][k], [key, lines] = TREAD[secId][c.id];
  return { id: c.id, title: c.title, key, sentences: c.sum, example: { title: c.ex.title, lines: lines.map(i => c.ex.lines[i]) } };
}

// Which questions follow a card: due reviews first (so misses come back), then ones not seen in this mode,
// then the least recently seen. If the card has fewer than 3, the "similar" versions fill in ("~" suffix).
// The 3 are then put in level order, so they get harder.
export function pickQuestions(state, sections, secId, k, today = dayKey(), rng = Math.random) {
  const ids = TREAD[secId][LEARN[secId][k].id][2], seen = state.treadSeen || {};
  const due = id => state.review[id] && state.review[id].due <= today;
  const rank = id => due(id) ? 0 : !seen[id] ? 1 : 2;
  const order = shuffled(ids, rng).sort((a, b) => rank(a) - rank(b) || (seen[a] || "").localeCompare(seen[b] || ""));
  let picked = order.slice(0, TREAD_SIZE);
  for (const id of order) if (picked.length < TREAD_SIZE && getItem(sections, parseItemId(id)).tw) picked.push(id + "~");
  const lvlOf = id => parseItemId(id.replace("~", "")).lvl, nOf = id => parseItemId(id.replace("~", "")).i;
  return picked.sort((a, b) => lvlOf(a) - lvlOf(b) || nOf(a) - nOf(b) || a.length - b.length);
}

// One treadmill session: a section, from card k on. Phases: "read" → "q" ⇄ "fb" (×3) → next card.
export function startTread(state, sections, secId, k = state.treadPos?.[secId] || 0, today = dayKey(), rng = Math.random) {
  const n = LEARN[secId].length;
  k = ((k % n) + n) % n;
  const qs = pickQuestions(state, sections, secId, k, today, rng).map(id => ({ id, perm: permFor(treadQ(sections, id), rng) }));
  state.tread = { ...(state.tread || {}), run: { sec: secId, k, phase: "read", qs, qi: 0, answers: [], right: 0, total: 0 } };
  (state.treadPos ||= {})[secId] = k;
  return state.tread.run;
}
// The question behind an id: "core-2-1" is the level question, "core-2-1~" its similar version.
export function treadQ(sections, id) {
  const base = getItem(sections, parseItemId(id.replace("~", "")));
  return id.endsWith("~") ? { ...base.tw, t: "mc" } : base;
}
export function treadView(sections, run = null) {
  const q = run.qs[run.qi], ref = parseItemId(q.id.replace("~", "")), sec = sections.find(s => s.id === ref.sec);
  return { ...view(sec, ref.lvl, treadQ(sections, q.id), q.perm, { id: q.id }), recall: null, why: false, number: run.qi + 1, total: run.qs.length };
}
// A tap: same grading, depth and combo as normal mode. A miss goes on the review schedule (a miss on a
// similar version schedules its level question); a right answer to a due level question moves it along.
export function answerTread(state, sections, choice, today = dayKey()) {
  const run = state.tread?.run;
  if (!run || run.phase !== "q") throw new Error("No open treadmill question");
  const v = treadView(sections, run), grade = gradeChoice(v, choice), base = v.id.replace("~", "");
  const m = move(state, grade, false);
  if (grade !== "correct") recordMiss(state, base, today);
  else if (!v.id.endsWith("~")) recordReview(state, base, true, today);
  (state.treadSeen ||= {})[base] = today;
  run.answers.push({ choice, grade }); run.total++; if (grade === "correct") run.right++;
  run.phase = "fb";
  return { view: v, grade, ...m };
}
// Next: after the reading card, the first question; after an answer, the next question, or the next card.
export function treadNext(state, sections, today = dayKey(), rng = Math.random) {
  const run = state.tread?.run; if (!run) return null;
  if (run.phase === "read") { run.phase = "q"; return run; }
  if (run.phase === "q") return run; // answer first
  if (run.phase === "fb" && run.qi < run.qs.length - 1) { run.qi++; run.phase = "q"; return run; }
  const { right, total } = run, next = startTread(state, sections, run.sec, run.k + 1, today, rng);
  next.right = right; next.total = total; // the session tally carries across cards
  return next;
}
export const treadIds = secId => Object.values(TREAD[secId]).flatMap(t => t[2]);
