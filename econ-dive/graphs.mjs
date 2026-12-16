// Inline SVG graphs drawn after an answer. Model space is 0–10 on both axes.

const G = { L: 60, R: 326, T: 16, B: 214, W: 340, H: 262 };
const COL = { axis: "#7d93b8", grid: "#7d93b833", a: "#4de3ff", b: "#ff5d8f", c: "#ffd166", text: "#e8f1ff", muted: "#9db0cf" };
const SHIFT = 1.6;
const gx = x => G.L + (x / 10) * (G.R - G.L);
const gy = y => G.B - (y / 10) * (G.B - G.T);
const r1 = n => Math.round(n * 10) / 10;
const sub = n => String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);

function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}
function line(x1, y1, x2, y2, color, extra = "") {
  return `<line x1="${r1(gx(x1))}" y1="${r1(gy(y1))}" x2="${r1(gx(x2))}" y2="${r1(gy(y2))}" stroke="${color}" ${extra}/>`;
}
function text(x, y, s, color = COL.text, anchor = "middle", size = 13) {
  return `<text x="${r1(gx(x))}" y="${r1(gy(y))}" fill="${color}" font-size="${size + 3}" text-anchor="${anchor}">${esc(s)}</text>`;
}
function poly(points, fill) {
  return `<polygon points="${points.map(([x, y]) => `${r1(gx(x))},${r1(gy(y))}`).join(" ")}" fill="${fill}"/>`;
}
function arrow(x1, y1, x2, y2, color) {
  const X1 = gx(x1), Y1 = gy(y1), X2 = gx(x2), Y2 = gy(y2), ang = Math.atan2(Y2 - Y1, X2 - X1), h = 6;
  const p1 = [X2 - h * Math.cos(ang - 0.5), Y2 - h * Math.sin(ang - 0.5)], p2 = [X2 - h * Math.cos(ang + 0.5), Y2 - h * Math.sin(ang + 0.5)];
  return `<line x1="${r1(X1)}" y1="${r1(Y1)}" x2="${r1(X2)}" y2="${r1(Y2)}" stroke="${color}" stroke-width="1.6"/><polygon points="${r1(X2)},${r1(Y2)} ${r1(p1[0])},${r1(p1[1])} ${r1(p2[0])},${r1(p2[1])}" fill="${color}"/>`;
}
function axes(yLabel, xLabel) {
  return `<line x1="${G.L}" y1="${G.T - 6}" x2="${G.L}" y2="${G.B}" stroke="${COL.axis}" stroke-width="1.5"/>` +
    `<line x1="${G.L}" y1="${G.B}" x2="${G.R + 6}" y2="${G.B}" stroke="${COL.axis}" stroke-width="1.5"/>` +
    `<text x="11" y="${(G.T + G.B) / 2}" fill="${COL.muted}" font-size="15" text-anchor="middle" transform="rotate(-90 11 ${(G.T + G.B) / 2})">${esc(yLabel)}</text>` +
    `<text x="${(G.L + G.R) / 2}" y="${G.H - 4}" fill="${COL.muted}" font-size="15" text-anchor="middle">${esc(xLabel)}</text>`;
}
function svg(body, label) {
  return `<svg class="graph" viewBox="0 0 ${G.W} ${G.H}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}
// A downward line y = a − x and an upward line y = b + x, clipped to the plot.
function down(a, color, extra) { const x0 = Math.max(0.3, a - 9.7), x1 = Math.min(9.7, a - 0.3); return line(x0, a - x0, x1, a - x1, color, extra); }
function up(b, color, extra) { const x0 = Math.max(0.3, 0.3 - b), x1 = Math.min(9.7, 9.7 - b); return line(x0, b + x0, x1, b + x1, color, extra); }
function cross(a, b) { return { x: (a - b) / 2, y: (a + b) / 2 }; }
// Equilibrium points with dotted guides; repeated values share one axis label.
function points(list, yName, xName, xSpecial) {
  let out = "";
  const yLabels = [], xLabels = [];
  list.forEach((p, k) => {
    out += line(p.x, 0, p.x, p.y, COL.muted, 'stroke-dasharray="3 3" stroke-width="1"') + line(0, p.y, p.x, p.y, COL.muted, 'stroke-dasharray="3 3" stroke-width="1"');
    out += `<circle cx="${r1(gx(p.x))}" cy="${r1(gy(p.y))}" r="3.5" fill="${COL.text}"/>` + text(p.x + 0.25, p.y + 0.35, "E" + sub(k + 1), COL.text, "start", 12);
    const yi = yLabels.findIndex(v => Math.abs(v.y - p.y) < 0.15);
    if (yi < 0) yLabels.push({ y: p.y, names: [yName + sub(k + 1)] }); else yLabels[yi].names.push(yName + sub(k + 1));
    const special = xSpecial && Math.abs(p.x - 5) < 0.05;
    const xi = xLabels.findIndex(v => Math.abs(v.x - p.x) < 0.15);
    if (xi < 0) xLabels.push({ x: p.x, names: [special ? xSpecial : xName + sub(k + 1)] });
  });
  yLabels.forEach(v => { out += text(-0.25, v.y - 0.15, v.names.join("="), COL.muted, "end", 11); });
  xLabels.forEach(v => { out += text(v.x, -0.75, v.names[0], COL.muted, "middle", 11); });
  return out;
}
const dir = (from, to, up = "rises", down = "falls") => Math.abs(to - from) < 0.05 ? "unchanged" : to > from ? up : down;
const gapName = x => x < 4.95 ? "recessionary gap" : x > 5.05 ? "inflationary gap" : "Y = YP";

function adas(spec) {
  const start = { lr: 10, rec: 8.4, inf: 11.6 }[spec.from || "lr"];
  const stages = [{ a: start, b: 0 }];
  const step = (prev, change) => {
    const next = { ...prev };
    if (change.ad === "toYP") next.a = 10 + prev.b; else if (change.ad) next.a = prev.a + SHIFT * change.ad;
    if (change.sras === "toYP") next.b = next.a - 10; else if (change.sras) next.b = prev.b - SHIFT * change.sras;
    return next;
  };
  if (spec.ad || spec.sras) stages.push(step(stages[0], spec));
  if (spec.then) stages.push(step(stages[stages.length - 1], spec.then));
  const ads = [...new Set(stages.map(s => s.a))], srs = [...new Set(stages.map(s => s.b))];
  let body = axes("Aggregate price level", "Real GDP");
  body += line(5, 0, 5, 9.8, COL.c, 'stroke-width="2"') + text(5, 9.95, "LRAS", COL.c, "middle", 12);
  ads.forEach((a, k) => {
    const last = k === ads.length - 1;
    body += down(a, COL.a, `stroke-width="2.2" opacity="${last ? 1 : 0.45}"`);
    const xe = Math.min(9.7, a - 0.3);
    body += text(Math.min(xe, 9.2), a - Math.min(xe, 9.2) + 0.45, "AD" + sub(k + 1), COL.a, "start", 12);
    if (k > 0) body += arrow(ads[k - 1] - 2.2, 2.2, a - 2.2, 2.2, COL.a);
  });
  srs.forEach((b, k) => {
    const last = k === srs.length - 1;
    body += up(b, COL.b, `stroke-width="2.2" opacity="${last ? 1 : 0.45}"`);
    const xe = Math.min(9.7, 9.7 - b) - 0.3;
    body += text(xe, b + xe - 0.6, "SRAS" + sub(k + 1), COL.b, "start", 12);
    if (k > 0) body += arrow(8.2 - srs[k - 1], 8.2, 8.2 - b, 8.2, COL.b);
  });
  const eq = stages.map(s => cross(s.a, s.b));
  body += points(eq, "P", "Y", "YP");
  const parts = [];
  if (ads.length > 1) parts.push(`AD shifts ${ads[1] > ads[0] ? "right" : "left"}`);
  if (stages.length > 1 && stages[1].b !== stages[0].b) parts.push(`SRAS shifts ${stages[1].b < stages[0].b ? "right" : "left"}`);
  let caption = stages.length === 1 ? `Start: ${gapName(eq[0].x)}.` :
    `${spec.from && spec.from !== "lr" ? `Start: ${gapName(eq[0].x)}. ` : ""}${parts.join(" and ")}: P ${dir(eq[0].y, eq[1].y)}, Y ${dir(eq[0].x, eq[1].x)} (${gapName(eq[1].x)}).`;
  if (stages.length > 2) caption += ` Then SRAS shifts ${stages[2].b < stages[1].b ? "right" : "left"} as nominal wages ${stages[2].b < stages[1].b ? "fall" : "rise"}: Y back to YP, P ${dir(eq[1].y, eq[2].y)}.`;
  return { svg: svg(body, caption), caption };
}

const TRADE = {
  tariff: { pw: 3.5, pp: 4.5, pl: "PW + t", areas: true, rect: "C" },
  quota: { pw: 3.5, pp: 4.5, pl: "PW + quota", areas: true, rect: "C" },
  importSubsidy: { pw: 3.5, pp: 2.5, pl: "PW − s", rect: "Spending" },
  exportTariff: { pw: 8.5, pp: 7.5, pl: "PW − t", rect: "Revenue" },
  exportSubsidy: { pw: 8.5, pp: 9.5, pl: "PW + s", rect: "Spending" },
};
const TRADE_CAPTION = {
  tariff: "Price rises from PW to PW + t: Qs rises, Qd falls, imports shrink. Revenue = C; deadweight loss = B + D.",
  quota: "Same price and areas as the equivalent tariff; area C becomes quota rents for licence holders.",
  importSubsidy: "Price falls to PW − s: Qd rises, Qs falls, imports grow. The government pays the rectangle; the two red triangles are deadweight loss.",
  exportTariff: "Price falls to PW − t: Qd rises, Qs falls, exports shrink. Revenue is the rectangle; the two red triangles are deadweight loss.",
  exportSubsidy: "Price rises to PW + s: Qs rises, Qd falls, exports grow. The government pays the rectangle; the two red triangles are deadweight loss.",
};

function trade(spec) {
  const m = TRADE[spec.mode] || TRADE.tariff;
  const xs = p => p - 1, xd = p => 11 - p; // supply P = 1 + x, demand P = 11 − x
  const { pw, pp } = m;
  let body = axes("Price", "Quantity");
  if (m.areas) body += poly([[0, pw], [0, pp], [xs(pp), pp], [xs(pw), pw]], "#4de3ff2e") + text(1.1, (pw + pp) / 2 - 0.2, "A", COL.text, "middle", 12);
  const lo = Math.min(xs(pp), xd(pp)), hi = Math.max(xs(pp), xd(pp));
  body += poly([[lo, pw], [hi, pw], [hi, pp], [lo, pp]], "#ffd16640");
  body += poly([[xs(pw), pw], [xs(pp), pp], [xs(pp), pw]], "#ff5d8f66") + poly([[xd(pw), pw], [xd(pp), pp], [xd(pp), pw]], "#ff5d8f66");
  const ty = (pw + pp) / 2 - 0.2;
  body += text((lo + hi) / 2, ty, m.rect, COL.text, "middle", 12);
  const t1 = (xs(pw) + 2 * xs(pp)) / 3, t2 = (xd(pw) + 2 * xd(pp)) / 3;
  body += text(t1, ty, m.areas ? "B" : "", COL.text, "middle", 11) + text(t2, ty, m.areas ? "D" : "", COL.text, "middle", 11);
  body += up(1, COL.b, 'stroke-width="2.2"') + text(8.9, 10.1, "S", COL.b, "middle", 13);
  body += down(11, COL.a, 'stroke-width="2.2"') + text(9.9, 1.6, "D", COL.a, "middle", 13);
  body += line(0, 6, 5, 6, COL.muted, 'stroke-dasharray="2 4" stroke-width="1"') + text(-0.25, 5.85, "PA", COL.muted, "end", 11);
  body += line(0, pw, 10, pw, COL.c, 'stroke-width="1.6"') + text(-0.25, pw - 0.15, "PW", COL.c, "end", 11);
  body += line(0, pp, 10, pp, COL.text, 'stroke-width="1.2" stroke-dasharray="5 3"') + text(10, pp + 0.25, m.pl, COL.text, "end", 11);
  // Each pair (Qs, Qs′) and (Qd, Qd′) sits close together: push the labels apart.
  [[xs(pw), xs(pp), "Qs"], [xd(pw), xd(pp), "Qd"]].forEach(([a, b, name]) => {
    body += line(a, 0, a, Math.max(pw, pp), COL.muted, 'stroke-dasharray="3 3" stroke-width="1"') + line(b, 0, b, Math.max(pw, pp), COL.muted, 'stroke-dasharray="3 3" stroke-width="1"');
    const [l, r] = a < b ? [[a, name], [b, name + "′"]] : [[b, name + "′"], [a, name]];
    body += text(l[0] - 0.08, -0.75, l[1], COL.muted, "end", 11) + text(r[0] + 0.08, -0.75, r[1], COL.muted, "start", 11);
  });
  const caption = TRADE_CAPTION[spec.mode] || TRADE_CAPTION.tariff;
  return { svg: svg(body, caption), caption };
}

function money(spec) {
  const stages = [{ c: 10, m: 5 }];
  const step = (prev, ch) => ({ c: prev.c + SHIFT * (ch.md || 0), m: prev.m + SHIFT * (ch.ms || 0) });
  if (spec.md || spec.ms) stages.push(step(stages[0], spec));
  if (spec.then) stages.push(step(stages[stages.length - 1], spec.then));
  const mds = [...new Set(stages.map(s => s.c))], mss = [...new Set(stages.map(s => s.m))];
  let body = axes("Interest rate, r", "Quantity of money, M");
  mds.forEach((c, k) => {
    body += down(c, COL.a, `stroke-width="2.2" opacity="${k === mds.length - 1 ? 1 : 0.45}"`);
    body += text(Math.min(9.3, c - 0.8), c - Math.min(9.3, c - 0.8) + 0.45, "MD" + sub(k + 1), COL.a, "start", 12);
    if (k > 0) body += arrow(mds[k - 1] - 2.2, 2.2, c - 2.2, 2.2, COL.a);
  });
  mss.forEach((m, k) => {
    body += line(m, 0.2, m, 9.6, COL.c, `stroke-width="2.2" opacity="${k === mss.length - 1 ? 1 : 0.45}"`) + text(m, 9.8, "MS" + sub(k + 1), COL.c, "middle", 12);
    if (k > 0) body += arrow(mss[k - 1], 8.6, m, 8.6, COL.c);
  });
  const eq = stages.map(s => ({ x: s.m, y: s.c - s.m }));
  body += points(eq, "r", "M");
  const shifts = [];
  if (stages.length > 1) {
    if (stages[1].c !== stages[0].c) shifts.push(`MD shifts ${stages[1].c > stages[0].c ? "right" : "left"}`);
    if (stages[1].m !== stages[0].m) shifts.push(`MS shifts ${stages[1].m > stages[0].m ? "right" : "left"}`);
  }
  let caption = `${shifts.join(" and ")}: r ${dir(eq[0].y, eq[1].y)}, quantity of money ${dir(eq[0].x, eq[1].x)}.`;
  if (stages.length > 2) caption += ` Long run: prices adjust, MD shifts ${stages[2].c > stages[1].c ? "right" : "left"}, and r ${Math.abs(eq[2].y - eq[0].y) < 0.05 ? "returns to r₁" : dir(eq[1].y, eq[2].y)}.`;
  return { svg: svg(body, caption), caption };
}

function fx(spec) {
  const cur = spec.cur || "US$", other = spec.other || "euros";
  const a1 = 10, b1 = 0, a2 = a1 + SHIFT * (spec.d || 0), b2 = b1 - SHIFT * (spec.s || 0);
  let body = axes(`Exchange rate (${other} per ${cur})`, `Quantity of ${cur}`);
  body += down(a1, COL.a, `stroke-width="2.2" opacity="${a2 !== a1 ? 0.45 : 1}"`) + text(8.9, a1 - 8.9 + 0.45, "D" + sub(1), COL.a, "start", 12);
  if (a2 !== a1) body += down(a2, COL.a, 'stroke-width="2.2"') + text(Math.min(9.2, a2 - 0.6), a2 - Math.min(9.2, a2 - 0.6) + 0.45, "D" + sub(2), COL.a, "start", 12) + arrow(a1 - 2.2, 2.2, a2 - 2.2, 2.2, COL.a);
  body += up(b1, COL.b, `stroke-width="2.2" opacity="${b2 !== b1 ? 0.45 : 1}"`) + text(9.1, 9.1 + b1 - 0.6, "S" + sub(1), COL.b, "start", 12);
  if (b2 !== b1) body += up(b2, COL.b, 'stroke-width="2.2"') + text(Math.min(9.4, 9.4 - b2), b2 + Math.min(9.4, 9.4 - b2) - 0.6, "S" + sub(2), COL.b, "start", 12) + arrow(8.2 - b1, 8.2, 8.2 - b2, 8.2, COL.b);
  if (!spec.d && !spec.s) { body += points([cross(a1, b1)], "XR", "Q"); const caption = spec.cap || `The market for ${cur}: XR₁ is the starting exchange rate.`; return { svg: svg(body, caption), caption }; }
  const eq = [cross(a1, b1), cross(a2, b2)];
  body += points(eq, "XR", "Q");
  const which = spec.d ? `Demand for ${cur} shifts ${spec.d > 0 ? "right" : "left"}` : `Supply of ${cur} shifts ${spec.s > 0 ? "right" : "left"}`;
  const caption = `${which}: the exchange rate ${dir(eq[0].y, eq[1].y)}, so the ${cur} ${eq[1].y > eq[0].y ? "appreciates" : "depreciates"}.`;
  return { svg: svg(body, caption), caption };
}

// Practice-sheet style figure in data units: straight lines, lettered areas, numbered ticks.
// Areas listed in spec.hi are filled (used on the answer graph to show the correct areas).
function plot(spec) {
  const [xmax, ymax] = [spec.xr, spec.yr];
  const X = x => x / xmax * 10, Y = y => y / ymax * 10;
  const colour = c => COL[c] || c || COL.text;
  const hi = new Set(spec.hi || []);
  let body = axes(spec.yl || "Price", spec.xl || "Quantity");
  for (const a of spec.areas || []) {
    const pts = a.p.map(([x, y]) => [X(x), Y(y)]);
    if (hi.has(a.l)) body += poly(pts, "#ffd16655");
    const cx = a.at ? X(a.at[0]) : pts.reduce((t, p) => t + p[0], 0) / pts.length;
    const cy = a.at ? Y(a.at[1]) : pts.reduce((t, p) => t + p[1], 0) / pts.length;
    body += text(cx, cy - 0.2, a.l, hi.has(a.l) ? COL.c : COL.text, "middle", hi.has(a.l) ? 13 : 11);
  }
  for (const b of spec.rects || []) body += poly([[X(b[0]), Y(b[2])], [X(b[1]), Y(b[2])], [X(b[1]), Y(b[3])], [X(b[0]), Y(b[3])]], colour(b[4]));
  // Smooth curves through data points (Catmull-Rom), for U-shaped cost curves.
  for (const c of spec.curves || []) {
    const P = c.pts.map(([x, y]) => [gx(X(x)), gy(Y(y))]);
    let d = `M${r1(P[0][0])},${r1(P[0][1])}`;
    for (let k = 0; k < P.length - 1; k++) {
      const p0 = P[k - 1] || P[k], p1 = P[k], p2 = P[k + 1], p3 = P[k + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${r1(c1[0])},${r1(c1[1])} ${r1(c2[0])},${r1(c2[1])} ${r1(p2[0])},${r1(p2[1])}`;
    }
    body += `<path d="${d}" fill="none" stroke="${colour(c.c)}" stroke-width="2.2"/>`;
    if (c.label) { const [lx, ly] = c.at || c.pts.at(-1); body += text(X(lx), Y(ly) + 0.25, c.label, colour(c.c), c.anchor || "start", 12); }
  }
  for (const [x, y] of spec.vg || []) body += line(X(x), 0, X(x), Y(y), COL.muted, 'stroke-dasharray="3 3" stroke-width="1"');
  for (const [y, x] of spec.hg || []) body += line(0, Y(y), X(x), Y(y), COL.muted, 'stroke-dasharray="3 3" stroke-width="1"');
  for (const l of spec.lines || []) {
    body += line(X(l.a[0]), Y(l.a[1]), X(l.b[0]), Y(l.b[1]), colour(l.c), `stroke-width="${l.w || 2.2}"${l.dash ? ' stroke-dasharray="5 3"' : ""}`);
    if (l.label) { const [lx, ly] = l.at || l.b; body += text(X(lx), Y(ly) + 0.25, l.label, colour(l.c), l.anchor || "start", 12); }
  }
  for (const [x, y, label] of spec.dots || []) body += `<circle cx="${r1(gx(X(x)))}" cy="${r1(gy(Y(y)))}" r="3.5" fill="${COL.text}"/>` + (label ? text(X(x) + 0.25, Y(y) + 0.35, label, COL.text, "start", 12) : "");
  for (const [y, label] of spec.ty || []) body += text(-0.25, Y(y) - 0.15, label, COL.muted, "end", 11);
  const tx = [...(spec.tx || [])].sort((a, b) => a[0] - b[0]);
  tx.forEach(([x, label], k) => {
    const close = k > 0 && X(x) - X(tx[k - 1][0]) < 1.2 && spec.stagger !== false;
    body += text(X(x), close ? -1.2 : -0.7, label, COL.muted, "middle", 11);
  });
  const caption = spec.cap || "";
  return { svg: svg(body, caption || "Graph"), caption };
}

export function renderGraph(spec) {
  if (!spec) return null;
  if (spec.t === "plot") return plot(spec);
  if (spec.t === "adas") return adas(spec);
  if (spec.t === "trade") return trade(spec);
  if (spec.t === "money") return money(spec);
  if (spec.t === "fx") return fx(spec);
  return null;
}
