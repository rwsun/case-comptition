// Practice-sheet figures, rebuilt as data so the game can draw them as inline SVG.
// Each builder returns a `plot` spec for graphs.mjs; `hi` fills the areas named in the answer.

const S = "b", D = "a", PW = "c"; // colours: supply pink, demand cyan, world price gold

// Practice 12 Q5–Q6: import ban. S: P = 5Q, D: P = 30 − 5Q, PW = $5, autarky $15.
export function banFigure(hi, cap) {
  return {
    t: "plot", xr: 6.6, yr: 30, yl: "Price ($)", xl: "Quantity", hi, cap,
    lines: [
      { a: [0, 0], b: [5.6, 28], c: S, label: "S" },
      { a: [0.2, 29], b: [5.8, 1], c: D, label: "D", at: [5.8, 1] },
      { a: [0, 5], b: [6.4, 5], c: PW, w: 1.6, label: "PW", at: [6.0, 5.6] },
    ],
    vg: [[1, 25], [3, 15], [5, 25]], hg: [[25, 5], [15, 3]],
    ty: [[5, "5"], [15, "15"], [25, "25"]],
    areas: [
      { l: "a", p: [[1, 25], [3, 15], [1, 15]] },
      { l: "b", p: [[1, 5], [1, 15], [3, 15]] },
      { l: "c", p: [[1, 5], [3, 15], [3, 5]] },
      { l: "d", p: [[3, 15], [3, 5], [5, 5]] },
      { l: "e", p: [[3, 15], [5, 25], [5, 5]], at: [4.4, 15] },
    ],
  };
}

// Practice 12 Q7–Q8: tariff grid. S: P = 5Q, D: P = 35 − 2.5Q, PW = $5; price lines at $10 and $15.
export function tariffGridFigure(hi, cap) {
  return {
    t: "plot", xr: 14.5, yr: 36, yl: "Price ($)", xl: "Quantity", hi, cap,
    lines: [
      { a: [0, 0], b: [6.6, 33], c: S, label: "S" },
      { a: [0.2, 34.5], b: [13.6, 1], c: D, label: "D", at: [13.6, 1] },
      { a: [0, 5], b: [14.2, 5], c: PW, w: 1.6, label: "PW", at: [13.2, 6.4] },
    ],
    vg: [[1, 5], [2, 10], [3, 15], [8, 15], [10, 10], [12, 5]], hg: [[10, 10], [15, 8]],
    ty: [[5, "5"], [10, "10"], [15, "15"]],
    areas: [
      { l: "a", p: [[1, 5], [2, 10], [2, 5]] },
      { l: "b", p: [[2, 5], [3, 5], [3, 10], [2, 10]] },
      { l: "c", p: [[2, 10], [3, 15], [3, 10]] },
      { l: "h", p: [[3, 5], [8, 5], [8, 10], [3, 10]] },
      { l: "d", p: [[3, 10], [8, 10], [8, 15], [3, 15]] },
      { l: "e", p: [[8, 15], [8, 10], [10, 10]] },
      { l: "g", p: [[8, 5], [10, 5], [10, 10], [8, 10]] },
      { l: "f", p: [[10, 10], [10, 5], [12, 5]] },
    ],
  };
}

// Practice 12 Q12: the US lumber market. D: P = 1,800 − 20Q, S: P = 200 + 20Q, world price $400.
export function lumberFigure(cap, tariffLine) {
  const lines = [
    { a: [0, 200], b: [90, 2000], c: S, label: "S", at: [84, 1880] },
    { a: [0, 1800], b: [90, 0], c: D, label: "D", at: [86, 180] },
    { a: [0, 400], b: [100, 400], c: PW, w: 1.6, label: "World price", at: [100, 440], anchor: "end" },
  ];
  if (tariffLine) lines.push({ a: [0, 600], b: [100, 600], c: "text", w: 1.2, dash: true, label: "PW + $200", at: [100, 640], anchor: "end" });
  return {
    t: "plot", xr: 100, yr: 2000, yl: "$ per thousand board feet", xl: "Millions of board feet", cap,
    lines, vg: [[10, 400], [70, 400], [40, 1000]], hg: [[1000, 40]],
    ty: [[400, "400"], [1000, "1,000"], [1800, "1,800"]],
    tx: [[10, "10"], [40, "40"], [70, "70"], [90, "90"]], stagger: false,
    dots: [[40, 1000]],
  };
}

