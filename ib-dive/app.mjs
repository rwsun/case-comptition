// KrillComm IB: the econ dive's ocean, krill and sounds, with investment banking and consulting interview prep.
import { SECTIONS, GROUPS } from "./sections.mjs";
import { CLUBS, TIMERS, buildMock } from "./clubs.mjs";
import { caseStages } from "./cases.mjs";
import { sizingStages, FACTS } from "./sizing.mjs";
import { TMAY, WHY } from "./fit.mjs";
import { LEARN } from "./learn.mjs";
import { TREAD_SECS, readingCard, startTread, treadView, answerTread, treadNext } from "./treadmill.mjs";
import { Sound } from "./sound.mjs";
import { loadState, saveState, clearState, startLevel, startDaily, viewItem, viewTwin, answerMC, answerSay, answerTwin, advance, finishRound, recordSetItem, levelUnlocked, levelScore, sectionMastered, dueReviews, scoreRun, mockSummary, treasureFor, startReview, missedIds, viewById, checkTyped, parseItemId, levelKey, gradeTicks, dayKey, addDays, COMBO, ZONES, BOSS_BONUS, SKINS, skinUnlocked, PASS, MASTER, DAILY_SIZE, RUN_PASS } from "./logic.mjs";

// ---------- storage (localStorage may be blocked in sandboxed frames) ----------
let store = null;
try { store = window.localStorage; store.getItem("probe"); } catch { store = null; }
let state = loadState(store);
const persist = () => saveState(store, state);

// ---------- ocean scene ----------
const STOPS = [[0, [34, 92, 136]], [150, [20, 62, 100]], [400, [12, 26, 46]], [1000, [8, 16, 32]], [3000, [4, 9, 19]], [6000, [2, 5, 11]], [11000, [1, 2, 6]]];
function seaColor(d) {
  let i = STOPS.findIndex(([s]) => s > d);
  if (i < 0) return STOPS[STOPS.length - 1][1];
  if (i === 0) return STOPS[0][1];
  const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], t = (d - a) / (b - a);
  return ca.map((v, k) => Math.round(v + (cb[k] - v) * t));
}
const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const LANDMARKS = [[200, "SUNLIGHT FADES"], [1000, "THE MIDNIGHT ZONE"], [4000, "THE ABYSSAL ZONE"], [6000, "THE HADAL ZONE"], [10900, "CHALLENGER DEEP, 10,900 m"]];

// Pixel creatures for the depth zones (facing right; "." is transparent).
const CREATURES = {
  sanddollar: { pal: { s: "#e8dcc0", d: "#b8a888" }, rows: ["..ssss..", ".ssddss.", "ssdssdss", "sdsddsds", "ssdssdss", ".ssddss.", "..ssss.."] },
  conch: { pal: { p: "#f5b8a0", P: "#d98870", w: "#fff0e0" }, rows: ["....pp..", "...pppp.", "..pPpPpp", ".pppPppw", "pPpppww.", ".ppww...", "..w....."] },
  starfish: { pal: { o: "#ff9a5a", O: "#d9683a" }, rows: ["...o...", "...o...", "ooOOOoo", ".oOoOo.", "..ooo..", ".oo.oo.", "oo...oo"] },
  key: { pal: { s: "#d8dee8", S: "#9aa4b4" }, rows: [".sss.....", "s...s....", "s...sssss", "s...sS.S.", ".sss.S.S."] },
  gem: { pal: { g: "#3ddc84", G: "#1f9e5a", w: "#c8ffe0" }, rows: [".gggg.", "gwgggg", "GggggG", ".GggG.", "..GG.."] },
  seachart: { pal: { p: "#e8d8a8", P: "#c0a870", r: "#ff5d8f", b: "#4a8ad8" }, rows: ["pppppppp", "pbbpPppp", "pbppprpp", "ppPpprrp", "pppbbppp", "pPppbbpp", "PPPPPPPP"] },
  sun: { pal: { y: "#ffd166", Y: "#f0a830", w: "#fff3c4" }, rows: [
    "....y....", ".y..y..y.", "..yYYYy..", "..YwwyY..", "yyYwyyYyy", "..YyyyY..", "..yYYYy..", ".y..y..y.", "....y...."] },
  lanternfish: { pal: { b: "#3f6fb8", l: "#7fa8e8", y: "#ffe36b", w: "#e8f1ff", k: "#0b1a2c" }, rows: [
    "....bbbbbb...", "b.bbbbbbbbbb.", "bbbllllbbbwkb", "bbbbbbbbbbbbb", "b.bybybybybb.", "....bbbbbb..."] },
  anglerfish: { pal: { d: "#5a4a6e", D: "#3d3150", y: "#ffe36b", t: "#e8f1ff", k: "#0b1a2c", w: "#e8f1ff" }, rows: [
    "........yy....", ".......k......", "......k.......", "...ddddd......", "d.ddddddddd...", "dddddddddwkd..", "d.dddddddtdtd.", "...dddddttttd.", "....DDDDDDD..."] },
  whale: { pal: { g: "#4a5d7a", G: "#33445c", k: "#0b1a2c" }, rows: [
    "....gggggggggggggggg..", "g..gggggggggggggggggg.", "gggggggggggggggggkggg.", "g..GGGGGGGGGGGGGGGGGGG", "......GGGG..GGG......."] },
  dumbo: { pal: { p: "#ff9ab8", P: "#d9668f", k: "#0b1a2c" }, rows: [
    "..pp....pp..", ".pppppppppp.", "pppppppppppp", "pppkppppkppp", ".pppppppppp.", "..pppppppp..", "..P.P..P.P..", ".P..P..P..P.", ".P...P.P..P."] },
  amphipod: { pal: { a: "#f2d9c4", A: "#d9a88a", k: "#0b1a2c" }, rows: [
    "...aaaaaa...", ".aaaaaaaaak.", "aaaaaaaaaaa.", ".A.A.A.A.A..", "A.A.A.A.A..."] },
  snailfish: { pal: { s: "#f7d6e0", S: "#e0aabb", k: "#0b1a2c" }, rows: [
    "......sssss...", "..sssssssssss.", "ssssssssssskss", "..SSSSSSSSSSs.", "......SSSS...."] },
  squid: { pal: { r: "#c23b5a", R: "#7a1f38", w: "#fff6c0", k: "#0b1a2c" }, rows: [
    "....rrrr....", "...rrrrrr...", "..rrrrrrrr..", "..rrrrrrrr..", "..rwkrrwkr..", "..rrrrrrrr..", "..rRrRRrRr..",
    ".rR.rR.Rr.r.", "r.R.r..R.r.r", "r..r.r.r..r.", ".r.r..r..r..", "r...r....r.."] },
  // treasure
  coin: { pal: { y: "#ffd166", Y: "#c99a2e", w: "#fff6c0" }, rows: [
    "..YYYYYY..", ".YyyyyyyY.", "YywyyYyyyY", "YwyyYYYyyY", "YyyyYyyyyY", "YyyyYYYyyY", "YyyyyyYyyY", "YyyyYYYyyY", ".YyyyYyyY.", "..YYYYYY.."] },
  bottle: { pal: { g: "#5dbf8a", G: "#2f7a55", c: "#c99a6b", p: "#f4e4c1", k: "#8a6a4a" }, rows: [
    "....cc....", "....cc....", "....gg....", "...gGGg...", "..gGGGGg..", ".gGppppGg.", ".gGpkkpGg.", ".gGppppGg.", ".gGpkkpGg.", ".gGGGGGGg.", "..gggggg.."] },
  pearl: { pal: { p: "#3a3a52", w: "#a9a9d0", s: "#f2d9c4", S: "#c9a58a" }, rows: [
    "...pppp...", "..pwwppp..", "..pwpppp..", "..pppppp..", "...pppp...", "SSSSSSSSSS", "SssssssssS", ".SsssssS..", "..SSSSS..."] },
  anchor: { pal: { k: "#b9c7dd", K: "#5b6b80" }, rows: [
    "....kk....", "...k..k...", "....kk....", "..KkkkkK..", "....kk....", "....kk....", "k...kk...k", "kk..kk..kk", ".kkkkkkkk.", "...KKKK..."] },
  compass: { pal: { b: "#c98a2e", B: "#8a5a1a", w: "#f4efe0", r: "#ff5d8f", k: "#0b1a2c" }, rows: [
    "....BB....", "..bbbbbb..", ".bwwwwwwb.", "bwwwwrwwwb", "bwwwwrwwwb", "bwwwwkwwwb", "bwwwwkwwwb", "bwwwwkwwwb", ".bwwwwwwb.", "..bbbbbb.."] },
  chest: { pal: { w: "#8a5a2e", W: "#5e3a1a", y: "#ffd166" }, rows: [
    "..y.yy.y.y..", ".yyyyyyyyyy.", "WWWWWWWWWWWW", "WwwwwwwwwwwW", "WyyyyyyyyyyW", "WwwwwyywwwwW", "WwwwwyywwwwW", "WwwwwwwwwwwW", "WWWWWWWWWWWW"] },
  ring: { pal: { y: "#ffd166", Y: "#c99a2e", r: "#ff3d6e", R: "#a3123d" }, rows: [
    "....rr....", "...rRRr...", "....rr....", "...yYYy...", "..y....y..", ".y......y.", ".Y......Y.", "..Y....Y..", "...YYYY..."] },
  crown: { pal: { y: "#ffd166", Y: "#c99a2e", r: "#ff5d8f", c: "#4de3ff" }, rows: [
    "y...y...y", "yy.yyy.yy", "yyyyyyyyy", "yryycyyry", "yyyyyyyyy", "YYYYYYYYY"] },
  flag: { pal: { k: "#b9c7dd", r: "#ffd166" }, rows: [
    "krrrrrr.", "krrrrrr.", "krrrrr..", "k.......", "k.......", "k.......", "k.......", "kkk....."] },
};

