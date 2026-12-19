// Club mode: timed mock interviews. EDIT THE MIXES HERE: each club's `mix` lists the parts of its mock in order.
// Part types: tmay, behavioral, why, technical, pitch (2-minute pitch + 3 pushbacks), markets, sizing, case, product.
import { TMAY, BEHAV, WHY, WHY_CLUBS } from "./fit.mjs";
import { CASES, caseStages } from "./cases.mjs";
import { SIZING, sizingStages } from "./sizing.mjs";
import { CORE } from "./core.mjs";
import { ACCT } from "./acct.mjs";
import { ADV } from "./adv.mjs";
import { EV } from "./ev.mjs";
import { DCF } from "./dcf.mjs";
import { MERGER } from "./merger.mjs";
import { LBO } from "./lbo.mjs";

// Seconds for every timed question in the game.
export const TIMERS = {
  behavioral: 60, why: 60, tmay: 120,
  tech: 60, techWalk: 90,
  pitch: 120, pushback: 60, markets: 60,
  sizing: 300, product: 300,
  caseFramework: 120, caseExhibit: 180, caseRec: 60,
  drill: 30,
};

// Investing clubs: the stock pitch (and the tell-me-about-yourself, why-this-club and markets parts) are off for now.
// To bring the pitch back, add { type: "pitch" } to the list.
const INVEST = [{ type: "behavioral", count: 2 }, { type: "technical", count: 2 }];
const CONSULT = [{ type: "tmay" }, { type: "behavioral", count: 2 }, { type: "why" }, { type: "sizing" }, { type: "case" }];
const PRODUCT = [{ type: "tmay" }, { type: "behavioral", count: 2 }, { type: "why" }, { type: "product" }];

export const CLUBS = WHY_CLUBS.map(c => ({ ...c, mix: c.kind === "Investing" ? INVEST : c.kind === "Consulting" ? CONSULT : PRODUCT }));