// Practice 13 Q3: export subsidy. PW = 6, PW + s = 8; D: P = 11 − Q, S: P = 1 + 0.5Q.
export function exportSubsidyFigure(hi, cap) {
  return {
    t: "plot", xr: 16.5, yr: 12, yl: "Price", xl: "Quantity", hi, cap,
    lines: [
      { a: [0, 11], b: [10.5, 0.5], c: D, label: "Domestic demand", at: [9, 0.4], anchor: "start" },
      { a: [0, 1], b: [16, 9], c: S, label: "Domestic supply", at: [9.6, 9.6], anchor: "start" },
      { a: [0, 6], b: [16, 6], c: "text", w: 1.4 },
      { a: [0, 8], b: [16, 8], c: "text", w: 1.4 },
    ],
    vg: [[3, 8], [5, 6], [10, 6], [14, 8]],
    ty: [[6, "PW"], [8, "PW + s"]],
    tx: [[3, "QD₂"], [5, "QD₁"], [10, "QS₁"], [14, "QS₂"]],
    areas: [
      { l: "A", p: [[0, 11], [0, 8], [3, 8]] },
      { l: "B", p: [[0, 6], [3, 6], [3, 8], [0, 8]] },
      { l: "C", p: [[3, 8], [5, 6], [3, 6]] },
      { l: "D", p: [[3, 8], [5, 8], [5, 6]] },
      { l: "E", p: [[5, 6], [10, 6], [10, 8], [5, 8]] },
      { l: "F", p: [[10, 6], [10, 8], [14, 8]] },
      { l: "G", p: [[10, 6], [14, 8], [14, 6]] },
    ],
  };
}

// Practice 13 Q4: import subsidy. PW = 6, PW − s = 4; S: P = 2 + 0.5Q, D: P = 11 − 0.5Q.
export function importSubsidyFigure(hi, cap) {
  return {
    t: "plot", xr: 18.5, yr: 12, yl: "Price", xl: "Quantity", hi, cap,
    lines: [
      { a: [0, 11], b: [18, 2], c: D, label: "Domestic demand", at: [18, 0.9], anchor: "end" },
      { a: [0, 2], b: [18, 11], c: S, label: "Domestic supply", at: [11.5, 10.6], anchor: "start" },
      { a: [0, 6], b: [18, 6], c: "text", w: 1.4 },
      { a: [0, 4], b: [18, 4], c: "text", w: 1.4 },
    ],
    vg: [[4, 4], [8, 6], [10, 6], [14, 6]],
    ty: [[6, "PW"], [4, "PW − s"]],
    tx: [[4, "QS₁"], [8, "QS₀"], [10, "QD₀"], [14, "QD₁"]],
    areas: [
      { l: "A", p: [[0, 4], [4, 4], [4, 6], [0, 6]] },
      { l: "B", p: [[4, 4], [4, 6], [8, 6]] },
      { l: "C", p: [[4, 4], [8, 6], [8, 4]] },
      { l: "D", p: [[8, 4], [10, 4], [10, 6], [8, 6]] },
      { l: "E", p: [[10, 6], [10, 4], [14, 4]] },
      { l: "F", p: [[10, 6], [14, 6], [14, 4]] },
    ],
  };
}

// Practice 13 Q10: Madagascar vanilla. D: P = 2,200 − 100Q, S: P = 200 + 100Q (Q in tons), PW = 1,400.
export function vanillaFigure(cap, withSubsidy) {
  const lines = [
    { a: [0, 2200], b: [22, 0], c: D, label: "Domestic demand", at: [22.4, 120], anchor: "end" },
    { a: [0, 200], b: [22, 2400], c: S, label: "Domestic supply", at: [14.5, 2250] },
    { a: [0, 1400], b: [22, 1400], c: PW, w: 1.6, label: "PW", at: [20.5, 1480] },
  ];
  if (withSubsidy) lines.push({ a: [0, 1700], b: [22, 1700], c: "text", w: 1.2, dash: true, label: "PW + 300", at: [17.5, 1780] });
  return {
    t: "plot", xr: 22.5, yr: 2600, yl: "CAD per ton", xl: "Vanilla (tons)", cap, lines,
    ty: [[1200, "1,200"], [1400, "1,400"], [2200, "2,200"]], hg: [[1200, 10]], vg: [[8, 1400], [10, 1200], [12, 1400]],
    tx: [[8, "8"], [10, "10"], [12, "12"], [22, "22"]], dots: [[10, 1200]],
  };
}

// Practice 13 Q11: Zimbabwe lithium. D: P = 1,200 − Q, S: P = 200 + Q (Q in kg), PW = 1,000.
export function lithiumFigure(cap, withTariff) {
  const lines = [
    { a: [0, 1200], b: [1200, 0], c: D, label: "Domestic demand", at: [800, 330] },
    { a: [0, 200], b: [1100, 1300], c: S, label: "Domestic supply", at: [640, 1180] },
    { a: [0, 1000], b: [1200, 1000], c: PW, w: 1.6, label: "PW", at: [1110, 1040] },
  ];
  if (withTariff) lines.push({ a: [0, 800], b: [1200, 800], c: "text", w: 1.2, dash: true, label: "PW − 200", at: [1000, 840] });
  return {
    t: "plot", xr: 1250, yr: 1300, yl: "USD per kg", xl: "Lithium (kg)", cap, lines,
    ty: [[700, "700"], [1000, "1,000"], [1200, "1,200"]], hg: [[700, 500]], vg: [[200, 1000], [500, 700], [800, 1000]],
    tx: [[200, "200"], [500, "500"], [800, "800"], [1200, "1,200"]], dots: [[500, 700]],
  };
}