// The same pixel creature as inline SVG, for the new-zone banner.
function creatureSvg(kind, scale = 5) {
  const sp = CREATURES[kind]; if (!sp) return "";
  const w = Math.max(...sp.rows.map(r => r.length)), h = sp.rows.length;
  let rects = "";
  sp.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (sp.pal[ch]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${sp.pal[ch]}"/>`; }));
  return `<svg class="creature" viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

// Krill costumes. The build replaces these paths with inline data URIs.
// The red krill reuses the favicon, so the page carries that picture only once.
const SKIN_SRC = { red: document.querySelector('link[rel="icon"]')?.getAttribute("href") || "../public" + "/assets/krill.svg", gold: "../public/assets/krill-gold.svg", ghost: "../public/assets/evil.svg" };
SKIN_SRC.legend = SKIN_SRC.gold;
const SKIN_IMG = {};
for (const [id, src] of Object.entries(SKIN_SRC)) { SKIN_IMG[id] = new Image(); SKIN_IMG[id].src = src; }
// Glow krill: the classic krill recoloured cyan, pixel by pixel (works in every browser, unlike ctx.filter).
SKIN_IMG.glow = document.createElement("canvas");
SKIN_IMG.red.addEventListener("load", () => {
  const c = SKIN_IMG.glow, g = c.getContext("2d"); c.width = c.height = 64;
  g.imageSmoothingEnabled = false; g.drawImage(SKIN_IMG.red, 0, 0, 64, 64);
  const d = g.getImageData(0, 0, 64, 64), px = d.data;
  for (let i = 0; i < px.length; i += 4) { const [r, gr, b] = [px[i], px[i + 1], px[i + 2]]; px[i] = Math.min(255, gr * 0.6 + b * 0.2); px[i + 1] = Math.min(255, r * 0.85 + 20); px[i + 2] = Math.min(255, r + 10); }
  g.putImageData(d, 0, 0); c.ready = true;
});
const skinReady = img => img && (img.ready || (img.complete && img.naturalWidth));

// Phones draw the canvases at a lower resolution: the art is pixelated anyway, and it saves battery.
const PHONE = matchMedia("(pointer: coarse)").matches;
// Where the krill swims. On narrow screens it sits higher so the card (and the question) can start higher.
const krillY = (w, h) => w < 600 ? Math.max(96, h * 0.14) : Math.max(110, h * 0.2);

class Sea {
  constructor(canvas) {
    this.c = canvas; this.ctx = canvas.getContext("2d");
    this.depth = state.depth; this.target = state.depth; this.vel = 0; this.t = 0; this.last = 0;
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.snow = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7 }));
    this.bubbles = []; this.rings = []; this.critters = []; this.ambient = 12;
    this.fish = Array.from({ length: 4 }, (_, k) => ({ d: 60 + k * 120, x: Math.random(), v: (Math.random() < 0.5 ? -1 : 1) * (0.02 + Math.random() * 0.03) }));
    addEventListener("resize", () => this.resize()); this.resize();
    requestAnimationFrame(t => this.frame(t));
  }
  resize() {
    const dpr = Math.min(PHONE ? 1.5 : 2, devicePixelRatio || 1);
    this.w = innerWidth; this.h = innerHeight;
    this.c.width = Math.round(this.w * dpr); this.c.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.ctx.imageSmoothingEnabled = false;
  }
  setDepth(d) { this.target = d; if (this.reduced) this.depth = d; }
  // A zone creature swims past the sub (big = the "new zone" moment, closer and larger).
  spawn(kind, big = false) {
    if (!CREATURES[kind]) return;
    if (kind === "squid") { // the boss looms up slowly from below
      this.critters.push({ kind, s: this.w < 500 ? 5 : 7, dir: 1, x: this.w / 2 + 46, oy: 20, v: 0, rise: 10, floor: -50, life: 14 });
      return;
    }
    const dir = kind === "flag" ? 0 : Math.random() < 0.5 ? 1 : -1, s = big ? 4 : 3;
    const width = CREATURES[kind].rows[0].length * s;
    const x = kind === "flag" ? this.w / 2 + 60 : dir > 0 ? -width : this.w + width;
    this.critters.push({ kind, s, dir, x, oy: big ? 70 + Math.random() * 40 : 140 + Math.random() * Math.max(40, this.h * 0.4), v: (big ? 70 : 40) + Math.random() * 30, life: kind === "flag" ? 8 : 60 });
  }
  drawCritter(c) {
    const { ctx } = this, sp = CREATURES[c.kind], flip = c.dir < 0, cols = sp.rows[0].length;
    sp.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = sp.pal[ch]; if (!col) return;
      ctx.fillStyle = col; ctx.fillRect(Math.round(c.x + (flip ? cols - 1 - x : x) * c.s), Math.round(c.y + y * c.s), c.s, c.s);
    }));
  }
  pulse(grade) { this.rings.push({ r: 10, a: 1, color: grade === "correct" ? "#5dffa0" : grade === "near" ? "#ffd166" : "#ff5d8f" }); }
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016); this.last = now; this.t += dt;
    const prev = this.depth;
    this.depth += (this.target - this.depth) * Math.min(1, dt * 1.8);
    if (Math.abs(this.target - this.depth) < 0.05) this.depth = this.target;
    this.vel = (this.depth - prev) / dt;
    if (!document.hidden) this.draw(dt);
    requestAnimationFrame(t => this.frame(t));
  }
  draw(dt) {
    const { ctx, w, h } = this, ppm = h / 320, subY = krillY(w, h), cam = this.depth;
    const Y = d => subY + (d - cam) * ppm;
    const surf = Y(0);
    // water
    const top = Math.max(0, surf), d0 = cam + (top - subY) / ppm, d1 = cam + (h - subY) / ppm;
    const g = ctx.createLinearGradient(0, top, 0, h);
    g.addColorStop(0, rgb(seaColor(Math.max(0, d0)))); g.addColorStop(1, rgb(seaColor(Math.max(0, d1))));
    ctx.fillStyle = g; ctx.fillRect(0, top, w, h - top);
    // sky + surface
    if (surf > 0) {
      const sky = ctx.createLinearGradient(0, 0, 0, surf);
      sky.addColorStop(0, "#93d5e6"); sky.addColorStop(1, "#dbf0f1");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, surf);
      ctx.fillStyle = "#ffffffcc";
      for (const [cx, cy, s] of [[0.15, 0.25, 1], [0.7, 0.15, 0.8]]) {
        const x = ((cx * w + this.t * 6 * s) % (w + 120)) - 60, y = surf * cy;
        ctx.fillRect(x, y, 60 * s, 12 * s); ctx.fillRect(x + 12 * s, y - 10 * s, 34 * s, 10 * s);
      }
      ctx.fillStyle = "#4fa6c8";
      for (let x = 0; x < w; x += 8) ctx.fillRect(x, surf - 2 + Math.round(Math.sin(x / 30 + this.t * 2) * 2), 8, 4);
    }
    // light rays
    if (cam < 320) {
      ctx.globalAlpha = 0.08 * (1 - cam / 320);
      ctx.fillStyle = "#ffffff";
      for (let k = 0; k < 5; k++) {
        const x = (k + 0.5) * w / 5 + Math.sin(this.t * 0.4 + k) * 20;
        ctx.beginPath(); ctx.moveTo(x - 14, Math.max(0, surf)); ctx.lineTo(x + 14, Math.max(0, surf)); ctx.lineTo(x + 70, h); ctx.lineTo(x - 30, h); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // marine snow drifts up past the sub as it sinks
    ctx.fillStyle = "#c8dcf2";
    for (const p of this.snow) {
      p.y -= (this.vel * ppm * p.z * dt + 4 * dt * p.z) / h;
      if (p.y < 0) p.y += 1; if (p.y > 1) p.y -= 1;
      const y = p.y * h; if (y < surf) continue;
      ctx.globalAlpha = 0.25 + 0.4 * p.z; ctx.fillRect(Math.round(p.x * w), Math.round(y), p.z > 0.8 ? 2 : 1, p.z > 0.8 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    // fish near the top, glowing lures in the deep
    for (const f of this.fish) {
      f.x += f.v * dt; if (f.x > 1.1) f.x = -0.1; if (f.x < -0.1) f.x = 1.1;
      const y = Y(f.d); if (y < surf + 10 || y > h) continue;
      const x = f.x * w; ctx.fillStyle = "#7fd3e8aa";
      ctx.fillRect(x, y, 12, 5); ctx.fillRect(f.v > 0 ? x - 4 : x + 12, y - 2, 4, 9);
    }
    if (cam > 900) {
      for (let k = 0; k < 6; k++) {
        const blink = (Math.sin(this.t * 1.3 + k * 2.1) + 1) / 2;
        ctx.fillStyle = `rgba(150,255,220,${0.15 + 0.5 * blink})`;
        ctx.fillRect(((k * 97 + 40) % 100) / 100 * w, ((k * 61 + 20) % 100) / 100 * h, 3, 3);
      }
    }
    // zone creatures: the one just reached, plus now and then one from the current zone
    this.ambient -= dt;
    if (this.ambient <= 0) {
      this.ambient = 18 + Math.random() * 20;
      const zone = [...ZONES].reverse().find(z => cam >= z.m && z.creature !== "flag");
      if (zone && !this.reduced) this.spawn(zone.creature);
    }
    const subY0 = subY;
    this.critters = this.critters.filter(c => {
      c.life -= dt; c.x += c.dir * c.v * dt; if (c.rise) c.oy = Math.max(c.floor, c.oy - c.rise * dt); c.y = subY0 + c.oy;
      if (c.kind === "flag" || c.kind === "squid") ctx.globalAlpha = Math.min(c.kind === "squid" ? 0.55 : 1, c.life / 2);
      this.drawCritter(c); ctx.globalAlpha = 1;
      return c.life > 0 && c.x > -200 && c.x < this.w + 200;
    });
    // depth ruler and landmarks
    ctx.font = "15px VT323, monospace"; ctx.textAlign = "right";
    const first = Math.max(0, Math.floor(d0 / 50) * 50);
    for (let d = first; d <= d1; d += 50) {
      const y = Y(d); if (y < surf) continue;
      ctx.fillStyle = "#e8f1ff55"; ctx.fillRect(w - (d % 100 ? 8 : 16), Math.round(y), d % 100 ? 8 : 16, 1);
      if (d % 100 === 0) { ctx.fillStyle = "#e8f1ff77"; ctx.fillText(d ? `−${d.toLocaleString("en-US")} m` : "0 m", w - 20, y + 4); }
    }
    ctx.textAlign = "left";
    for (const [d, label] of LANDMARKS) {
      const y = Y(d); if (y < 0 || y > h) continue;
      ctx.fillStyle = "#e8f1ff22"; ctx.fillRect(0, Math.round(y), w, 1);
      ctx.fillStyle = "#e8f1ff88"; ctx.fillText(label, 10, y - 5);
    }
    // bubbles
    if (Math.abs(this.vel) > 5 && Math.random() < 0.6) this.bubbles.push({ x: w / 2 - 26 + Math.random() * 6, y: subY + 4, r: 1 + Math.random() * 3, a: 1 });
    else if (Math.random() < 0.03) this.bubbles.push({ x: w / 2 - 26, y: subY + 4, r: 1.5, a: 1 });
    ctx.strokeStyle = "#e8f1ff";
    this.bubbles = this.bubbles.filter(b => {
      b.y -= (30 + this.vel * ppm * 0.6) * dt; b.x += Math.sin(this.t * 3 + b.r) * 0.3; b.a -= dt * 0.5;
      if (b.a <= 0 || b.y < Math.max(0, surf)) return false;
      ctx.globalAlpha = b.a * 0.7; ctx.strokeRect(Math.round(b.x), Math.round(b.y), b.r * 2, b.r * 2); return true;
    });
    ctx.globalAlpha = 1;
    // feedback rings
    this.rings = this.rings.filter(r => {
      r.r += 120 * dt; r.a -= dt * 1.2; if (r.a <= 0) return false;
      ctx.globalAlpha = r.a; ctx.strokeStyle = r.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(w / 2, subY, r.r, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; return true;
    });
    ctx.globalAlpha = 1;
    this.drawKrill(w / 2, subY + Math.sin(this.t * 1.6) * 3, Math.max(-0.35, Math.min(0.35, this.vel / 400)));
  }
  // The OpenKrillion krill mascot (MIT), drawn crisp and bobbing.
  drawKrill(x, y, tilt) {
    const { ctx } = this, size = Math.round(Math.min(120, Math.max(84, this.w * 0.09)));
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(tilt);
    const skin = this.skin || "red", tint = { red: "#ff5d8f", gold: "#ffd166", glow: "#4de3ff", ghost: "#e8f1ff", legend: "#ffd166" }[skin] || "#ff5d8f";
    const strong = skin === "glow" || skin === "legend";
    if (this.depth > 250 || strong) { // a soft glow so the krill stays visible in the dark
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, size * (strong ? 1 : 0.8));
      glow.addColorStop(0, tint + (strong ? "55" : "33")); glow.addColorStop(1, tint + "00");
      ctx.fillStyle = glow; ctx.fillRect(-size, -size, size * 2, size * 2);
    }
    const img = SKIN_IMG[skin] || SKIN_IMG.red;
    if (skin === "ghost") ctx.globalAlpha = 0.78 + Math.sin(this.t * 2) * 0.12;
    if (skinReady(img)) {
      const squash = 1 + Math.sin(this.t * 6) * 0.03; // little swimming wiggle
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, -size / 2, -size / 2 * squash, size, size * squash);
    }
    ctx.globalAlpha = 1;
    if (skin === "legend") { // orbiting sparkles
      ctx.fillStyle = "#fff6c0";
      for (let i = 0; i < 4; i++) { const a = this.t * 1.5 + i * Math.PI / 2, r = size * 0.62; ctx.fillRect(Math.round(Math.cos(a) * r) - 2, Math.round(Math.sin(a) * r * 0.7) - 2, 4, 4); }
    }
    ctx.restore();
  }
}

// ---------- UI ----------
const $ = id => document.getElementById(id);
const card = $("card"), hud = $("hud");
const sea = new Sea($("sea"));
if (!skinUnlocked(state, state.skin)) state.skin = "red";
sea.skin = state.skin;
// Sound: the original dive's cues. Muted state is remembered; audio starts on the first tap.
const sound = new Sound();
let muted = false;
try { muted = store?.getItem("kc-muted") === "1"; } catch { muted = false; }
sound.mute(muted);
const sfx = async name => { await sound.init(); sound.event(name); };
// Combo: a chime that climbs two semitones with every answer in the streak.
const comboSound = async combo => {
  await sound.init();
  const f = 660 * 2 ** (Math.min(combo - 2, 10) * 2 / 12);
  sound.play({ from: f, duration: 0.18, volume: 0.13, type: "triangle", lowpass: 4000, delay: 0.12 });
  sound.play({ from: f * 1.5, duration: 0.28, volume: 0.09, type: "triangle", lowpass: 4000, delay: 0.24 });
};
// New zone: a deep boom and a rising four-note sting.
const zoneSound = async () => {
  await sound.init(); sound.event("big");
  [523, 659, 784, 1047].forEach((from, i) => sound.play({ from, duration: 0.5, volume: 0.11, type: "triangle", lowpass: 3500, delay: 0.35 + i * 0.12 }));
};
// Boss: a low, growling two-note warning.
const bossSound = async () => {
  await sound.init();
  [0, 0.45].forEach(delay => sound.play({ from: 98, to: 73, duration: 0.42, volume: 0.2, type: "sawtooth", lowpass: 500, delay }));
  sound.play({ noise: true, duration: 1, lowpass: 300, volume: 0.1, delay: 0.1 });
};
// Treasure: a sparkly run up the scale.
const treasureSound = async () => {
  await sound.init();
  [1047, 1319, 1568, 2093, 2637].forEach((from, i) => sound.play({ from, duration: 0.35, volume: 0.09, type: "triangle", lowpass: 5000, delay: 0.5 + i * 0.08 }));
};
const LETTERS = ["A", "B", "C", "D"];
const escapeHtml = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const metres = d => (d ? "−" : "") + Math.round(d).toLocaleString("en-US") + " m";

// ---------- IB screens ----------
const SEC = Object.fromEntries(SECTIONS.map(s => [s.id, s]));
// Plain one-colour pixel icons instead of emoji or symbol glyphs (which some devices draw as colour emoji).
// Each is a 7×7 grid, filled with the text colour.
const ICON_GRID = {
  check: [".......", "......#", ".....##", "#...##.", "##.##..", ".###...", "..#...."],
  star: ["...#...", "...#...", "#######", ".#####.", "..###..", ".##.##.", ".#...#."],
  play: [".#.....", ".##....", ".###...", ".####..", ".###...", ".##....", ".#....."],
  down: [".......", "#######", ".#####.", "..###..", "...#...", ".......", "......."],
  home: ["...#...", "..###..", ".#####.", "#######", ".##.##.", ".##.##.", ".##.##."],
  note: ["..#####", "..#...#", "..#...#", "..#...#", "###.###", "###.###", "......."],
  mic: ["..###..", "..###..", "#.###.#", "#.###.#", ".#####.", "...#...", "..###.."],
  run: ["...##..", "...##..", ".####..", "#..#.#.", "..##...", ".#..#..", "#....#."],
  eye: [".......", "..###..", ".#...#.", "#..#..#", ".#...#.", "..###..", "......."],
  eyeoff: ["#......", ".####..", ".##..#.", "#..#..#", ".#..##.", "..####.", "......#"],
};
const I = Object.fromEntries(Object.entries(ICON_GRID).map(([k, g]) => [k, `<svg class="ic ic-${k}" viewBox="0 0 7 7" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="${g.flatMap((row, y) => [...row].map((c, x) => c === "#" ? `M${x} ${y}h1v1h-1z` : "")).join("")}"/></svg>`]));
const esc = escapeHtml;
const TREASURE_SECS = SECTIONS.filter(s => s.treasure);
let screen = "home", lastRes = null, sayCtx = null, practice = null, learnCtx = null;

// ---------- timer: big countdown, Start / Pause, warning colour, then "Time's up" and overtime ----------
let timer = null;
const clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const timerHtml = (secs, label = "Start") => `<div class="timer" data-secs="${secs}" data-label="${esc(label)}">
  <div class="t-clock" role="timer">${clock(secs)}</div><div class="t-bar"><i></i></div><p class="t-note"></p>
  <button class="quiet t-go" data-t="go" type="button">${esc(label)}</button></div>`;
function stopTimer() { if (timer) clearInterval(timer.id); timer = null; }
function mountTimer() {
  stopTimer();
  const el = card.querySelector(".timer"); if (!el) return;
  timer = { el, secs: Number(el.dataset.secs), used: 0, running: false, since: 0, id: 0, upFired: false };
  paintTimer();
}
const timerUsed = () => !timer ? 0 : timer.used + (timer.running ? (performance.now() - timer.since) / 1000 : 0);
const overtime = () => timer ? Math.max(0, Math.round(timerUsed() - timer.secs)) : 0;
function toggleTimer() {
  if (!timer) return;
  if (timer.running) { timer.used = timerUsed(); timer.running = false; clearInterval(timer.id); }
  else { timer.running = true; timer.since = performance.now(); timer.id = setInterval(paintTimer, 200); sfx("tick"); }
  paintTimer();
}
function paintTimer() {
  if (!timer || !timer.el.isConnected) return stopTimer();
  const { el, secs } = timer, used = timerUsed(), left = secs - used;
  el.classList.toggle("warn", left > 0 && left <= Math.max(10, secs * 0.2));
  el.classList.toggle("up", left <= 0); el.classList.toggle("running", timer.running);
  el.querySelector(".t-clock").textContent = left > 0 ? clock(left) : "TIME'S UP";
  el.querySelector(".t-bar i").style.width = `${Math.max(0, left / secs) * 100}%`;
  el.querySelector(".t-note").textContent = left <= 0 ? `+${clock(-left)} over` : !timer.running && used > 0 ? "Paused" : "";
  el.querySelector(".t-go").textContent = timer.running ? "Pause" : used > 0 ? "Resume" : el.dataset.label;
  if (left <= 0 && !timer.upFired) { timer.upFired = true; sfx("reject"); }
}

// ---------- shared bits ----------
const muteIcon = () => `<button class="hud-btn" data-hud="mute" aria-label="${muted ? "Turn sound on" : "Turn sound off"}" aria-pressed="${muted}">${I.note}${muted ? "×" : ""}</button>`;
const treadOn = () => !!state.tread?.on;
const treadTag = () => treadOn() && screen !== "home" ? `<span class="tread-tag" aria-label="Treadmill mode on">${I.run}<span class="hb-label"> TREADMILL</span></span>` : "";
const treadBtn = () => screen !== "home" ? "" : `<button class="hud-btn nm-btn tread-btn ${treadOn() ? "on" : ""}" data-hud="tread" aria-pressed="${treadOn()}" aria-label="Treadmill mode" data-tip="Treadmill"><span class="nm-switch" aria-hidden="true"></span>TREADMILL</button>`;
const clubBtn = () => screen !== "home" || treadOn() ? "" : `<button class="hud-btn nm-btn club-btn ${state.clubMode ? "on" : ""}" data-hud="club" aria-pressed="${!!state.clubMode}" aria-label="Club mode: mock interviews" data-tip="Mock interviews"><span class="nm-switch" aria-hidden="true"></span>CLUB MODE</button>`;
const homeBtn = () => screen === "home" ? "" : `<button class="hud-btn" data-hud="home" aria-label="Back to the main screen">${I.home}<span class="hb-label"> Home</span></button>`;
const tableHtml = t => t ? `<table class="qtable">${t.map((row, i) => `<tr>${row.map(c => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join("")}</tr>`).join("")}</table>` : "";
const checksHtml = list => `<p class="qmeta">CHECKLIST</p><div class="checks">${list.map((c, k) => `<label class="check"><input type="checkbox" data-tick="${k}"><span>${esc(c)}</span></label>`).join("")}</div>`;
const readTicks = () => [...card.querySelectorAll("[data-tick]")].map(b => b.checked);
const treasureSvg = (sprite, tier, scale) => `<span class="tier-${tier}">${creatureSvg(sprite, scale)}</span>`;
const today = () => dayKey();
const dailyStreak = () => { const d = state.daily; return d && (d.last === today() || d.last === addDays(today(), -1)) ? d.streak : 0; };
const pct = x => Math.round(x * 100) + "%";
const storyId = id => id.replace(/-similar$/, "");
const notesBox = (label, attr, value, rows = 3, placeholder = "") => `<p class="qmeta">${esc(label)}</p><textarea class="pad" ${attr} rows="${rows}" placeholder="${esc(placeholder)}">${esc(value || "")}</textarea>`;
const storyBox = id => notesBox("MY STORY", `data-story="${storyId(id)}"`, state.notes.story[storyId(id)], 2);
const clubNotes = id => state.notes.club[id] || {};
const savedNotesHtml = st => {
  const parts = [];
  if (st.notes === "tmay" && state.notes.tmay) parts.push(["Your Tell-me-about-yourself notes", state.notes.tmay]);
  if (st.story && state.notes.story[st.story]) parts.push(["Your story for this question", state.notes.story[st.story]]);
  if (st.club) for (const [f, label] of WHY.fields) if (clubNotes(st.club)[f]) parts.push([label, clubNotes(st.club)[f]]);
  return parts.length ? `<details class="rules"><summary>Saved notes</summary>${parts.map(([h, t]) => `<p class="qmeta">${esc(h.toUpperCase())}</p><p class="explain pre">${esc(t)}</p>`).join("")}</details>` : "";
};
const missBody = v => `<p>${esc(v.text)}</p>${tableHtml(v.table)}${v.kind === "mc"
  ? `<p class="answer">${esc(v.options[v.correct])}</p><p class="explain">${esc(v.explanation)}</p>`
  : `<p class="answer">Model answer</p><p class="explain">${esc(v.answer)}</p>`}`;
const missedLi = v => `<li>${missBody(v)}</li>`;

function setHud() {
  const r = state.round, run = state.run;
  let mid = `<div class="hud-week"></div>`, sub = `best ${metres(state.best)}`;
  if (r && ["q", "recall", "fb", "say", "saycheck", "twin", "twinfb"].includes(screen)) {
    const s = r.daily || r.review ? null : SEC[r.sec];
    const title = r.review ? `<b>MY MISSES</b>` : r.daily ? `<b>DAILY DIVE</b><span>${dailyStreak() ? `${dailyStreak()}-day streak, ` : ""}${r.daily}</span>` : `<b>${esc(s.short)}<i class="lv-w"> · L${r.lvl + 1}</i></b><span>${esc(s.levelNames[r.lvl])}</span><i class="lv-p">L${r.lvl + 1}</i>`;
    mid = `<div class="hud-week">${title}</div><div class="hud-q"><b>Q ${Math.min(r.i + 1, r.items.length)}/${r.items.length}</b><span>${r.answers.filter(a => a.grade === "correct").length} right${state.combo >= 2 ? ` <i class="combo">×${state.combo}</i>` : ""}</span></div>`;
    sub = "depth";
  } else if (state.tread?.run && screen.startsWith("tread")) {
    const t = state.tread.run, s = SEC[t.sec];
    mid = `<div class="hud-week"><b>${esc(s.short)}</b><span>card ${t.k + 1}/${LEARN[t.sec].length}</span></div>${t.phase === "read" ? "" : `<div class="hud-q"><b>Q ${t.qi + 1}/${t.qs.length}</b><span>${t.right}/${t.total} right</span></div>`}`;
    sub = "depth";
  } else if (run && (screen === "stage" || screen === "stagecheck")) {
    mid = `<div class="hud-week"><b>${esc(run.short)}</b><span>${esc(run.title)}</span></div><div class="hud-q"><b>${run.k + 1}/${run.stages.length}</b><span>stage</span></div>`;
    sub = "depth";
  }
  document.body.classList.toggle("tread-on", treadOn());
  hud.innerHTML = `<div class="hud-tools">${homeBtn()}${muteIcon()}${clubBtn()}${treadBtn()}${treadTag()}</div>${mid}<div class="hud-depth"><b>${metres(state.depth)}</b><span>${sub}</span></div>`;
}
function show(html, cls = "") {
  stopTimer(); stopDictation();
  card.className = cls; card.innerHTML = html;
  for (const ta of card.querySelectorAll("textarea.pad")) { grow(ta); if (Speech) ta.insertAdjacentHTML("afterend", micBtn()); }
  card.classList.toggle("quiz", !!card.querySelector(".options,.timer,.checks"));
  kbdHint();
  scrollTo(0, 0); setHud(); persist(); hudSolid(); mountTimer();
}
// Keyboard hint for desktop (hidden on touch screens by CSS).
const NEXT_SCREENS = ["fb", "twinfb", "learnmcfb", "treadfb", "saycheck", "stagecheck", "tread"];
function kbdHint() {
  const hint = t => `<p class="kbd-hint" aria-hidden="true">${t}</p>`;
  const opts = [...card.querySelectorAll("button.option:not(:disabled)")];
  if (opts.length) return opts.at(-1).parentElement.insertAdjacentHTML("afterend", hint("1–4 or A–D to answer · Esc back"));
  const timer = card.querySelector(".timer");
  if (timer) return timer.insertAdjacentHTML("afterend", hint("Space start/pause · Esc back"));
  const next = NEXT_SCREENS.includes(screen) && card.querySelector("button.primary");
  if (next) next.insertAdjacentHTML("beforebegin", hint("Enter next · Esc back"));
}
// Text boxes grow with what you write. Dictation uses the browser's own speech recognition (Chrome, Edge,
// Safari): no download and nothing extra to load; browsers without it simply show no Speak button.
const grow = ta => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 4 + "px"; };
const Speech = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const micBtn = (on = false) => `<button type="button" class="quiet mic ${on ? "on" : ""}" data-mic="1" aria-label="${on ? "Stop dictation" : "Dictate into this box"}">${I.mic}<span>${on ? "Stop" : "Speak"}</span></button>`;
let dictation = null; // { rec, ta }: the box being dictated into
const setMic = (ta, on) => { const b = ta.nextElementSibling; if (b?.dataset.mic) b.outerHTML = micBtn(on); };
function stopDictation() { if (dictation) { const d = dictation; dictation = null; d.rec.onend = null; d.rec.stop(); setMic(d.ta, false); } }
function toggleDictation(btn) {
  const ta = btn.previousElementSibling, again = dictation?.ta === ta;
  stopDictation();
  if (again || !ta?.matches("textarea")) return;
  const rec = new Speech(), base = ta.value ? ta.value.replace(/\s*$/, " ") : "";
  let said = "";
  rec.continuous = true; rec.interimResults = true; rec.lang = "en-US";
  rec.onresult = e => {
    let heard = "";
    for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) said += r[0].transcript; else heard += r[0].transcript; }
    ta.value = base + said + heard; ta.dispatchEvent(new Event("input", { bubbles: true }));
  };
  rec.onend = () => { if (dictation?.rec === rec) { dictation = null; setMic(ta, false); } };
  try { rec.start(); } catch { return; }
  dictation = { rec, ta }; setMic(ta, true);
}

