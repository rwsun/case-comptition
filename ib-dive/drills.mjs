// Section 14: Case math drills. Questions are generated fresh each round (30-second timer each), so they
// never repeat exactly. Every template returns the exact answer and near-miss distractors built from the
// common mistake it targets. Level 1 also asks two "know your numbers" facts.
import { FACTS } from "./sizing.mjs";

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const round = (v, dp = 1) => Math.round(v * 10 ** dp) / 10 ** dp;
const num = (v, dp = 1) => round(v, dp).toLocaleString("en-US", { maximumFractionDigits: dp });
const money = (v, dp = 2) => (v < 0 ? "−$" : "$") + num(Math.abs(v), dp);
const pct = (v, dp = 1) => num(v, dp) + "%";
const big = v => v >= 1e9 ? "$" + num(v / 1e9, 2) + "B" : v >= 1e6 ? "$" + num(v / 1e6, 2) + "M" : money(v, 0);

// Template → { q, a (number), d: [near, near, far] numbers, f (formatter), e }
const T = {
  pctOf(rng) {
    const p = pick(rng, [5, 10, 15, 20, 25, 30, 40, 60, 75]), n = int(rng, 2, 45) * 20, a = p * n / 100;
    return { q: `What is ${p}% of ${num(n, 0)}?`, a, d: [a * 10, n - a, a + p], f: v => num(v, 1),
      e: `${p}% of ${num(n, 0)} = ${num(n, 0)} × ${p / 100} = ${num(a, 1)}. Shortcut: 10% is ${num(n / 10, 1)}, then scale.` };
  },
  mult(rng) {
    const x = int(rng, 12, 98), y = int(rng, 11, 25), a = x * y;
    return { q: `${x} × ${y} = ?`, a, d: [a + x, a - y, a * 10], f: v => num(v, 0),
      e: `Split it: ${x} × ${y} = ${x} × ${y - (y % 10)} + ${x} × ${y % 10} = ${num(x * (y - (y % 10)), 0)} + ${num(x * (y % 10), 0)} = ${num(a, 0)}.` };
  },
  margin(rng) {
    const m = pick(rng, [5, 8, 10, 12, 15, 20, 25, 30]), r = int(rng, 4, 40) * 50, p = r * m / 100;
    return { q: `Revenue is $${num(r, 0)}K and profit is $${num(p, 1)}K. What's the profit margin?`, a: m,
      d: [p / (r - p) * 100, 100 - m, m * 2], f: v => pct(v),
      e: `Margin = profit ÷ revenue = ${num(p, 1)} ÷ ${num(r, 0)} = ${pct(m)}. Dividing by costs instead of revenue is the classic slip.` };
  },
  change(rng) {
    const o = int(rng, 4, 25) * 20, c = pick(rng, [10, 20, 25, 40, 50]) * (rng() < 0.5 ? -1 : 1), y = o * (1 + c / 100);
    return { q: `Sales went from ${num(o, 0)} to ${num(y, 0)}. What's the percentage change?`, a: c,
      d: [(y - o) / y * 100, -c, y - o], f: v => (v > 0 ? "+" : "") + pct(v),
      e: `Change ÷ OLD value: (${num(y, 0)} − ${num(o, 0)}) ÷ ${num(o, 0)} = ${(c > 0 ? "+" : "") + pct(c)}. Dividing by the new value is the usual mistake.` };
  },
  breakeven(rng) {
    const c = pick(rng, [4, 5, 8, 10, 12, 20, 25]), v = pick(rng, [2, 5, 6, 10, 15]), p = c + v, F = c * int(rng, 2, 40) * 500, a = F / c;
    return { q: `Fixed costs are $${num(F, 0)}. Each unit sells for $${p} and costs $${v} to make. How many units to break even?`, a,
      d: [F / p, F / v, a * 2], f: x => num(x, 0) + " units",
      e: `Contribution per unit = $${p} − $${v} = $${c}. Break-even = $${num(F, 0)} ÷ $${c} = ${num(a, 0)} units. Dividing by the price forgets variable costs.` };
  },
  compound(rng) {
    const b = int(rng, 2, 20) * 50, g = pick(rng, [5, 10, 20, 50]), a = b * (1 + g / 100) ** 2;
    return { q: `A business with ${num(b, 0)} customers grows ${g}% a year. How many customers after 2 years?`, a,
      d: [b * (1 + 2 * g / 100), b * (1 + g / 100), b * (1 + g / 100) ** 3], f: v => num(v, 1),
      e: `Compound it: ${num(b, 0)} × ${1 + g / 100} × ${1 + g / 100} = ${num(a, 1)}. Adding ${2 * g}% once ignores growth on growth.` };
  },
  undo(rng) {
    const d = pick(rng, [10, 20, 25, 40, 50]), a = d / (100 - d) * 100;
    return { q: `Sales fell ${d}%. What percentage increase gets them back to where they started?`, a,
      d: [d, d / 2, 2 * d === a ? d * 3 : 2 * d], f: v => pct(v),
      e: `After a ${d}% drop you're at ${100 - d}. To get back to 100 you need ${d} ÷ ${100 - d} = ${pct(a)}. The base is smaller now, so it's more than ${d}%.` };
  },
  bigPct(rng) {
    const n = int(rng, 12, 96) * 100_000, p = pick(rng, [5, 15, 20, 25, 35, 45]), a = n * p / 100;
    return { q: `A market is worth ${big(n)}. A company has a ${p}% share. What's its revenue?`, a,
      d: [a * 10, a / 10, n - a], f: big,
      e: `${big(n)} × ${p}% = ${big(a)}. Keep track of the zeros: 10% of ${big(n)} is ${big(n / 10)}.` };
  },
  divide(rng) {
    const k = pick(rng, [40, 60, 80, 120, 150, 250, 400, 1200]), a = int(rng, 2, 60) * 50, n = a * k;
    return { q: `${big(n)} of revenue from ${num(k, 0)} stores. Revenue per store?`, a,
      d: [a * 10, a / 10, a * 2], f: v => money(v, 0),
      e: `${big(n)} ÷ ${num(k, 0)} = ${money(a, 0)} per store. Check: ${money(a, 0)} × ${num(k, 0)} = ${big(n)}.` };
  },
  newMargin(rng) {
    const price = pick(rng, [20, 40, 50, 80, 100]), cost = price * pick(rng, [0.5, 0.6, 0.7, 0.75]), up = pick(rng, [10, 20, 25]);
    const p2 = price * (1 + up / 100), m1 = (price - cost) / price * 100, a = (p2 - cost) / p2 * 100;
    return { q: `A product sells for $${num(price, 0)} and costs $${num(cost, 2)}. The price rises ${up}% and costs stay the same. What's the new margin?`, a,
      d: [m1 + up, (p2 - cost) / price * 100, m1], f: v => pct(v),
      e: `New price $${num(p2, 2)}; margin = ($${num(p2, 2)} − $${num(cost, 2)}) ÷ $${num(p2, 2)} = ${pct(a)} (was ${pct(m1)}). Margin points don't rise one-for-one with price.` };
  },
  beRevenue(rng) {
    const cm = pick(rng, [20, 25, 40, 50, 60, 80]), F = int(rng, 2, 30) * 60_000, a = F / (cm / 100);
    return { q: `Fixed costs are ${big(F)} and the contribution margin is ${cm}%. What revenue breaks even?`, a,
      d: [F * cm / 100, F / (1 - cm / 100), F], f: big,
      e: `Break-even revenue = fixed costs ÷ contribution margin = ${big(F)} ÷ ${cm}% = ${big(a)}.` };
  },
  priceCut(rng) {
    const cm = pick(rng, [30, 40, 50, 60]), x = pick(rng, [5, 10, 15, 20].filter(v => v < cm)), a = x / (cm - x) * 100;
    return { q: `A product has a ${cm}% contribution margin. If you cut the price ${x}%, how much must volume rise to keep the same total contribution?`, a,
      d: [x / cm * 100, x, 2 * x === round(x / cm * 100) ? 3 * x : 2 * x], f: v => "+" + pct(v),
      e: `Per $100 of old price, contribution falls from $${cm} to $${cm - x}. Volume must rise by ${cm} ÷ ${cm - x} − 1 = ${pct(a)}.` };
  },
  rule72(rng) {
    const g = pick(rng, [3, 4, 6, 8, 9, 12, 18]), a = 72 / g;
    return { q: `Revenue grows ${g}% a year. Roughly how many years until it doubles?`, a,
      d: [100 / g, 72 / g / 2, 144 / g], f: v => "≈ " + num(v, 1) + " years",
      e: `Rule of 72: 72 ÷ ${g} ≈ ${num(a, 1)} years. (100 ÷ ${g} is simple, not compound, growth.)` };
  },
  weighted(rng) {
    const s = pick(rng, [20, 25, 40, 60, 75, 80]), mA = pick(rng, [10, 20, 30]), mB = pick(rng, [40, 50, 60]), a = (s * mA + (100 - s) * mB) / 100;
    return { q: `Product A is ${s}% of revenue at a ${mA}% margin; product B is the rest at a ${mB}% margin. What's the overall margin?`, a,
      d: [(mA + mB) / 2 === a ? (mA + mB) / 2 + 5 : (mA + mB) / 2, ((100 - s) * mA + s * mB) / 100 === a ? a + 10 : ((100 - s) * mA + s * mB) / 100, mA + mB], f: v => pct(v),
      e: `Weight each margin by its share of revenue: ${s}% × ${mA}% + ${100 - s}% × ${mB}% = ${pct(a)}. A simple average ignores the mix.` };
  },
  points(rng) {
    const m1 = pick(rng, [8, 10, 12, 15, 20, 25]), dlt = pick(rng, [2, 3, 5]), m2 = m1 + dlt, a = dlt / m1 * 100;
    return { q: `Operating margin rose from ${m1}% to ${m2}%. By what PERCENT did the margin increase?`, a,
      d: [dlt, dlt / m2 * 100, m2], f: v => pct(v),
      e: `It rose ${dlt} percentage POINTS, which is ${dlt} ÷ ${m1} = ${pct(a)} in percent terms. Mixing up points and percent is a common slip.` };
  },
  cagr(rng) {
    const [mult, n] = pick(rng, [[2, 5], [2, 3], [3, 5], [1.5, 3], [2, 10], [3, 10], [1.5, 5]]), a = (mult ** (1 / n) - 1) * 100;
    return { q: `Revenue grew from $100M to $${num(100 * mult, 0)}M over ${n} years. What's the approximate annual (compound) growth rate?`, a,
      d: [(mult - 1) / n * 100, (mult - 1) * 100, a * 2], f: v => pct(v),
      e: `CAGR = ${mult}^(1/${n}) − 1 ≈ ${pct(a)}. Dividing total growth by ${n} (${pct((mult - 1) / n * 100)}) ignores compounding.` };
  },
  share(rng) {
    const M = int(rng, 4, 20) * 100, s = pick(rng, [5, 10, 20, 25]), g = pick(rng, [5, 10, 20]), h = pick(rng, [0, 10, 20, 30].filter(v => v !== g));
    const R = M * s / 100, a = R * (1 + h / 100) / (M * (1 + g / 100)) * 100;
    return { q: `A $${num(M, 0)}M market grows ${g}% next year. A company with $${num(R, 0)}M of revenue grows ${h}%. What's its market share next year?`, a,
      d: [s + h - g, s * (1 + h / 100), s], f: v => pct(v),
      e: `Next year: $${num(R * (1 + h / 100), 1)}M ÷ $${num(M * (1 + g / 100), 1)}M = ${pct(a)} (was ${pct(s)}).` };
  },
  payback(rng) {
    const I = int(rng, 2, 20) * 50_000, S = pick(rng, [20_000, 25_000, 40_000, 50_000, 80_000, 100_000]), a = I / S;
    return { q: `An investment of ${big(I)} saves ${big(S)} a year. What's the payback period?`, a,
      d: [S / I * 100, a * 2, a / 2], f: v => num(v, 1) + " years",
      e: `Payback = ${big(I)} ÷ ${big(S)} = ${num(a, 1)} years.` };
  },
};