// The one-line summary shown for each club in Club Mode, built from its mix: "Two behaviorals & Two Technicals".
const COUNT = ["", "One", "Two", "Three", "Four", "Five"];
const PART_LABEL = { tmay: "Tell me about yourself", why: "Why this club", pitch: "a Stock pitch", markets: "a Markets question", sizing: "Market sizing", case: "a Case", product: "Product sense" };
export function mixLabel(mix) {
  const parts = mix.map(p => p.type === "behavioral" || p.type === "technical"
    ? `${COUNT[p.count || 1] || p.count} ${p.type === "behavioral" ? "behavioral" : "Technical"}${(p.count || 1) > 1 ? "s" : ""}`
    : PART_LABEL[p.type]);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} & ${parts.at(-1)}` : parts[0];
}

// ---------- question banks used only in mocks ----------
export const PITCH = {
  q: "Pitch me a stock. You have 2 minutes.",
  k: ["The company in one sentence (what it does, how it makes money)", "A clear call: buy or sell, with a target price or upside", "2–3 thesis points, each backed by evidence", "Valuation: how you got the target (multiples or a DCF)", "Catalysts and key risks", "A clear ending line"],
  sample: "Structure: 1) Recommendation up front: 'I'd buy [company] with ~25% upside to $X.' 2) What it does in one line. 3) Thesis: 2–3 reasons the market is underestimating it, each with a fact or number. 4) Valuation: e.g. 'At 12x next year's EBITDA vs. peers at 15x…'. 5) Catalysts: what will make the market see it, and when. 6) Risks, and why you're comfortable. Pick a company you know well; the pushbacks will test it.",
};
export const PUSHBACKS = [
  { q: "What's the biggest risk to your thesis?", k: ["Names one specific, real risk (not a generic 'the market could fall')", "Explains how likely it is and how big the impact would be", "Says what would mitigate it or what you'd watch"],
    a: "Name the single risk that would hurt the thesis most, say how likely and how damaging it is, and what signal would tell you it's happening." },
  { q: "Why is the market wrong? What do you see that others don't?", k: ["A specific mispricing (e.g. the market is pricing X, but evidence suggests Y)", "Evidence or data behind your view", "Why the market hasn't noticed yet"],
    a: "Point to a specific assumption baked into the price, the evidence that it's wrong, and why investors are missing it (e.g. a misunderstood segment, short-term noise)." },
  { q: "How did you get your target price?", k: ["Names the method (comparable multiples, DCF or both)", "Key numbers: the multiple and the metric, or growth and discount rate", "Why that multiple or those assumptions are reasonable vs. peers"],
    a: "State the method and the key inputs: e.g. 14x next year's EBITDA of $X, in line with peers' median of 14x, gives an implied share price of $Y." },
  { q: "What would make you change your mind and sell?", k: ["A specific, measurable trigger (e.g. margins below X%, losing a key contract)", "Shows discipline, not attachment to the idea", "Links back to the thesis points"],
    a: "Give concrete triggers tied to your thesis: if the thing you're betting on stops happening (a metric falls below a level), you'd exit." },
  { q: "What's the catalyst, and when?", k: ["A specific event (earnings, product launch, regulation, spin-off)", "A rough timeline", "Why it will change the market's view"],
    a: "Name the event that will force the market to re-price the stock, roughly when it happens, and what it will reveal." },
  { q: "Isn't it cheap for a reason?", k: ["Acknowledges why it looks cheap", "Explains why that reason is temporary or overstated", "Uses a comparison with peers or history"],
    a: "Admit the bear case (why it trades at a discount), then show why the problem is fixable, temporary or already priced in, with a number." },
  { q: "Who are the main competitors, and why does this company win?", k: ["Names 2–3 competitors", "A specific advantage (cost, brand, network, switching costs)", "Evidence the advantage is durable"],
    a: "Name the main competitors and the company's edge (e.g. lower costs or high switching costs), with evidence like margins or customer retention." },
  { q: "How would your thesis hold up in a recession?", k: ["How demand for the product changes in a downturn", "Balance-sheet strength (debt, cash)", "Whether the thesis still works, just later"],
    a: "Discuss how cyclical demand is, whether the balance sheet can survive, and whether the thesis is delayed or broken." },
];
// Markets questions: structure from the S&T guides. The guides' numbers date from 2020-21, so the checklists
// ask you to look up current figures instead of giving them.
export const MARKETS = [
  { q: "How do you keep up with the markets?", k: ["Specific sources you actually read", "How often, and what you look for", "One recent story and what you took from it", "Nothing you can't back up in follow-ups"],
    a: "Name 2–3 real sources (a financial newspaper, a newsletter, research reports) and how you use them, then mention one recent story you can discuss. Don't overclaim: the interviewer will follow up on anything you mention." },
  { q: "Tell me about a recent market story you found interesting.", k: ["A specific, recent story", "What happened, in 1–2 sentences", "Why it matters (for markets, a sector or the economy)", "Your own view or what you'd watch next"],
    a: "Pick one story from the last couple of weeks, ideally macro or your sector. Summarise it briefly, explain why it matters, and give your view." },
  { q: "What's one asset class you're following closely?", k: ["Names one asset class (rates, equities, FX, commodities…)", "What it's doing recently, with a current number you looked up", "What's driving it", "Your view on where it goes and why"],
    a: "Choose one (e.g. government bond yields), state the current level you looked up, what's driving it (inflation, central bank policy, growth) and your view." },
  { q: "Are markets efficient?", k: ["Explains the idea: prices reflect available information", "Very liquid, transparent markets are closer to efficient", "Gives limits: less liquid markets, behaviour, information gaps", "Takes a clear position"],
    a: "Markets are efficient to a degree: very liquid, transparent markets price in information quickly, but less liquid or opaque markets, and investor behaviour, leave room for mispricings." },
  { q: "What's the Bank of Canada's mandate, and what's it doing right now?", k: ["Mandate: keep inflation low and stable (2% target, the midpoint of a 1–3% range)", "The current policy rate (look it up before the interview)", "The latest decision and why", "Your view on the next move"],
    a: "The Bank of Canada targets 2% inflation, the midpoint of a 1–3% range, mainly by setting its policy interest rate. Know the current rate, its last decision and the reasons, and have a view on what's next." },
  { q: "What routine news moves interest rates?", k: ["Central bank decisions and speeches", "Inflation (CPI) releases", "Jobs reports (e.g. U.S. payrolls, Canada's Labour Force Survey)", "Global shocks and month- / quarter-end flows"],
    a: "Central bank meetings and speeches, inflation and jobs data, plus global shocks and month- or quarter-end rebalancing." },
  { q: "If interest rates rise, what happens to bonds and stocks?", k: ["Bond prices fall when yields rise", "Higher discount rates lower stock valuations", "Long-duration / growth stocks are hit harder", "Some sectors can benefit (e.g. banks' lending margins)"],
    a: "Existing bonds fall in price because new bonds pay more. Stocks face higher discount rates, hurting growth stocks most, though some sectors like banks can benefit." },
  { q: "What's driving the stock market right now?", k: ["2–3 current drivers (rates, earnings, sectors, macro data)", "Evidence or a recent number you looked up", "How the drivers connect", "Your view"],
    a: "Name 2–3 current drivers with evidence, for example earnings in a leading sector, interest-rate expectations or economic data, and say what you think comes next." },
];
export const PRODUCT_QS = [
  "Design a product to help first-year students make friends.",
  "Pick an app you use every day. How would you improve it?",
  "How would you improve your university's course registration experience?",
  "Design an app that helps students find an open study space on campus.",
  "How would you measure success for a campus food-delivery app?",
  "Weekly active users of a ride app dropped 10%. How would you investigate?",
  "Should a music streaming app add a social feature? How would you decide?",
  "Design a product to help seniors video-call their families.",
].map(q => ({ q }));
export const PRODUCT_CHECK = ["Clarified the goal and constraints", "Picked a specific user segment and said why", "Named the key pain points", "Brainstormed several solutions, then prioritised (impact vs. effort)", "Defined a simple first version (MVP)", "Gave success metrics and a trade-off or risk"];
export const PRODUCT_SAMPLE = "A clean structure: 1) Clarify the goal (growth? engagement? revenue?). 2) Users: list segments, pick one and justify it. 3) Pain points for that user. 4) Brainstorm 3+ solutions; prioritise by impact vs. effort. 5) Describe the MVP in a few features. 6) Metrics: one north-star metric plus 1–2 supporting ones; name a trade-off or risk. For 'metric dropped' questions: check the data first, then internal vs. external causes, then segment by user, platform, region and time.";

// ---------- building a mock ----------
const TECH = [CORE, ACCT, ADV, EV, DCF, MERGER, LBO];
const pickN = (list, n, rng) => { const a = list.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(rng() * a.length), 1)[0]); return out; };
const outline = rows => rows.map(([h, t]) => `${h}: ${t}`).join(" ");

export function buildMock(clubId, rng) {
  const club = CLUBS.find(c => c.id === clubId);
  if (!club) throw new Error("No such club");
  const stages = [];
  for (const part of club.mix) {
    const n = part.count || 1;
    if (part.type === "tmay") stages.push({ label: "Tell me about yourself", area: "Tell me about yourself", prompt: TMAY.q, task: "Present → past → future → ending line. Under 2 minutes.", secs: TIMERS.tmay, check: TMAY.k, sample: outline(TMAY.outline), notes: "tmay" });
    if (part.type === "behavioral") {
      const pool = BEHAV.levels.slice(0, 2).flatMap((lv, l) => lv.items.map((it, i) => ({ it, id: `behav-${l + 1}-${i + 1}` }))).filter(x => x.it.t === "say");
      for (const { it, id } of pickN(pool, n, rng)) stages.push({ label: "Behavioral", area: "Behavioral", prompt: it.q, task: "Use STAR: most time on your actions, end with a specific result.", secs: TIMERS.behavioral, check: it.k, sample: it.a, story: id });
    }
    if (part.type === "why") stages.push({ label: `Why ${club.name}?`, area: "Why this club", prompt: WHY.questions[0].q(club), task: "Specific reasons, linked to your experience and what you'd contribute.", secs: TIMERS.why, check: WHY.questions[0].k, sample: "Use your saved coffee-chat notes: one specific thing about the club, one link to your past, one thing you'd contribute.", club: club.id });
    if (part.type === "technical") {
      const pool = TECH.flatMap(sec => sec.levels.slice(0, 2).flatMap(lv => lv.items.filter(it => it.t === "say").map(it => ({ it, sec }))));
      for (const { it, sec } of pickN(pool, n, rng)) stages.push({ label: `Technical: ${sec.title}`, area: "Technicals", prompt: it.q, task: "Answer out loud as you would in the interview.", secs: it.s === 90 ? TIMERS.techWalk : TIMERS.tech, check: it.k, sample: it.a });
    }
    if (part.type === "pitch") {
      stages.push({ label: "Stock pitch", area: "Stock pitch", prompt: PITCH.q, task: "Recommendation first, then thesis, valuation, catalysts and risks.", secs: TIMERS.pitch, check: PITCH.k, sample: PITCH.sample, notes: "pitch" });
      pickN(PUSHBACKS, 3, rng).forEach((p, k) => stages.push({ label: `Pushback ${k + 1} of 3`, area: "Pitch pushback", prompt: p.q, task: "Stay calm, answer directly, back it with a fact.", secs: TIMERS.pushback, check: p.k, sample: p.a }));
    }
    if (part.type === "markets") for (const m of pickN(MARKETS, n, rng)) stages.push({ label: "Markets", area: "Markets", prompt: m.q, task: "Be specific, and only mention what you can discuss in follow-ups.", secs: TIMERS.markets, check: m.k, sample: m.a });
    if (part.type === "sizing") for (const it of pickN(SIZING.levels.slice(0, 2).flatMap(l => l.items), n, rng)) stages.push(...sizingStages(it, TIMERS));
    if (part.type === "case") for (const cs of pickN(CASES.levels.slice(0, 2).flatMap(l => l.items), n, rng)) stages.push(...caseStages(cs, TIMERS).map(s => ({ ...s, label: `${cs.title}: ${s.label}` })));
    if (part.type === "product") for (const p of pickN(PRODUCT_QS, n, rng)) stages.push({ label: "Product sense", area: "Product sense", prompt: p.q, task: "Talk through it out loud; use the scratchpad for your structure.", secs: TIMERS.product, check: PRODUCT_CHECK, sample: PRODUCT_SAMPLE, scratch: true });
  }
  return { club: club.id, title: `${club.name} mock interview`, stages };
}