// Sinking and its sounds, zones and costumes after any scored answer.
function effects(res) {
  sea.setDepth(state.depth); if (res.grade) sea.pulse(res.grade);
  if (res.grade) sfx(res.grade === "correct" ? "sink" : res.grade === "near" ? "small" : "miss");
  if (res.grade === "correct" && res.combo >= 2) comboSound(res.combo);
  for (const z of res.zones || []) { zoneSound(); sea.spawn(z.creature, true); }
  if (res.bossBeaten) sfx("big");
  if (res.skins?.length) state.skin = sea.skin = res.skins.at(-1).id;
}
const banners = ({ zones = [], skins = [] }) => skins.map(k => `<div class="zone-banner"><img class="creature" src="${SKIN_SRC[k.id === "glow" ? "red" : k.id]}" alt="" width="64" height="64" style="${k.id === "glow" ? "filter:hue-rotate(180deg)" : ""}"><p class="zone-title">NEW COSTUME: ${esc(k.name.toUpperCase())}</p></div>`).join("")
  + zones.map(z => `<div class="zone-banner">${creatureSvg(z.creature)}<p class="zone-title">NEW ZONE: ${esc(z.name.toUpperCase())}, ${metres(z.m)}</p><p class="explain">${esc(z.fact)}</p></div>`).join("");