const FACT_Q = [
  { key: "canada", q: "Roughly how many people live in Canada?", o: ["About 41.5 million", "About 35 million", "About 50 million", "About 28 million"] },
  { key: "kingston", q: "Roughly how many people live in the city of Kingston (2021 Census)?", o: ["About 132,500", "About 60,000", "About 250,000", "About 500,000"] },
  { key: "queens", q: "Roughly how many full-time students does Queen's University have (2025-26)?", o: ["About 28,500", "About 12,000", "About 45,000", "About 60,000"] },
  { key: "queensUg", q: "Roughly how many full-time undergraduates does Queen's have (2025-26)?", o: ["About 21,200", "About 9,000", "About 35,000", "About 50,000"] },
];
const factItem = k => {
  const fq = FACT_Q[k], f = FACTS.find(x => x.key === fq.key);
  return { q: fq.q, o: fq.o, n: [1, 2], x: f.value, e: `${f.show}: ${f.note}. Source: ${f.src}.` };
};

const LEVEL_TEMPLATES = [
  ["pctOf", "mult", "margin", "change", "breakeven", "pctOf", "margin", "change"],
  ["compound", "undo", "bigPct", "divide", "newMargin", "beRevenue", "compound", "undo", "newMargin", "beRevenue"],
  ["priceCut", "rule72", "weighted", "points", "cagr", "share", "payback", "priceCut", "weighted", "cagr"],
];