// ---------- home ----------
function nextLevel() {
  for (const s of SECTIONS) if (s.kind === "round" || s.kind === "drill")
    for (let l = 0; l < s.levels.length; l++) if (levelUnlocked(state, s, l) && (levelScore(state, s, l) ?? 0) < PASS) return { sec: s.id, lvl: l };
  return { sec: "core", lvl: 0 };
}
function inProgress() {
  const r = state.round, run = state.run;
  if (r) return { label: r.review ? "My misses" : r.daily ? "Daily Dive" : `Level ${r.lvl + 1}: ${SEC[r.sec].title}`, where: `question ${Math.min(r.i + 1, r.items.length)} of ${r.items.length}`, fresh: r.daily || r.review ? null : `level:${r.sec}:${r.lvl}` };
  if (run) return { label: run.title, where: `stage ${run.k + 1} of ${run.stages.length}`, fresh: run.restart };
  return null;
}
// Level scores in words: "L1 8/10 (check) · L2 new · L3" (a locked level is greyed out).
function levelLabel(s, l) {
  if (!levelUnlocked(state, s, l)) return { t: `L${l + 1}`, c: "lock", title: `Level ${l + 1} locked` };
  const raw = levelScore(state, s, l), sc = s.kind === "set" && !raw ? null : raw, total = s.levels[l].items.length; // a case / sizing level reads 0 until one is passed
  if (sc == null) return { t: `L${l + 1} new`, c: "new", title: `Level ${l + 1}: not played` };
  return { t: `L${l + 1} ${sc}/${total}${sc >= PASS ? ` ${I.check}` : ""}`, c: sc >= MASTER ? "master" : sc >= PASS ? "pass" : "tried", title: `Level ${l + 1}: ${s.kind === "set" ? `${sc} of ${total} passed` : `best ${sc}/${total}`}` };
}
function levelLine(s) {
  if (s.kind === "tool") {
    const t = s.id === "tmay" ? (state.notes.tmay ? "notes saved" : "not practised yet") : `${Object.keys(state.notes.club).filter(id => Object.values(clubNotes(id)).some(Boolean)).length}/${CLUBS.length} clubs noted`;
    return `<small class="lv">${t}</small>`;
  }
  return `<small class="lv">${s.levels.map((_, l) => { const x = levelLabel(s, l); return `<i class="${x.c}" title="${esc(x.title)}">${x.t}</i>`; }).join(" · ")}</small>`;
}
function renderHome() {
  if (treadOn()) return renderTreadHome();
  screen = "home";
  const cur = inProgress(), nx = nextLevel();
  const resume = cur ? `<button class="primary" data-go="resume">Return to ${esc(cur.label)}</button>` : "";
  const fresh = cur?.fresh ? `<button class="quiet" data-go="fresh">Start over</button>`
    : `<button class="${cur ? "quiet" : "primary"}" data-level="${nx.sec}:${nx.lvl}">Level ${nx.lvl + 1}: ${esc(SEC[nx.sec].title)}</button>`;
  const streak = dailyStreak(), done = state.daily?.last === today(), due = dueReviews(state).length;
  const daily = done
    ? `<div class="daily done-today">${creatureSvg("sun", 4)}<span class="daily-title">DAILY DIVE</span><span class="daily-meta">Done · ${streak} days</span></div>`
    : `<button class="daily" data-go="daily">${creatureSvg("sun", 4)}<span class="daily-title">DAILY DIVE</span><span class="daily-meta">${due ? `${Math.min(due, DAILY_SIZE)} to review` : streak ? `${streak}-day streak` : `${DAILY_SIZE} mixed`}</span></button>`;
  const rows = GROUPS.map(g => `<li class="wk-head">${esc(g.title.toUpperCase())}</li>` + SECTIONS.filter(s => s.group === g.id).map(s =>
    `<li><button class="week ${sectionMastered(state, s) ? "cleared" : ""}" data-sec="${s.id}"><span class="wk">${esc(s.short)}</span><span class="wt">${esc(s.title)}${levelLine(s)}</span><span class="ws">${sectionMastered(state, s) ? `<b class="star" title="Mastered">${I.star}</b>` : I.play}</span></button></li>`).join("")).join("");
  const got = TREASURE_SECS.reduce((n, s) => n + [0, 1, 2].filter(l => state.treasure[levelKey(s.id, l)]).length, 0);
  const treasures = TREASURE_SECS.map(s => {
    const tiers = [0, 1, 2].filter(l => state.treasure[levelKey(s.id, l)]), top = tiers.at(-1);
    return `<li class="${tiers.length ? "got" : ""}" title="${tiers.length ? esc(treasureFor(s, top).name) : `10/10 on a level of ${esc(s.title)}`}">${treasureSvg(s.treasure.sprite, top ?? 0, 4)}<span>${tiers.length ? esc(treasureFor(s, top).name) : esc(s.short)}</span><span class="tiers">${tiers.length}/3</span></li>`;
  }).join("");
  const skinPick = SKINS.map(k => {
    const open = skinUnlocked(state, k.id);
    return `<button class="skin ${state.skin === k.id ? "on" : ""} skin-${k.id}" data-skin="${k.id}" ${open ? "" : "disabled"} aria-pressed="${state.skin === k.id}">
      <img src="${SKIN_SRC[k.id === "glow" ? "red" : k.id]}" alt="" width="48" height="48"><b>${open ? esc(k.name) : "???"}</b><span>${open ? (state.skin === k.id ? "wearing" : "wear") : metres(k.m)}</span></button>`;
  }).join("");
  const nMiss = missedIds(state).length;
  const misses = nMiss ? `<button class="quiet" data-go="misses">My misses (${nMiss})</button>` : "";
  if (state.clubMode) return show(`<h1 class="logo">KRILL<span>COMM</span></h1>
    ${resume}
    <ul class="weeks"><li class="wk-head">PICK A CLUB</li>${clubRows()}</ul>`);
  show(`<h1 class="logo">KRILL<span>COMM</span></h1>
    <p class="tag">Finance &amp; Consulting Technicals<br>for Queen's Commerce students</p>
    ${resume}${fresh}${daily}
    ${misses}<ul class="weeks">${rows}</ul>
    <p class="qmeta">TREASURE ${got}/${TREASURE_SECS.length * 3}</p>
    <ul class="treasure">${treasures}</ul>
    <p class="qmeta">COSTUMES</p>
    <div class="skins">${skinPick}</div>
    <p class="qmeta">ZONES ${ZONES.filter(z => state.best >= z.m).length}/${ZONES.length}</p>
    <ul class="zones">${ZONES.map(z => state.best >= z.m ? `<li class="reached"><b>${esc(z.name)}</b><span>${metres(z.m)}</span></li>` : `<li><b>???</b><span>${metres(z.m)}</span></li>`).join("")}</ul>
    <button class="text-button" data-go="reset">Reset progress</button>`);
}

// ---------- Treadmill mode: read a card, answer 3 questions, next card. Tap only. ----------
function renderTreadHome() {
  screen = "home";
  const run = state.tread.run;
  const rows = TREAD_SECS.map(id => { const s = SEC[id], n = LEARN[id].length, k = state.treadPos?.[id] || 0;
    return `<li><button class="week" data-tread="${id}"><span class="wt">${esc(s.title)}<small class="lv">${k + 1}/${n}</small></span></button></li>`; }).join("");
  show(`<h1 class="logo">KRILL<span>COMM</span></h1>
    ${run ? `<button class="primary tread-big" data-go="tread-resume">Return to ${esc(SEC[run.sec].title)}</button>` : ""}
    <ul class="weeks tread-list">${rows}</ul>`, "tread");
}
function openTread(id) {
  const run = state.tread?.run;
  if (!run || run.sec !== id) { startTread(state, SECTIONS, id); sfx("begin"); }
  renderTread();
}
const markKey = (text, key) => { const t = esc(text), k = esc(key), at = t.indexOf(k); return at < 0 ? t : `${t.slice(0, at)}<mark>${k}</mark>${t.slice(at + k.length)}`; };
// Sentences of a text ("U.S.", "e.g." and similar don't end one).
const sentences = text => {
  const out = [];
  for (const p of text.split(/(?<=[.!?])\s+(?=[A-Z0-9$'"(~])/)) { if (out.length && /\b(?:U\.S|e\.g|i\.e|vs|approx)\.$/.test(out.at(-1))) out[out.length - 1] += " " + p; else out.push(p); }
  return out;
};
const twoSentences = text => sentences(text).slice(0, 2).join(" ");
// A sample answer as bullet points: numbered parts "1) … 2) …" or one sentence each; a short "Label:" start is bold.
function bulletsHtml(text) {
  const numbered = text.split(/\s(?=\d\) )/);
  const lead = numbered.length > 2 ? numbered.shift() : "", items = numbered.length > 2 ? numbered.map(t => t.replace(/^\d\) /, "")) : sentences(text);
  if (items.length < 2) return `<p class="explain">${esc(text)}</p>`;
  const labelled = t => /^[A-Z][\w'-]*(?: [\w'-]+){0,2}:\s/.test(t);
  if (labelled(items[0])) for (let k = items.length - 1; k > 0; k--) if (!labelled(items[k])) { items[k - 1] += " " + items[k]; items.splice(k, 1); } // an unlabelled line belongs to the point above
  const li = t => { const m = t.match(/^([A-Z][\w'-]*(?: [\w'-]+){0,2}):\s(.+)$/s); return `<li>${m ? `<b>${esc(m[1])}</b>: ${esc(m[2])}` : esc(t)}</li>`; };
  return `${lead ? `<p class="explain">${esc(lead)}</p>` : ""}<ul class="steps sample">${items.map(li).join("")}</ul>`;
}
const treadNextBtn = label => `<button class="primary tread-next" data-go="tread-next">${label}</button>`;
function renderTread() {
  const run = state.tread?.run; if (!run) return renderHome();
  if (run.phase === "read") {
    screen = "tread";
    const c = readingCard(run.sec, run.k);
    return show(`<h2 class="big tread-title">${esc(c.title)}</h2>
      <ul class="learn-sum tread-read">${c.sentences.map(t => `<li>${markKey(t, c.key)}</li>`).join("")}</ul>
      <div class="model example"><p class="ex-title">${esc(c.example.title)}</p><ul class="steps">${c.example.lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul></div>
      ${treadNextBtn("Next")}`, "tread");
  }
  const v = treadView(SECTIONS, run);
  if (run.phase === "q") {
    screen = "treadq";
    return show(`<h2 class="qtext">${esc(v.text)}</h2>${tableHtml(v.table)}<div class="options">${v.options.map((o, k) => `<button class="option" data-tq="${k}"><span class="letter">${LETTERS[k]}</span><span>${esc(o)}</span></button>`).join("")}</div>`, "tread");
  }
  screen = "treadfb";
  const a = run.answers[run.qi], last = run.qi === run.qs.length - 1;
  show(`<h2 class="qtext">${esc(v.text)}</h2>${tableHtml(v.table)}${answeredHtml(v, a.choice, a.grade)}
    <div class="feedback ${a.grade}" role="status"><p class="verdict">${a.grade === "correct" ? "Correct" : a.grade === "near" ? "Close" : "Not quite"}</p>
      <p class="answer">${LETTERS[v.correct]}. ${esc(v.options[v.correct])}</p><p class="explain">${esc(twoSentences(v.explanation))}</p></div>
    ${treadNextBtn(last ? "Next card" : "Next")}`, "tread");
  const fb = card.querySelector(".feedback");
  if (fb) scrollTo({ top: Math.max(0, fb.getBoundingClientRect().top + scrollY - 90), behavior: sea.reduced ? "auto" : "smooth" });
}
function answerTreadChoice(k) {
  if (screen !== "treadq") return;
  const res = answerTread(state, SECTIONS, k);
  effects(res); renderTread();
}

// ---------- a section's page: levels, scores, unlocks ----------
function renderSection(id) {
  const s = SEC[id];
  if (id === "tmay") return renderTmay();
  if (id === "why") return renderWhyClubs();
  screen = "section";
  const levels = s.levels.map((lv, l) => {
    const open = levelUnlocked(state, s, l), raw = levelScore(state, s, l), sc = s.kind === "set" && !raw ? null : raw, total = lv.items.length, has = state.treasure[levelKey(id, l)];
    const head = `<div class="lvl-head"><span class="wk">LEVEL ${l + 1}</span><span class="wt">${esc(s.levelNames[l])}</span><span class="ws">${open ? (sc == null ? "new" : `${s.kind === "set" ? "passed" : "best"} ${sc}/${total}${sc >= PASS ? ` ${I.check}` : ""}`) : "locked"}</span>${has ? treasureSvg(s.treasure.sprite, l, 3) : ""}</div>`;
    let body;
    if (!open) {
      body = `<p class="explain" aria-label="Get ${PASS} on Level ${l} to unlock">${PASS}/${s.kind === "set" ? s.levels[l - 1].items.length : 10} on L${l}</p>`;
    }
    else if (s.kind === "set") {
      const done = state.sets[levelKey(id, l)] || {};
      body = `<ul class="weeks">${lv.items.map((it, i) => `<li><button class="week ${done[i] ? "cleared" : ""}" data-set="${id}:${l}:${i}"><span class="wk">${id === "cases" ? esc(it.type.split(" ")[0].toUpperCase()) : `#${i + 1}`}</span><span class="wt">${esc(id === "cases" ? it.title : it.q)}</span><span class="ws">${done[i] ? I.check : I.play}</span></button></li>`).join("")}</ul>`;
    } else body = `<button class="primary" data-level="${id}:${l}" aria-label="${sc == null ? "Play" : "Replay"} level ${l + 1}">${sc == null ? "Play" : "Replay"}</button>`;
    return `<div class="lvl ${open ? "" : "locked"}">${head}${body}</div>`;
  }).join("");
  const facts = id === "sizing" ? `<details class="rules facts" open><summary>Know your numbers</summary>${FACTS.map(f => `<p><b>${esc(f.label)}: ${esc(f.show)}</b><br><span class="explain">${esc(f.note)}. ${esc(f.src)}.</span></p>`).join("")}</details>` : "";
  show(`<p class="qmeta">${esc(GROUPS.find(g => g.id === s.group).title.toUpperCase())}</p>
    <h2 class="big">${esc(s.title)}</h2><p>${esc(s.blurb)}</p><p class="explain">Source: ${esc(s.src)}</p>
    ${learnBlock(id)}${facts}${levels}${sectionMastered(state, s) ? `<p class="done">SECTION MASTERED</p>` : ""}
    <button class="quiet" data-go="home" aria-label="All sections">Home</button>`);
}

// ---------- Learn: card (bullets, diagram, worked example) → checklist → 2-question quiz ----------
const learned = id => state.learn[id] || (state.learn[id] = { seen: false, cards: {} });
const learnNext = id => { const k = LEARN[id].findIndex(c => !learned(id).cards[c.id]); return k < 0 ? 0 : k; };
function learnBlock(id) {
  if (!LEARN[id]) return "";
  const cards = LEARN[id], L = learned(id), done = cards.filter(c => L.cards[c.id]).length, k = learnNext(id);
  const btn = done === cards.length ? `<button class="quiet" data-learn="${id}:0">Concepts</button>`
    : `<button class="primary" data-learn="${id}:${k}">${done ? "Continue" : "Learn"}</button>`;
  return `<div class="lvl learn"><div class="lvl-head"><span class="wk">LEARN</span><span class="wt">${cards.length} concepts</span><span class="ws">${done}/${cards.length}${done === cards.length ? ` ${I.check}` : ""}</span></div>${btn}
    <details class="rules"><summary>All concepts</summary><ul class="weeks">${cards.map((c, i) => { const r = L.cards[c.id];
      return `<li><button class="week ${r?.full ? "cleared" : ""}" data-learn="${id}:${i}"><span class="wk">#${i + 1}</span><span class="wt">${esc(c.title)}</span><span class="ws">${r ? (r.full ? I.check : `${r.hit}/${r.total}`) : I.play}</span></button></li>`; }).join("")}</ul></details></div>`;
}
function playLevel(id, l) {
  if (l === 0 && LEARN[id] && !learned(id).seen) return renderLearnIntro(id);
  beginLevel(id, l);
}
function renderLearnIntro(id) {
  screen = "learn";
  const s = SEC[id], cards = LEARN[id], k = learnNext(id);
  show(`<p class="qmeta">${esc(s.short)}</p><h2 class="big">LEARN</h2>
    <ol class="learn-list">${cards.map(c => `<li>${esc(c.title)}${learned(id).cards[c.id] ? ` ${I.check}` : ""}</li>`).join("")}</ol>
    <button class="primary" data-learn="${id}:${k}">${k ? "Continue" : "Learn"}</button>
    <button class="quiet" data-go="learn-skip:${id}" aria-label="Skip to Level 1">Skip</button>`);
}