// Build a multiple-choice item from a template instance; distractors that collide with the answer get nudged.
function mcFrom(g) {
  const labels = [g.f(g.a)];
  for (const d of g.d) {
    let v = d, label = g.f(v), k = 0;
    while (labels.includes(label) && k < 6) { v = v * 1.25 + 1; label = g.f(v); k++; }
    labels.push(label);
  }
  return { t: "mc", q: g.q, o: labels, n: [1, 2], x: g.a, e: g.e, timer: 30 };
}
function makeItem(name, rng) {
  const main = mcFrom(T[name](rng));
  let tw = mcFrom(T[name](rng)), k = 0;
  while (tw.q === main.q && k++ < 5) tw = mcFrom(T[name](rng));
  return { ...main, tw: { q: tw.q, o: tw.o, n: tw.n, x: tw.x, e: tw.e, timer: 30 } };
}

export function generateDrills(lvl, rng) {
  const items = [];
  if (lvl === 0) {
    const order = [0, 1, 2, 3].sort(() => rng() - 0.5);
    const a = factItem(order[0]), b = factItem(order[1]), c = factItem(order[2]);
    items.push({ t: "mc", ...a, timer: 30, tw: { ...c, timer: 30 } }, { t: "mc", ...b, timer: 30, tw: { ...factItem(order[3]), timer: 30 } });
  }
  for (const name of LEVEL_TEMPLATES[lvl]) items.push(makeItem(name, rng));
  return items;
}

export const DRILLS = {
  id: "drill", n: 14, group: "cons", title: "Case math drills", short: "MATH", kind: "drill",
  src: "Generated practice: percentages, growth, break-even, margins, mental math; Canada / Kingston / Queen's facts",
  blurb: "Fresh questions every round, 30 seconds each. Percentages, growth rates, break-even, margins, mental math.",
  treasure: { name: "Ring", sprite: "ring" },
  levelNames: ["Basics", "Multi-step", "Interview speed"],
  levels: [0, 1, 2].map(() => ({ items: new Array(10).fill(null) })),
  generate: generateDrills,
  templates: T,
};