// Diagrams for the Learn cards (see the viz notes in learn.mjs).
const vizNum = (v, unit) => `${v < 0 ? "−" : ""}${unit}${Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
function vizHtml(d) {
  if (!d) return "";
  const cap = d.cap ? `<p class="viz-cap">${esc(d.cap)}</p>` : "";
  let body = "";
  if (d.t === "flow") body = `<div class="flow">${d.nodes.map(([h, sub], k) => `${k ? `<span class="arr">${d.arrows?.[k - 1] ? `<i>${esc(d.arrows[k - 1])}</i>` : ""}${I.play}</span>` : ""}<div class="node"><b>${esc(h)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div>`).join("")}</div>`;
  else if (d.t === "stack") body = d.rows.map(r => { const sum = r.parts.reduce((n, p) => n + p[1], 0);
    return `<div class="stack-row">${r.label ? `<span class="sl">${esc(r.label)}</span>` : ""}<div class="stack">${r.parts.map(([text, v, c]) => `<span class="seg c-${c || "cyan"}" style="flex:${Math.max(v, sum * 0.16)}" title="${esc(text)}">${esc(text)}</span>`).join("")}</div></div>`; }).join("");
  else if (d.t === "bars") { const max = Math.max(...d.bars.map(b => Math.abs(b[1])));
    body = d.bars.map(([label, v, shown, c]) => `<div class="bar-row"><span class="bl">${esc(label)}</span><span class="bt"><span class="bar c-${c || "cyan"}" style="width:${(Math.abs(v) / max * 100).toFixed(1)}%"></span></span><span class="bv">${esc(shown)}</span></div>`).join(""); }
  else if (d.t === "bridge") {
    let run = 0; const rows = d.steps.map(([label, v, kind]) => { if (kind) { run = v; return { label, from: 0, to: v, kind, v }; } const from = run; run += v; return { label, from, to: run, v }; });
    const max = Math.max(...rows.map(r => Math.max(r.from, r.to)));
    body = rows.map(r => { const lo = Math.min(r.from, r.to), hi = Math.max(r.from, r.to), c = r.kind ? (r.kind === "end" ? "green" : "cyan") : r.v < 0 ? "pink" : "gold";
      return `<div class="bar-row ${r.kind ? "total" : ""}"><span class="bl">${esc(r.label)}</span><span class="bt"><span class="bar c-${c}" style="left:${(lo / max * 100).toFixed(1)}%;width:${Math.max(0.8, (hi - lo) / max * 100).toFixed(1)}%"></span></span><span class="bv">${r.kind ? vizNum(r.v, d.unit) : (r.v < 0 ? "" : "+") + vizNum(r.v, d.unit)}</span></div>`; }).join(""); }
  else if (d.t === "range") { const span = d.max - d.min;
    body = d.rows.map(([label, lo, hi, shown]) => `<div class="bar-row"><span class="bl">${esc(label)}</span><span class="bt"><span class="bar c-gold" style="left:${((lo - d.min) / span * 100).toFixed(1)}%;width:${((hi - lo) / span * 100).toFixed(1)}%"></span></span><span class="bv">${esc(shown)}</span></div>`).join(""); }
  else if (d.t === "compare") body = `<table class="qtable viz-table"><tr>${d.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr>${d.rows.map(r => `<tr>${r.map((c, k) => k ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join("")}</tr>`).join("")}</table>`;
  return `<div class="viz viz-${d.t}">${body}${cap}</div>`;
}
const exampleHtml = c => `<div class="model example"><p class="zone-title">WORKED EXAMPLE</p><p class="ex-title">${esc(c.ex.title)}</p><ul class="steps">${c.ex.lines.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
function renderLearn(id, k) {
  screen = "learn";
  const cards = LEARN[id], c = cards[k];
  learnCtx = { id, k };
  show(`<p class="qmeta">${esc(SEC[id].short)} ${k + 1}/${cards.length}</p><h2 class="big">${esc(c.title)}</h2>
    <ul class="learn-sum">${c.sum.map(t => `<li>${esc(t)}</li>`).join("")}</ul>${vizHtml(c.viz)}${exampleHtml(c)}
    <button class="primary" data-go="learn-check">Checklist</button>
    ${k ? `<button class="quiet" data-learn="${id}:${k - 1}" aria-label="Previous concept">Back</button>` : ""}<button class="quiet" data-sec="${id}" aria-label="Section page">Back</button>`);
}
function renderLearnCheck() {
  screen = "learncheck";
  const { id, k } = learnCtx, c = LEARN[id][k];
  show(`<p class="qmeta">${k + 1}/${LEARN[id].length}</p><h2 class="qtext">${esc(c.back.q)}</h2>
    ${checksHtml(c.back.k)}
    <button class="primary" data-go="learn-submit">Quiz</button><button class="quiet" data-learn="${id}:${k}">Back</button>`);
}
function submitLearn() {
  if (screen !== "learncheck") return;
  const ticks = readTicks();
  learnCtx.ticks = ticks; learnCtx.q = 0; learnCtx.right = 0;
  learnCtx.perms = LEARN[learnCtx.id][learnCtx.k].mc.map(m => m.o.map((_, j) => j).sort(() => Math.random() - 0.5));
  renderLearnMC();
}
const learnMC = () => { const { id, k, q, perms } = learnCtx, m = LEARN[id][k].mc[q]; return { m, perm: perms[q], correct: perms[q].indexOf(0) }; };
function renderLearnMC() {
  screen = "learnmc";
  const { id, k, q } = learnCtx, { m, perm } = learnMC(), n = LEARN[id][k].mc.length;
  show(`<p class="qmeta">QUIZ ${q + 1}/${n}</p><h2 class="qtext">${esc(m.q)}</h2>
    <div class="options">${perm.map((j, i) => `<button class="option" data-lmc="${i}"><span class="letter">${LETTERS[i]}</span><span>${esc(m.o[j])}</span></button>`).join("")}</div>`);
}
function answerLearnMC(i) {
  if (screen !== "learnmc") return;
  const { id, k, q } = learnCtx, { m, perm, correct } = learnMC(), ok = i === correct, last = q === LEARN[id][k].mc.length - 1;
  if (ok) learnCtx.right++;
  sfx(ok ? "blub" : "small");
  screen = "learnmcfb";
  show(`<p class="qmeta">QUIZ ${q + 1}/${LEARN[id][k].mc.length}</p><h2 class="qtext">${esc(m.q)}</h2>
    <div class="options answered">${perm.map((j, n) => `<div class="option ${n === correct ? "is-correct" : n === i ? "is-far" : ""}"><span class="letter">${LETTERS[n]}</span><span>${esc(m.o[j])}</span></div>`).join("")}</div>
    <div class="feedback ${ok ? "correct" : "far"}" role="status"><p class="verdict">${ok ? "Correct" : "Not quite"}</p><p class="explain">${esc(m.e)}</p></div>
    <button class="primary" data-go="learn-mc-next">${last ? "Finish" : "Next question"}</button>`);
}
function learnMCNext() {
  if (screen !== "learnmcfb") return;
  learnCtx.q++;
  if (learnCtx.q < LEARN[learnCtx.id][learnCtx.k].mc.length) return renderLearnMC();
  finishLearn();
}
function finishLearn() {
  const { id, k, ticks, right } = learnCtx, cards = LEARN[id], c = cards[k], hit = ticks.filter(Boolean).length, L = learned(id), quizN = c.mc.length;
  const prev = L.cards[c.id], perfect = hit === ticks.length && right === quizN;
  L.cards[c.id] = { hit, total: ticks.length, quiz: right, quizTotal: quizN, full: perfect || !!prev?.full, n: (prev?.n || 0) + 1, date: dayKey() };
  const last = k === cards.length - 1;
  if (last) L.seen = true;
  sfx(perfect ? "krillion" : "small");
  screen = "learndone";
  const missed = c.back.k.filter((_, j) => !ticks[j]);
  const nextBtn = last ? `<p class="done">${cards.length}/${cards.length}</p><button class="primary" data-level="${id}:0">Level 1</button>`
    : `<button class="${perfect ? "primary" : "quiet"}" data-learn="${id}:${k + 1}">${esc(cards[k + 1].title)}</button>`;
  show(`<p class="qmeta">${esc(c.title.toUpperCase())}</p>
    <div class="learn-score"><div><b>${hit}/${ticks.length}</b><span>checklist</span></div><div><b>${right}/${quizN}</b><span>quiz</span></div></div>
    ${missed.length ? `<p class="qmeta">MISSED</p><ul class="learn-sum">${missed.map(m => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}
    ${perfect ? "" : `<button class="primary" data-learn="${id}:${k}">Reread</button>`}
    ${nextBtn}<button class="quiet" data-sec="${id}" aria-label="Section page">Back</button>`);
}

// ---------- My misses: every question still on your review schedule, by section ----------
const dueText = d => { const t = today(); if (d <= t) return "due now"; const n = Math.round((Date.parse(d) - Date.parse(t)) / 864e5); return n === 1 ? "due tomorrow" : `due in ${n} days`; };
function renderMisses() {
  screen = "misses";
  const views = missedIds(state).map(id => viewById(SECTIONS, id)).filter(Boolean);
  if (!views.length) return show(`<h2 class="big">My misses</h2><p>0</p><button class="primary" data-go="home">Home</button>`);
  const groups = SECTIONS.filter(s => views.some(v => v.sec.id === s.id)).map(s => {
    const vs = views.filter(v => v.sec.id === s.id);
    return `<details class="rules misses" open><summary>${esc(s.title)} · ${vs.length}</summary><ul class="missed">${vs.map(v => { const r = state.review[v.id];
      return `<li><p class="qmeta">LEVEL ${v.lvl + 1} · MISSED ${r.misses}× · ${dueText(r.due).toUpperCase()}</p>${missBody(v)}</li>`; }).join("")}</ul>
      <button class="quiet" data-review="${s.id}" aria-label="Practise these">Practise</button></details>`;
  }).join("");
  show(`<h2 class="big">My misses</h2>
    <button class="primary" data-review="all" aria-label="Practise my most-missed">Practise</button>${groups}
    <button class="quiet" data-go="home">Home</button>`);
}
function practiseMisses(which) {
  const ids = missedIds(state).filter(id => which === "all" || parseItemId(id)?.sec === which);
  try { startReview(state, SECTIONS, ids); } catch { return renderMisses(); }
  sfx("begin"); renderQuestion();
}

// ---------- level rounds and the daily dive ----------
function beginLevel(id, l) { state.run = null; startLevel(state, SECTIONS, id, l); sfx("begin"); renderQuestion(); }
function qHead(v) {
  return `${v.boss ? `<p class="boss-tag">BOSS QUESTION</p>` : ""}${v.review ? `<p class="draw-tag">REVIEW</p>` : ""}${v.twin ? `<p class="draw-tag">SIMILAR QUESTION</p>` : ""}
    ${state.round?.daily || state.round?.review ? `<p class="qmeta">${esc(v.sec.short)} · L${v.lvl + 1}</p>` : ""}<h2 class="qtext">${esc(v.text)}</h2>${tableHtml(v.table)}`;
}
const optionsHtml = (v, attr) => `<div class="options">${v.options.map((o, k) => `<button class="option" data-${attr}="${k}"><span class="letter">${LETTERS[k]}</span><span>${esc(o)}</span></button>`).join("")}</div>`;
const answeredHtml = (v, chosen, grade) => `<div class="options answered">${v.options.map((o, k) => `<div class="option ${k === v.correct ? "is-correct" : k === chosen ? `is-${grade}` : ""}"><span class="letter">${LETTERS[k]}</span><span>${esc(o)}</span></div>`).join("")}</div>`;
const verdict = (grade, delta, combo, bossBeaten) => grade === "correct" ? `${bossBeaten ? "BOSS BEATEN" : "Correct"}${delta ? `. Sank ${delta} m` : ""}${combo >= 2 ? ` <span class="combo">COMBO ×${combo}</span>` : ""}`
  : grade === "near" ? `Close${delta ? `. Rose ${-delta} m` : ""}` : `Not quite${delta ? `. Rose ${-delta} m` : ""}`;
const lastInRound = () => state.round.i === state.round.items.length - 1;
const nextBtn = (cls = "primary") => `<button class="${cls}" data-go="next">${lastInRound() ? `See round result` : `Next question`}</button>`;

function renderQuestion() {
  const v = viewItem(SECTIONS, state.round), r = state.round;
  if (v.kind === "say") return renderSay(v);
  if (v.recall && r.typed?.i !== r.i) return renderRecall(v);
  screen = "q";
  show(`${qHead(v)}${recallNote(v)}${v.timer && !v.recall ? timerHtml(v.timer) : ""}${optionsHtml(v, "choice")}`, v.boss ? "boss" : "");
  if (v.boss && !v.recall) { bossSound(); sea.spawn("squid"); }
}
// Levels 2 and 3: type the number before the options appear (recall, not recognition).
const fmtNum = x => Math.abs(x).toLocaleString("en-US", { maximumFractionDigits: 2 });
const withUnit = ({ pre, post }, x) => `${x < 0 ? "−" : ""}${pre}${fmtNum(x)}${post ? (/^[%x°]$/.test(post) ? "" : " ") + post : ""}`;
function renderRecall(v) {
  screen = "recall";
  const u = v.recall.unit;
  show(`${qHead(v)}<div class="model recall"><p class="zone-title">ANSWER</p>
    <label class="recall-row">${u.pre ? `<span>${esc(u.pre)}</span>` : ""}<input class="recall-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-recall aria-label="Your answer">${u.post ? `<span>${esc(u.post)}</span>` : ""}</label></div>
    ${v.timer ? timerHtml(v.timer) : ""}
    <button class="primary" data-go="recall-check" aria-label="Check my number">Check</button><button class="quiet" data-go="recall-skip" aria-label="Skip: show the options">Skip</button>`, v.boss ? "boss" : "");
  if (v.boss) { bossSound(); sea.spawn("squid"); }
}
function recallCheck(skip) {
  if (screen !== "recall") return;
  const r = state.round, v = viewItem(SECTIONS, r), input = card.querySelector("[data-recall]"), text = skip ? null : input.value.trim();
  if (!skip && !text) return input.focus();
  r.typed = { i: r.i, text, ok: text != null && checkTyped(text, v.recall.x, v.recall.decoys) };
  sfx(r.typed.ok ? "blub" : "small");
  renderQuestion();
}
function recallNote(v) {
  const t = state.round.typed;
  if (!v.recall || t?.i !== state.round.i) return "";
  return t.ok ? `<p class="draw-tag ok">YOU TYPED ${esc(t.text)}: RIGHT</p>`
    : t.text == null ? "" : `<p class="draw-tag">YOU TYPED ${esc(t.text)}: NOT IT</p>`;
}
function answer(k) {
  if (screen !== "q") return;
  const r = state.round, t = r.typed?.i === r.i ? r.typed.text : null;
  const res = answerMC(state, SECTIONS, k, undefined, t);
  effects(res); renderFeedback(res);
}
function renderFeedback(res, whyShown = false) {
  screen = "fb"; lastRes = res;
  const { view: v, grade, delta, combo = 0, lostCombo = 0, bossBeaten = false } = res;
  const r = state.round, chosen = r.answers[r.i].choice;
  const comboNote = "";
  const why = v.why && !whyShown
    ? `<div class="why-box"><p class="zone-title">WHY ${LETTERS[v.correct]}?</p>
       <textarea class="pad" rows="3" aria-label="Why is it right, and why not the others?"></textarea><button class="quiet" data-go="reveal-why">Explanation</button></div>`
    : `<p class="explain">${esc(v.explanation)}</p>`;
  const twin = grade !== "correct" && v.hasTwin && !r.twin ? `<button class="primary" data-go="twin">Similar question</button>` : "";
  const a = r.answers[r.i];
  show(`${qHead(v)}${answeredHtml(v, chosen, grade)}${banners(res)}
    <div class="feedback ${grade}" role="status"><p class="verdict">${verdict(grade, delta, combo, bossBeaten)}</p>${comboNote}
      <p class="answer">Answer: ${LETTERS[v.correct]}. ${esc(v.options[v.correct])}</p>${why}</div>
    ${twin}${nextBtn(twin ? "quiet" : "primary")}`, v.boss ? "boss" : "");
  const fb = card.querySelector(".zone-banner") || card.querySelector(".feedback");
  if (fb) scrollTo({ top: Math.max(0, fb.getBoundingClientRect().top + scrollY - 90), behavior: sea.reduced ? "auto" : "smooth" });
}
function renderTwin() {
  const v = viewTwin(SECTIONS, state.round); if (!v) return next();
  screen = "twin";
  show(`${qHead(v)}${v.timer ? timerHtml(v.timer) : ""}${optionsHtml(v, "twin")}`);
}
function answerTwinChoice(k) {
  if (screen !== "twin") return;
  const res = answerTwin(state, SECTIONS, k);
  effects({ ...res, grade: res.grade === "correct" ? "correct" : res.grade }); renderTwinFeedback(res);
}
function renderTwinFeedback(res) {
  screen = "twinfb";
  const { view: v, grade } = res;
  show(`${qHead(v)}${answeredHtml(v, state.round.twin.choice, grade)}${banners(res)}
    <div class="feedback ${grade}" role="status"><p class="verdict">${grade === "correct" ? "Got it this time." : "Still not it."}</p>
      <p class="answer">Answer: ${LETTERS[v.correct]}. ${esc(v.options[v.correct])}</p><p class="explain">${esc(v.explanation)}</p></div>${nextBtn()}`);
}

// Say it out loud: timer → model answer and checklist → follow-up or retry on misses.
function renderSay(v, retry = false) {
  screen = "say"; sayCtx = { v, retry };
  show(`${qHead(v)}${retry ? `<p class="draw-tag">RETRY</p>` : ""}
    ${timerHtml(v.secs, "Start")}${v.story ? storyBox(v.id) : ""}
    <button class="primary" data-go="say-reveal">Model answer</button>`, v.boss ? "boss" : "");
  if (v.boss && !retry) { bossSound(); sea.spawn("squid"); }
}
function renderSayCheck() {
  screen = "saycheck";
  const { v } = sayCtx;
  show(`${qHead(v)}<div class="model"><p class="zone-title">MODEL ANSWER</p><p class="explain">${esc(v.answer)}</p></div>
    ${checksHtml(v.check)}
    <button class="primary" data-go="say-submit">Submit</button>`, v.boss ? "boss" : "");
}
function submitSay() {
  if (screen !== "saycheck") return;
  const ticks = readTicks(), { v, retry } = sayCtx;
  if (retry) return renderSayResult({ view: v, grade: gradeTicks(ticks), delta: 0, retry: true }, ticks);
  const res = answerSay(state, SECTIONS, ticks);
  effects(res); renderSayResult(res, ticks);
}
function renderSayResult(res, ticks) {
  screen = "fb"; lastRes = res;
  const { view: v, grade, delta, combo = 0, bossBeaten = false } = res;
  const missed = v.check.filter((_, k) => !ticks[k]);
  const follow = missed.length ? `<div class="why-box"><p class="zone-title">${v.follow ? "FOLLOW-UP" : "WHAT YOU MISSED"}</p>
      <ul class="missed">${missed.map(m => `<li>${esc(m)}</li>`).join("")}</ul>
      ${v.follow ? `<p>The interviewer follows up: <b>${esc(v.follow.q)}</b></p><details class="rules"><summary>Follow-up answer</summary><p class="explain">${esc(v.follow.a)}</p></details>` : ""}
      <button class="quiet" data-go="retry">Retry</button></div>` : "";
  show(`${qHead(v)}${banners(res)}<div class="feedback ${grade}" role="status"><p class="verdict">${res.retry ? (grade === "correct" ? "Every point this time." : `${ticks.filter(Boolean).length}/${ticks.length} points this time.`) : verdict(grade, delta, combo, bossBeaten)}</p>
    <p class="explain">${ticks.filter(Boolean).length}/${ticks.length}</p></div>${follow}
    <details class="rules"><summary>Model answer</summary><p class="explain">${esc(v.answer)}</p></details>${nextBtn()}`, v.boss ? "boss" : "");
}

function next() {
  if (!state.round) return renderHome();
  const done = advance(state);
  if (!done) return renderQuestion();
  const s = finishRound(state, SECTIONS);
  sfx(s.daily || s.reviewRound || s.score >= PASS ? "krillion" : "surface");
  if (s.treasure) treasureSound();
  renderRoundEnd(s);
}
function renderRoundEnd(s) {
  screen = "end";
  const missed = s.missed.length ? `<p class="qmeta">MISSED</p><ul class="missed">${s.missed.map(missedLi).join("")}</ul><button class="quiet" data-go="misses">All my misses</button>` : "";
  if (s.reviewRound) {
    const left = missedIds(state).length;
    show(`<h2 class="big">MY MISSES ${s.score}/${s.total}</h2>
      <p>${left} left</p>
      ${s.missed.length ? `<ul class="missed">${s.missed.map(missedLi).join("")}</ul>` : ""}
      <button class="primary" data-go="misses">My misses</button><button class="quiet" data-go="home">Home</button>`);
    return;
  }
  if (s.daily) {
    show(`<h2 class="big">DAILY DIVE ${s.score}/${s.total}</h2><p class="score">${s.streak}-day streak</p>
      ${s.bestStreak > s.streak ? `<p>Best ${s.bestStreak} days</p>` : ""}
      ${missed}<button class="primary" data-go="home">Home</button>`);
    return;
  }
  const sec = SEC[s.sec];
  const found = s.treasure ? `<div class="treasure-found">${treasureSvg(s.treasure.sprite, s.treasure.tier, 9)}<p class="zone-title">TREASURE FOUND</p><p>${esc(s.treasure.name)}</p></div>` : "";
  const unlock = s.unlocked != null ? `<button class="primary" data-level="${s.sec}:${s.unlocked}">Level ${s.unlocked + 1}</button>` : "";
  const msg = s.score >= PASS ? "Passed" : "Not passed";
  show(`<h2 class="big">${s.score}/${s.total}</h2><p class="score">Level ${s.lvl + 1}: ${esc(sec.title)}</p>${found}
    ${s.mastered ? `<p class="done">SECTION MASTERED</p>` : ""}<p>${msg} · Best ${s.best}/${s.total}</p>
    ${unlock}<button class="${unlock ? "quiet" : "primary"}" data-level="${s.sec}:${s.lvl}">Replay level ${s.lvl + 1}</button>
    ${missed}<button class="quiet" data-sec="${s.sec}" aria-label="Section page">Back</button>`);
}

// ---------- staged runs: cases, market sizing, club mocks ----------
function startRun(run) { state.round = null; state.run = { k: 0, results: [], scratch: {}, reveal: false, over: 0, ...run }; sfx("begin"); renderStage(); }
function startSet(id, l, i) {
  const s = SEC[id], it = s.levels[l].items[i];
  startRun({ type: "set", sec: id, lvl: l, i, short: `${s.short} · L${l + 1}`, title: id === "cases" ? it.title : `Sizing #${i + 1}`, casePrompt: id === "cases" ? it.prompt : null,
    stages: id === "cases" ? caseStages(it, TIMERS) : sizingStages(it, TIMERS), restart: `set:${id}:${l}:${i}` });
}
function startMock(id) { const m = buildMock(id, Math.random); startRun({ type: "mock", club: id, short: "MOCK", title: m.title, stages: m.stages, restart: `mock:${id}` }); }
function treeHtml(node) {
  const [label, value, op, kids] = node, fmt = v => Math.abs(v) < 1 && v ? v.toLocaleString("en-US", { maximumFractionDigits: 3 }) : v.toLocaleString("en-US", { maximumFractionDigits: 1 });
  return `<ul class="tree"><li><span class="tv">${esc(fmt(value))}</span> ${esc(label)}${op ? ` <i class="op">${op === "+" ? "sum of" : op === "×" ? "product of" : "÷"}</i>${kids.map(treeHtml).join("")}` : ""}</li></ul>`;
}
function stageTop(run, st) {
  const ctx = run.casePrompt && run.k >= 2 ? `<details class="rules"><summary>Case prompt</summary><p class="explain">${esc(run.casePrompt)}</p></details>` : "";
  const same = st.prompt.replace(/[.?!]$/, "").toLowerCase() === st.label.toLowerCase();
  return `${same ? "" : `<p class="draw-tag">${esc(st.label)}</p>`}${ctx}
    <h2 class="qtext">${esc(st.prompt)}</h2>${tableHtml(st.table)}`;
}
function renderStage() {
  const run = state.run; if (!run) return renderHome();
  if (run.reveal) return renderStageCheck();
  screen = "stage";
  const st = run.stages[run.k];
  const clar = st.clarify ? `<details class="rules"><summary>Clarifying answers</summary><ul class="missed">${st.clarify.map(([q, a]) => `<li><p>${esc(q)}</p><p class="explain">${esc(a)}</p></li>`).join("")}</ul></details>` : "";
  const pad = st.scratch ? notesBox("SCRATCHPAD", "data-scratch", run.scratch[run.k], 5, "Type your numbers here") : "";
  show(`${stageTop(run, st)}${st.task ? `<p class="explain">${esc(st.task)}</p>` : ""}${st.secs ? timerHtml(st.secs) : ""}${clar}${pad}${savedNotesHtml(st)}
    <button class="primary" data-go="stage-reveal">Done</button>`);
}
function renderStageCheck() {
  screen = "stagecheck";
  const run = state.run, st = run.stages[run.k], last = run.k === run.stages.length - 1;
  const pad = run.scratch[run.k] ? `<details class="rules"><summary>Scratchpad</summary><p class="explain pre">${esc(run.scratch[run.k])}</p></details>` : "";
  show(`${stageTop(run, st)}${run.over ? `<p class="draw-tag">${clock(run.over)} over time</p>` : ""}${pad}${checksHtml(st.check)}
    <div class="model"><p class="zone-title">SAMPLE ANSWER</p>${bulletsHtml(st.sample)}${st.tree ? `<p class="qmeta">SOLUTION</p>${treeHtml(st.tree)}` : ""}</div>
    <button class="primary" data-go="stage-next">${last ? "Finish" : `Next stage`}</button>`);
}
function stageNext() {
  if (screen !== "stagecheck") return;
  const run = state.run, st = run.stages[run.k], ticks = readTicks(), hit = ticks.filter(Boolean).length;
  run.results.push({ area: st.area, label: st.label, hit, total: ticks.length, over: run.over, missed: st.check.filter((_, k) => !ticks[k]) });
  sfx(hit * 5 >= ticks.length * 4 ? "blub" : "small"); // practice: stages don't move depth
  run.k++; run.reveal = false; run.over = 0;
  if (run.k < run.stages.length) return renderStage();
  finishRun();
}
function finishRun() {
  const run = state.run; state.run = null;
  if (run.type === "set") {
    const sc = scoreRun(run.results), sec = SEC[run.sec], rec = recordSetItem(state, sec, run.lvl, run.i, sc.passed);
    effects(rec); sfx(sc.passed ? "krillion" : "surface"); if (rec.treasure) treasureSound();
    const found = rec.treasure ? `<div class="treasure-found">${treasureSvg(rec.treasure.sprite, rec.treasure.tier, 9)}<p class="zone-title">TREASURE FOUND</p><p>${esc(rec.treasure.name)}</p></div>` : "";
    const nextI = sec.levels[run.lvl].items.findIndex((_, i) => !state.sets[levelKey(sec.id, run.lvl)]?.[i]);
    screen = "end";
    show(`<h2 class="big">${sc.passed ? "PASSED" : "NOT YET"}</h2><p class="score">${sc.hit}/${sc.total} points (${pct(sc.pct)})</p>
      <p>Level ${run.lvl + 1}: ${rec.done}/${rec.total} passed.</p>${rec.delta ? `<p class="done">Sank ${rec.delta} m.</p>` : ""}${found}${banners(rec)}
      ${rec.unlocked != null ? `<p class="done">Level ${rec.unlocked + 1} open</p>` : ""}${runTable(run.results)}
      ${nextI >= 0 ? `<button class="primary" data-set="${sec.id}:${run.lvl}:${nextI}">${esc(sec.id === "cases" ? sec.levels[run.lvl].items[nextI].title : `Sizing #${nextI + 1}`)}</button>` : ""}
      <button class="quiet" data-set="${sec.id}:${run.lvl}:${run.i}">Retry</button><button class="quiet" data-sec="${sec.id}" aria-label="Section page">Back</button>`);
    return;
  }
  const sum = mockSummary(run.results);
  state.mocks = [{ club: run.club, date: dayKey(), pct: sum.pct, needsWork: sum.needsWork.map(a => a.area) }, ...(state.mocks || [])].slice(0, 20);
  sfx("krillion"); screen = "end";
  show(`<h2 class="big">${esc(run.title.toUpperCase())}</h2><p class="score">${sum.hit}/${sum.total} points (${pct(sum.pct)})</p>
    <p class="qmeta">BY AREA</p>${areaTable(sum.areas)}
    ${sum.needsWork.length ? `<p class="qmeta">NEEDS WORK</p><ul class="missed">${sum.needsWork.map(a => `<li><p><b>${esc(a.area)}</b>: ${pct(a.pct)}${a.over > 15 ? `, ${clock(a.over)} over time` : ""}</p>${a.missed.length ? `<p class="explain">Missed: ${a.missed.map(esc).join("; ")}</p>` : ""}</li>`).join("")}</ul>` : `<p class="done">All areas ≥ ${pct(RUN_PASS)}</p>`}
    <button class="primary" data-mock="${run.club}">Again</button><button class="quiet" data-go="clubs">Clubs</button>`);
}
const runTable = results => `<table class="qtable mock-table"><tr><th>Stage</th><th>Points</th><th>Over</th></tr>${results.map(r => `<tr><td>${esc(r.label)}</td><td>${r.hit}/${r.total}</td><td>${r.over ? clock(r.over) : "–"}</td></tr>`).join("")}</table>`;
const areaTable = areas => `<table class="qtable mock-table"><tr><th>Area</th><th>Points</th><th>Score</th><th>Over</th></tr>${areas.map(a => `<tr class="${a.pct < RUN_PASS ? "weak" : ""}"><td>${esc(a.area)}</td><td>${a.hit}/${a.total}</td><td>${pct(a.pct)}</td><td>${a.over ? clock(a.over) : "–"}</td></tr>`).join("")}</table>`;

// ---------- club mode ----------
const clubRows = () => CLUBS.map(c => { const last = (state.mocks || []).find(m => m.club === c.id);
  return `<li><button class="week club" data-mock="${c.id}"><span class="wt club-name">${esc(c.name)}</span><span class="ws">${last ? pct(last.pct) : I.play}</span></button></li>`; }).join("");
function renderClubs() { state.clubMode = true; renderHome(); }

// ---------- fit tools: Tell me about yourself, Why this club ----------
function startPractice(p) { practice = p; renderPractice(); }
function renderPractice() {
  const p = practice; screen = "practice";
  show(`<p class="qmeta">${esc(p.meta)}</p><h2 class="qtext">${esc(p.q)}</h2>${p.intro || ""}${timerHtml(p.secs)}${p.notes || ""}
    <button class="primary" data-go="practice-check">Done</button><button class="quiet" data-go="${p.back}">Back</button>`);
}
function renderPracticeCheck() {
  const p = practice; screen = "practicecheck";
  p.over = overtime();
  show(`<p class="qmeta">${esc(p.meta)}</p><h2 class="qtext">${esc(p.q)}</h2>${p.over ? `<p class="draw-tag">${clock(p.over)} over time</p>` : ""}
    ${checksHtml(p.check)}${p.sample ? `<div class="model"><p class="zone-title">STRONG ANSWER</p>${bulletsHtml(p.sample)}</div>` : ""}
    <button class="primary" data-go="practice-submit">Save</button>`);
}
function submitPractice() {
  const p = practice, ticks = readTicks(), hit = ticks.filter(Boolean).length;
  const log = state.practice || (state.practice = {}), prev = log[p.key] || { best: 0, n: 0 };
  log[p.key] = { best: Math.max(prev.best, hit), last: hit, total: ticks.length, n: prev.n + 1, over: p.over, date: dayKey() };
  sfx(hit === ticks.length ? "krillion" : "small");
  screen = "practicedone";
  const missed = p.check.filter((_, k) => !ticks[k]);
  show(`<h2 class="big">${hit}/${ticks.length}</h2><p class="score">${esc(p.q)}</p>
    <p>${hit === ticks.length && !p.over ? `${hit}/${ticks.length} · on time` : missed.length ? "Missed:" : `${hit}/${ticks.length} · ${clock(p.over)} over`}</p>
    ${missed.length ? `<ul class="missed">${missed.map(m => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}
    <p class="explain">×${log[p.key].n} · best ${log[p.key].best}/${ticks.length}</p>
    <button class="primary" data-go="practice-again">Practise again</button><button class="quiet" data-go="${p.back}">Back</button>`);
}
function renderTmay() {
  screen = "tool";
  const log = state.practice?.tmay;
  show(`<p class="qmeta">FIT</p><h2 class="big">${esc(TMAY.title)}</h2><p>${esc(TMAY.blurb)}</p>
    <dl class="outline">${TMAY.outline.map(([h, t]) => `<dt>${esc(h)}</dt><dd>${esc(t)}</dd>`).join("")}</dl>
    <ul class="missed explain">${TMAY.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
    ${notesBox("MY BULLET NOTES (saved)", 'data-note="tmay"', state.notes.tmay, 6, "Present: …\nPast: …\nFuture: …\nEnding line: …")}
    ${log ? `<p class="explain">×${log.n} · last ${log.last}/${log.total} · best ${log.best}/${log.total}</p>` : ""}
    <button class="primary" data-go="tmay-go">Practise</button><button class="quiet" data-go="home" aria-label="All sections">Home</button>`);
}
function practiseTmay() {
  startPractice({ key: "tmay", meta: "TELL ME ABOUT YOURSELF", q: TMAY.q, secs: TMAY.secs, check: TMAY.k, sample: TMAY.outline.map(([h, t]) => `${h}: ${t}`).join(" "), back: "tmay",
    notes: state.notes.tmay ? `<details class="rules"><summary>Notes</summary><p class="explain pre">${esc(state.notes.tmay)}</p></details>` : "" });
}
function renderWhyClubs() {
  screen = "tool";
  show(`<p class="qmeta">FIT</p><h2 class="big">${esc(WHY.title)}</h2><p>${esc(WHY.blurb)}</p>
    <ul class="weeks">${CLUBS.map(c => { const n = WHY.fields.filter(([f]) => clubNotes(c.id)[f]).length;
      return `<li><button class="week" data-club="${c.id}"><span class="wk">${esc(c.name)}</span><span class="wt">${esc(c.kind)}</span><span class="ws">${n ? `${n}/${WHY.fields.length} notes` : I.play}</span></button></li>`; }).join("")}</ul>
    <button class="quiet" data-go="home" aria-label="All sections">Home</button>`);
}
function renderWhyClub(id) {
  screen = "tool";
  const c = CLUBS.find(x => x.id === id), notes = clubNotes(id);
  show(`<p class="qmeta">WHY THIS CLUB?</p><h2 class="big">${esc(c.name)}</h2>
    ${WHY.questions.map(q => `<button class="quiet" data-whyq="${id}:${q.key}" aria-label="Practise: ${esc(q.q(c))}">${esc(q.q(c))}</button>`).join("")}
    <p class="qmeta">NOTES</p>
    ${WHY.fields.map(([f, label]) => notesBox(label, `data-club-field="${id}:${f}"`, notes[f], 3)).join("")}
    <button class="quiet" data-go="why">All clubs</button>`);
}
function practiseWhy(id, key) {
  const c = CLUBS.find(x => x.id === id), q = WHY.questions.find(x => x.key === key);
  const saved = WHY.fields.filter(([f]) => clubNotes(id)[f]).map(([f, label]) => `<p class="qmeta">${esc(label.toUpperCase())}</p><p class="explain pre">${esc(clubNotes(id)[f])}</p>`).join("");
  startPractice({ key: `why-${id}-${key}`, meta: `WHY THIS CLUB · ${c.name.toUpperCase()}`, q: q.q(c), secs: WHY.secs, check: q.k, back: `club:${id}`,
    notes: saved ? `<details class="rules"><summary>Notes</summary>${saved}</details>` : "" });
}

// ---------- resume / start fresh ----------
function resume() {
  const r = state.round;
  if (r) {
    if (r.answers.length <= r.i) return renderQuestion();
    const v = viewItem(SECTIONS, r), a = r.answers[r.i];
    if (r.twin && r.twin.i === r.i) { const tv = viewTwin(SECTIONS, r); return renderTwinFeedback({ view: tv, grade: r.twin.grade, delta: 0 }); }
    if (v.kind === "say") return renderSayResult({ view: v, grade: a.grade, delta: a.delta, combo: a.combo }, a.ticks);
    return renderFeedback({ view: v, grade: a.grade, delta: a.delta, combo: a.combo, bossBeaten: a.boss }, true);
  }
  if (state.run) return renderStage();
  renderHome();
}
function restart(key) {
  const [kind, a, b, c] = key.split(":");
  if (kind === "level") return beginLevel(a, Number(b));
  if (kind === "set") return startSet(a, Number(b), Number(c));
  if (kind === "mock") return startMock(a);
}

// ---------- input ----------
addEventListener("click", e => {
  const b = e.target.closest?.("button"); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.choice != null || d.tq != null || d.twin != null || d.lmc != null || d.level != null || d.skin || d.t || d.go === "daily" || d.hud === "mute" || d.hud === "club" || d.hud === "tread") return;
  sfx("tap");
}, true);
card.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  sound.init();
  const d = b.dataset;
  if (d.choice != null) return answer(Number(d.choice));
  if (d.twin != null) return answerTwinChoice(Number(d.twin));
  if (d.t) return toggleTimer();
  if (d.level) { const [id, l] = d.level.split(":"); return playLevel(id, Number(l)); }
  if (d.lmc != null) return answerLearnMC(Number(d.lmc));
  if (d.learn) { const [id, k] = d.learn.split(":"); return renderLearn(id, Number(k)); }
  if (d.review) return practiseMisses(d.review);
  if (d.sec) return renderSection(d.sec);
  if (d.set) { const [id, l, i] = d.set.split(":"); return startSet(id, Number(l), Number(i)); }
  if (d.mock) return startMock(d.mock);
  if (d.club) return renderWhyClub(d.club);
  if (d.whyq) { const [id, key] = d.whyq.split(":"); return practiseWhy(id, key); }
  if (d.skin) { state.skin = sea.skin = d.skin; sfx("blub"); return renderHome(); }
  if (d.tq != null) return answerTreadChoice(Number(d.tq));
  if (d.mic) return toggleDictation(b);
  if (d.tread) return openTread(d.tread);
  const go = d.go;
  if (go === "next") next();
  else if (go === "home") renderHome();
  else if (go === "tread-next") { treadNext(state, SECTIONS); renderTread(); }
  else if (go === "tread-resume") renderTread();
  else if (go === "resume") resume();
  else if (go === "fresh") { const cur = inProgress(); if (cur?.fresh) restart(cur.fresh); }
  else if (go === "daily") { try { state.run = null; startDaily(state, SECTIONS); sfx("begin"); renderQuestion(); } catch { renderHome(); } }
  else if (go === "clubs") renderClubs();
  else if (go === "misses") renderMisses();
  else if (go === "recall-check") recallCheck(false);
  else if (go === "recall-skip") recallCheck(true);
  else if (go === "learn-check") renderLearnCheck();
  else if (go === "learn-submit") submitLearn();
  else if (go === "learn-mc-next") learnMCNext();
  else if (go?.startsWith("learn-skip:")) { const id = go.slice(11); learned(id).seen = true; beginLevel(id, 0); }
  else if (go === "twin") renderTwin();
  else if (go === "reveal-why") renderFeedback(lastRes, true);
  else if (go === "say-reveal") renderSayCheck();
  else if (go === "say-submit") submitSay();
  else if (go === "retry") renderSay(lastRes.view, true);
  else if (go === "stage-reveal") { state.run.over = overtime(); state.run.reveal = true; renderStageCheck(); }
  else if (go === "stage-next") stageNext();
  else if (go === "tmay") renderTmay();
  else if (go === "tmay-go") practiseTmay();
  else if (go === "why") renderWhyClubs();
  else if (go?.startsWith("club:")) renderWhyClub(go.slice(5));
  else if (go === "practice-check") renderPracticeCheck();
  else if (go === "practice-submit") submitPractice();
  else if (go === "practice-again") renderPractice();
  else if (go === "reset") {
    // Two taps instead of confirm(), which sandboxed frames refuse.
    if (d.armed) { state = clearState(store); sea.setDepth(0); renderHome(); }
    else { d.armed = "1"; b.textContent = "Tap again: erase all"; }
  }
});
// Notes, stories and scratchpads save as you type.
card.addEventListener("input", e => {
  const t = e.target, d = t.dataset;
  if (t.matches("textarea.pad")) grow(t);
  if (d.note === "tmay") state.notes.tmay = t.value;
  else if (d.story) state.notes.story[d.story] = t.value;
  else if (d.clubField) { const [id, f] = d.clubField.split(":"); state.notes.club[id] = { ...clubNotes(id), [f]: t.value }; }
  else if (d.scratch != null && state.run) state.run.scratch[state.run.k] = t.value;
  else return;
  persist();
});
// The HUD stays transparent over the sky and turns solid once the card scrolls under it.
const hudSolid = () => hud.classList.toggle("solid", card.getBoundingClientRect().top < hud.offsetHeight + 12);
addEventListener("scroll", hudSolid, { passive: true }); addEventListener("resize", hudSolid);
hud.addEventListener("click", e => {
  const b = e.target.closest("button[data-hud]"); if (!b) return;
  if (b.dataset.hud === "home") renderHome();
  else if (b.dataset.hud === "club") { state.clubMode = !state.clubMode; sfx("blub"); renderHome(); }
  else if (b.dataset.hud === "tread") { state.tread = { ...(state.tread || {}), on: !treadOn() }; sfx("blub"); renderHome(); }
  else { muted = !muted; sound.mute(muted); try { store?.setItem("kc-muted", muted ? "1" : "0"); } catch { /* storage blocked */ } if (!muted) sfx("blub"); setHud(); }
});
addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.matches?.("[data-recall]")) { e.preventDefault(); return recallCheck(false); }
  if (document.getElementById("splash")) return; // the start screen handles its own keys
  if (e.key === "Escape" && e.target.closest?.("input,textarea")) return e.target.blur();
  if (e.target.closest && e.target.closest("input,textarea")) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "Escape") { // back: the card's own Back/Home button, else the top-bar Home
    const b = [...card.querySelectorAll("button.quiet")].find(x => /^(Back|Home|Clubs)$/.test(x.textContent.trim())) || (screen !== "home" && hud.querySelector('[data-hud="home"]'));
    if (b) { e.preventDefault(); b.click(); }
    return;
  }
  if (e.key === " " && !e.target.closest?.("button,summary,label")) { const t = card.querySelector(".timer .t-go"); if (t) { e.preventDefault(); t.click(); return; } }
  if (e.key === "Enter" && !e.target.closest?.("button,summary,a") && ["saycheck", "stagecheck", "learncheck", "practicecheck"].includes(screen)) {
    const b = card.querySelector('button.primary[data-go="say-submit"], button.primary[data-go="stage-next"], button.primary[data-go="learn-submit"], button.primary[data-go="practice-submit"]');
    if (b) { e.preventDefault(); b.click(); return; }
  }
  const k = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
  if (e.key.length === 1 && k >= 0 && screen === "q") answer(k);
  else if (e.key.length === 1 && k >= 0 && screen === "twin") answerTwinChoice(k);
  else if (e.key.length === 1 && k >= 0 && screen === "learnmc") answerLearnMC(k);
  else if (e.key.length === 1 && k >= 0 && screen === "treadq") answerTreadChoice(k);
  else if ((e.key === "Enter" || e.key === " ") && (screen === "tread" || screen === "treadfb")) { e.preventDefault(); treadNext(state, SECTIONS); renderTread(); }
  else if (e.key === "Enter" && screen === "learnmcfb") { e.preventDefault(); learnMCNext(); }
  else if (e.key === "Enter" && (screen === "fb" || screen === "twinfb") && !card.querySelector(".why-box textarea")) { e.preventDefault(); next(); }
});

renderHome();

// Loading screen: the game's sky and water, drawn with the same code as the Sea. The krill perches on the
// logo box; START drops it into the water (splash), it dips, bobs back up, then sinks deeper. The hand-off
// gives the Sea that last depth, and the Sea's own easing floats the krill back to the saved depth.
const splash = document.getElementById("splash");
// Password gate on the splash. Only a SHA-256 hash is kept here; this is a static site, so it keeps out casual visitors only.
const GATE_HASH = "88b81b6f96fdc7df2338d86dd038967fc14aa8abbaa9e287f8369f2c737c1d0f", GATE_KEY = "krillcomm-ib-gate";
const gateOpen = () => { try { return localStorage.getItem(GATE_KEY) === GATE_HASH; } catch { return false; } };
function sha256Hex(str) { // small fallback for pages without crypto.subtle (plain http on a LAN address)
  const K = [], H = [], b = new TextEncoder().encode(str), w = new Uint32Array(64);
  for (let n = 2, c = 0; c < 64; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) { if (c < 8) H[c] = (Math.pow(n, 1 / 2) % 1) * 2 ** 32 | 0; K[c++] = (Math.pow(n, 1 / 3) % 1) * 2 ** 32 | 0; } }
  const len = ((b.length + 9 + 63) >> 6) << 6, m = new Uint8Array(len); m.set(b); m[b.length] = 0x80;
  new DataView(m.buffer).setUint32(len - 4, b.length * 8);
  const r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < len; o += 64) {
    for (let i = 0; i < 64; i++) w[i] = i < 16 ? new DataView(m.buffer).getUint32(o + i * 4) : (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10)) + w[i - 7] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 16];
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i] | 0, t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c)) | 0;
      h = g; g = f; f = e; e = d + t1 | 0; d = c; c = bb; bb = a; a = t1 + t2 | 0;
    }
    [a, bb, c, d, e, f, g, h].forEach((v, i) => { H[i] = H[i] + v | 0; });
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, "0")).join("");
}
async function gateHash(str) {
  if (globalThis.crypto?.subtle) return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)))].map(x => x.toString(16).padStart(2, "0")).join("");
  return sha256Hex(str);
}
if (splash) {
  if (/[?&]test\b/.test(location.search) && gateOpen()) splash.remove();
  else {
    const cv = splash.querySelector(".sp-canvas"), ctx = cv.getContext("2d"), box = splash.querySelector(".sp-card");
    let w = 0, h = 0, t = 0, last = 0, phase = "perch", t0 = 0, from = {}, done = false;
    const clouds = Array.from({ length: 7 }, (_, k) => ({ x: Math.random(), y: 0.06 + k * 0.1 + Math.random() * 0.04, s: 0.7 + Math.random() * 0.9, v: 6 + Math.random() * 8 }));
    let drops = [], ripples = [], bubbles = [];
    const seaH = () => innerWidth <= 600 ? Math.max(112, h * 0.14) : h * 0.08;
    const size = () => Math.round(Math.min(120, Math.max(84, w * 0.09)));
    const sc = { surf: 0, ky: 0, tilt: 0 };
    const perchY = () => box.offsetTop - size() * 0.38;
    const resize = () => {
      const dpr = Math.min(PHONE ? 1.5 : 2, devicePixelRatio || 1); w = innerWidth; h = innerHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
      if (phase === "perch") { sc.surf = h - seaH(); sc.ky = perchY(); }
    };
    resize(); addEventListener("resize", resize);
    const ease = x => x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2, out = x => 1 - (1 - x) ** 3;
    const ppm = () => h / 320, subY = () => krillY(w, h);
    const endDepth = () => state.depth + 60; // metres: a little deeper than the saved depth
    const splashAt = (x, y) => {
      sfx("splash");
      for (let k = 0; k < 26; k++) drops.push({ x: x + (Math.random() - 0.5) * 40, y, vx: (Math.random() - 0.5) * 260, vy: -160 - Math.random() * 260, s: Math.random() < 0.3 ? 4 : 3 });
      ripples.push({ x, r: 8, a: 1 }, { x, r: 2, a: 0.8, delay: 0.15 });
    };
    const draw = dt => {
      const surf = sc.surf, P = ppm();
      // sky + clouds (Sea.draw)
      if (surf > 0) {
        const sky = ctx.createLinearGradient(0, 0, 0, surf); sky.addColorStop(0, "#93d5e6"); sky.addColorStop(1, "#dbf0f1");
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, surf);
        ctx.fillStyle = "#ffffffcc";
        for (const c of clouds) {
          c.x += c.v * dt / w; if (c.x > 1.15) c.x = -0.15;
          const x = Math.round(c.x * (w + 120) - 60), y = Math.round(c.y * surf), s = c.s;
          ctx.fillRect(x, y, 60 * s, 12 * s); ctx.fillRect(x + 12 * s, y - 10 * s, 34 * s, 10 * s);
        }
      }
      // water (Sea.draw: depth-coloured gradient, light rays, pixel wave)
      const top = Math.max(0, surf);
      const g = ctx.createLinearGradient(0, top, 0, h);
      g.addColorStop(0, rgb(seaColor(Math.max(0, (top - surf) / P)))); g.addColorStop(1, rgb(seaColor(Math.max(0, (h - surf) / P))));
      ctx.fillStyle = g; ctx.fillRect(0, top, w, h - top);
      ctx.globalAlpha = 0.08; ctx.fillStyle = "#ffffff";
      for (let k = 0; k < 5; k++) {
        const x = (k + 0.5) * w / 5 + Math.sin(t * 0.4 + k) * 20;
        ctx.beginPath(); ctx.moveTo(x - 14, top); ctx.lineTo(x + 14, top); ctx.lineTo(x + 70, h); ctx.lineTo(x - 30, h); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // bubbles trail the sinking krill
      ctx.strokeStyle = "#e8f1ff";
      bubbles = bubbles.filter(b => { b.y -= 40 * dt; b.x += Math.sin(t * 3 + b.r) * 0.3; b.a -= dt * 0.6; if (b.a <= 0 || b.y < surf) return false; ctx.globalAlpha = b.a * 0.7; ctx.strokeRect(Math.round(b.x), Math.round(b.y), b.r * 2, b.r * 2); return true; });
      ctx.globalAlpha = 1;
      // krill (drawn before the wave so it sits "in" the water line)
      const S = size(), img = SKIN_IMG[state.skin] || SKIN_IMG.red, bob = phase === "perch" ? Math.sin(t * 1.6) * 3 : 0;
      if (skinReady(img)) {
        ctx.save(); ctx.translate(Math.round(w / 2), Math.round(sc.ky + bob)); ctx.rotate(sc.tilt + (phase === "perch" ? Math.sin(t * 1.2) * 0.05 : 0));
        const squash = 1 + Math.sin(t * 6) * 0.03; ctx.drawImage(img, -S / 2, -S / 2 * squash, S, S * squash); ctx.restore();
      }
      ctx.fillStyle = "#4fa6c8";
      for (let x = 0; x < w; x += 8) ctx.fillRect(x, surf - 2 + Math.round(Math.sin(x / 30 + t * 2) * 2), 8, 4);
      // ripples and droplets from the landing
      ripples = ripples.filter(r => {
        if (r.delay > 0) { r.delay -= dt; return true; }
        r.r += 140 * dt; r.a -= dt * 1.1; if (r.a <= 0) return false;
        ctx.globalAlpha = r.a; ctx.strokeStyle = "#dbf0f1"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(r.x, surf, r.r, r.r * 0.22, 0, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; return true;
      });
      ctx.globalAlpha = 1; ctx.fillStyle = "#dbf0f1";
      drops = drops.filter(d => { d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > surf + 4) return false; ctx.fillRect(Math.round(d.x), Math.round(d.y), d.s, d.s); return true; });
    };
    const step = () => {
      const k = t - t0;
      if (phase === "fall") {
        const f = Math.min(1, k / 0.55); sc.ky = from.ky + (sc.surf - from.ky) * f * f; sc.tilt = 0.35 * f;
        if (f >= 1) { phase = "dip"; t0 = t; from = { ky: sc.ky }; splashAt(w / 2, sc.surf); }
      } else if (phase === "dip") {
        const f = Math.min(1, k / 0.45); sc.ky = from.ky + h * 0.13 * out(f); sc.tilt = 0.35 * (1 - f);
        if (Math.random() < 0.5) bubbles.push({ x: w / 2 - 20 + Math.random() * 40, y: sc.ky, r: 1 + Math.random() * 3, a: 1 });
        if (f >= 1) { phase = "buoy"; t0 = t; from = { ky: sc.ky }; }
      } else if (phase === "buoy") {
        const f = Math.min(1, k / 0.6); sc.ky = from.ky - h * 0.07 * ease(f); sc.tilt = -0.12 * Math.sin(f * Math.PI);
        if (f >= 1) { phase = "sink"; t0 = t; from = { ky: sc.ky, surf: sc.surf }; sfx("blub"); }
      } else if (phase === "sink") {
        const f = Math.min(1, k / 1.6), e = ease(f), Y = subY(), endSurf = Y - endDepth() * ppm();
        sc.ky = from.ky + (Y - from.ky) * e; sc.surf = from.surf + (endSurf - from.surf) * e; sc.tilt = 0.2 * Math.sin(f * Math.PI);
        if (Math.random() < 0.35) bubbles.push({ x: w / 2 - 26 + Math.random() * 6, y: sc.ky + 4, r: 1 + Math.random() * 3, a: 1 });
        if (f >= 1 && !done) {
          done = true;
          sea.depth = endDepth(); sea.target = state.depth; // the Sea floats the krill back up from here
          splash.classList.add("gone"); setTimeout(() => splash.remove(), 520);
        }
      }
    };
    const loop = now => {
      if (!splash.isConnected) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; t += dt;
      step(); draw(dt); requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    const go = splash.querySelector(".sp-start"), gate = splash.querySelector(".sp-gate"), pass = splash.querySelector(".sp-pass"), err = splash.querySelector(".sp-err"), eye = splash.querySelector(".sp-eye");
    let started = false;
    const start = () => {
      if (started) return; started = true;
      splash.classList.add("sinking");
      if (sea.reduced) { splash.classList.add("gone"); setTimeout(() => splash.remove(), 520); return; }
      phase = "fall"; t0 = t; from = { ky: sc.ky };
    };
    const open = gateOpen();
    go.hidden = !open; gate.hidden = open;
    setTimeout(() => { splash.classList.add("ready"); if (!open) pass.focus(); }, sea.reduced ? 0 : 1100);
    go.addEventListener("click", start, { once: true });
    const setEye = show => { pass.type = show ? "text" : "password"; eye.innerHTML = show ? I.eyeoff : I.eye; eye.setAttribute("aria-pressed", show); eye.setAttribute("aria-label", show ? "Hide password" : "Show password"); };
    setEye(false);
    eye.addEventListener("click", () => { setEye(pass.type === "password"); pass.focus(); });
    gate.addEventListener("submit", async e => {
      e.preventDefault();
      if (!pass.value.trim()) return pass.focus();
      if ((await gateHash(pass.value.trim())) === GATE_HASH) { try { localStorage.setItem(GATE_KEY, GATE_HASH); } catch {} pass.blur(); return start(); }
      err.hidden = false; pass.setAttribute("aria-invalid", "true"); pass.focus(); // keep what was typed so it can be fixed
    });
    pass.addEventListener("input", () => { err.hidden = true; pass.removeAttribute("aria-invalid"); });
    // Keep the card in the part of the screen the phone keyboard leaves visible (iOS does not resize the page).
    const vv = window.visualViewport;
    if (vv && !open) {
      const fit = () => { if (!splash.isConnected) return; const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop); splash.style.setProperty("--kb", kb > 80 ? kb + "px" : "0px"); splash.style.setProperty("--vt", kb > 80 ? vv.offsetTop + "px" : "0px"); splash.classList.toggle("kb-open", kb > 80); };
      vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit);
    }
  }
}

if (/[?&]test\b/.test(location.search)) {
  window.__krillComm = { get state() { return state; }, sections: SECTIONS, get screen() { return screen; }, home: renderHome, view: () => state.round && viewItem(SECTIONS, state.round) };
}
