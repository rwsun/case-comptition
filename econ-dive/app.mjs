import { WEEKS } from "./questions.mjs";
import { renderGraph } from "./graphs.mjs";
import { Sound } from "./sound.mjs";
import { loadState, saveState, clearState, startRound, viewQuestion, gradeChoice, answerCurrent, advance, finishRound, DEPTH_STEP, COMBO, ZONES, BOSS_BONUS, TREASURES, SKINS, skinUnlocked, startDaily, dailyStreak, dayKey, DAILY_SIZE } from "./logic.mjs";
import { inject } from "@vercel/analytics";

inject();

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
    const { ctx, w, h } = this, ppm = h / 320, subY = Math.max(110, h * 0.2), cam = this.depth;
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
const weekLabel = w => w.label || (w.id === 19 ? "LECTURE 19" : `WEEK ${w.id}`);
let screen = "home", lastResult = null, lastSummary = null;

function currentWeekIndex() {
  const k = WEEKS.findIndex(w => !state.cleared[w.id]);
  return k < 0 ? 0 : k;
}

const muteIcon = () => `<button class="hud-btn" data-hud="mute" aria-label="${muted ? "Turn sound on" : "Turn sound off"}" aria-pressed="${muted}">${muted ? "♪×" : "♪"}</button>`;
const nmBtn = () => screen !== "home" ? "" : `<button class="hud-btn nm-btn ${state.nomath ? "on" : ""}" data-hud="nomath" aria-pressed="${!!state.nomath}" aria-label="Treadmill mode: no math" data-tip="No math!"><span class="nm-switch" aria-hidden="true"></span>TREADMILL</button>`;
const homeBtn = () => screen === "home" ? "" : `<button class="hud-btn" data-hud="home" aria-label="Back to the main screen">⌂<span class="hb-label"> Home</span></button>`;

function setHud() {
  const r = state.round;
  if (r && (screen === "q" || screen === "fb")) {
    const w = WEEKS[r.week];
    const title = r.daily ? `<b>DAILY DIVE</b><span>${dailyStreak(state) ? `${dailyStreak(state)}-day streak, ` : ""}${r.daily}</span>` : `<b>${weekLabel(w)}</b><span>${r.nomath ? "no math, " : ""}${escapeHtml(w.title)}${r.attempt > 1 ? `, try ${r.attempt}` : ""}</span>`;
    hud.innerHTML = `<div class="hud-tools">${homeBtn()}${muteIcon()}</div><div class="hud-week">${title}</div>
      <div class="hud-q"><b>Q ${Math.min(r.i + 1, r.items.length)}/${r.items.length}</b><span>${r.answers.filter(a => a.grade === "correct").length} right${state.combo >= 2 ? ` <i class="combo">×${state.combo}</i>` : ""}</span></div>
      <div class="hud-depth"><b>${metres(state.depth)}</b><span>depth</span></div>`;
  } else {
    hud.innerHTML = `<div class="hud-tools">${homeBtn()}${muteIcon()}${nmBtn()}</div><div class="hud-week"></div>
      <div class="hud-depth"><b>${metres(state.depth)}</b><span>best ${metres(state.best)}</span></div>`;
  }
}

function show(html, cls = "") { card.className = cls; document.body.classList.toggle("nomath", !!state.nomath); card.innerHTML = html; card.classList.toggle("quiz", !!card.querySelector(".options")); scrollTo(0, 0); setHud(); persist(); hudSolid(); }

function renderHome() {
  screen = "home";
  const cur = currentWeekIndex(), r = state.round;
  const resume = r ? `<button class="primary" data-go="resume">Resume ${r.daily ? "DAILY DIVE" : weekLabel(WEEKS[r.week])}, question ${Math.min(r.i + 1, r.items.length)} of ${r.items.length} ▼</button>` : "";
  const today = dayKey(), streak = dailyStreak(state, today), doneToday = state.daily?.last === today;
  const daily = doneToday
    ? `<div class="daily done-today">${creatureSvg("sun", 4)}<span class="daily-title">DAILY DIVE</span><span class="daily-meta">done, ${streak}-day streak</span></div>`
    : `<button class="daily" data-go="daily">${creatureSvg("sun", 4)}<span class="daily-title">DAILY DIVE</span><span class="daily-meta">${streak ? `${streak}-day streak` : `${DAILY_SIZE} mixed`}</span></button>`;
  const skinPick = SKINS.map(k => {
    const open = skinUnlocked(state, k.id);
    return `<button class="skin ${state.skin === k.id ? "on" : ""} skin-${k.id}" data-skin="${k.id}" ${open ? "" : "disabled"} aria-pressed="${state.skin === k.id}">
      <img src="${SKIN_SRC[k.id === "glow" ? "red" : k.id]}" alt="" width="48" height="48"><b>${open ? escapeHtml(k.name) : "???"}</b><span>${open ? (state.skin === k.id ? "wearing" : "wear") : `reach ${metres(k.m)}`}</span></button>`;
  }).join("");
  const treasures = WEEKS.map(w => { const t = TREASURES[w.id], got = state.treasure[w.id];
    return `<li class="${got ? "got" : ""}" title="${got ? escapeHtml(t.name) : `Perfect round on ${weekLabel(w)}`}">${creatureSvg(t.sprite, 4)}<span>${got ? escapeHtml(t.name) : weekLabel(w)}</span></li>`; }).join("");
  const allDone = WEEKS.every(w => state.cleared[w.id]);
  const start = allDone ? `<p class="done">All weeks cleared. Replay any week below.</p>` :
    `<button class="${r ? "quiet" : "primary"}" data-week="${cur}">${r ? "Start fresh: " : "Dive: "}${weekLabel(WEEKS[cur])}${state.nomath ? " · no math" : ""} ▼</button>`;
  show(`<h1 class="logo">KRILL<span>COMM</span></h1>
    <p class="tag">A Krillion study game for Queen's Commerce COMM 171, Lectures 1–19</p>
    ${resume}${start}${daily}
    <ul class="weeks">${WEEKS.map((w, k) => {
      const head = k === 0 ? `<li class="wk-head">BEFORE THE MIDTERM: MICRO</li>` : w.pre || !WEEKS[k - 1].pre ? "" : `<li class="wk-head">AFTER THE MIDTERM: TRADE AND MACRO</li>`;
      const done = state.cleared[w.id];
      return `${head}<li><button class="week ${done ? "cleared" : ""}" data-week="${k}"><span class="wk">${weekLabel(w)}</span><span class="wt">${escapeHtml(w.title)}</span><span class="ws">${state.nmCleared?.[w.id] ? `<i class="nm-mark" title="No-math round cleared">NM</i>` : ""}${done ? "✓" : "▶"}</span></button></li>`;
    }).join("")}</ul>
    <p class="qmeta">TREASURE ${Object.keys(TREASURES).filter(id => state.treasure[id]).length}/${WEEKS.length}: get 10/10 on a week to find its treasure</p>
    <ul class="treasure">${treasures}</ul>
    <p class="qmeta">KRILL COSTUMES: dive deeper to get more</p>
    <div class="skins">${skinPick}</div>
    <p class="qmeta">ZONES REACHED ${ZONES.filter(z => state.best >= z.m).length}/${ZONES.length}</p>
    <ul class="zones">${ZONES.map(z => state.best >= z.m ? `<li class="reached"><b>${escapeHtml(z.name)}</b><span>${metres(z.m)}</span></li>` : `<li><b>???</b><span>${metres(z.m)}</span></li>`).join("")}</ul>
    <button class="text-button" data-go="reset">Reset progress</button>`);
}

function begin(k) {
  startRound(state, WEEKS, k);
  sfx("begin");
  renderQuestion();
}

// The parts shared by the question and feedback screens: draw tag, question, table, question graph.
function questionBlock(v, withFigure = true) {
  const table = v.table ? `<table class="qtable">${v.table.map((row, i) => `<tr>${row.map(c => i ? `<td>${escapeHtml(c)}</td>` : `<th>${escapeHtml(c)}</th>`).join("")}</tr>`).join("")}</table>` : "";
  const fig = withFigure && v.qgraph ? `<figure class="qfig">${renderGraph(v.qgraph).svg}</figure>` : "";
  return `${v.boss ? `<p class="boss-tag">BOSS QUESTION: +${BOSS_BONUS} m if you get it right</p>` : ""}<p class="qmeta">${weekLabel(v.week)}, QUESTION ${v.number} OF ${v.total}</p>
    ${v.draw ? `<p class="draw-tag">${state.round?.nomath ? "Picture this graph in your head, then pick the answer." : "Draw this graph on paper first, then pick the answer."}</p>` : ""}
    <h2 class="qtext">${escapeHtml(v.text)}</h2>${table}${fig}`;
}

function renderQuestion() {
  screen = "q";
  const v = viewQuestion(WEEKS, state.round);
  show(`${questionBlock(v)}
    <div class="options">${v.options.map((o, k) => `<button class="option" data-choice="${k}"><span class="letter">${LETTERS[k]}</span><span>${escapeHtml(o)}</span></button>`).join("")}</div>`, v.boss ? "boss" : "");
  if (v.boss) { bossSound(); sea.spawn("squid"); }
}

function answer(k) {
  if (screen !== "q") return;
  const res = answerCurrent(state, WEEKS, k);
  sea.setDepth(state.depth); sea.pulse(res.grade);
  sfx(res.grade === "correct" ? "sink" : res.grade === "near" ? "small" : "miss");
  if (res.grade === "correct" && res.combo >= 2) comboSound(res.combo);
  for (const z of res.zones) { zoneSound(); sea.spawn(z.creature, true); }
  if (res.bossBeaten) sfx("big");
  if (res.skins.length) { state.skin = sea.skin = res.skins.at(-1).id; }
  renderFeedback(res);
}

function renderFeedback(res) {
  screen = "fb"; lastResult = res;
  const { view: v, grade, delta, combo = 0, lostCombo = 0, zones = [], skins = [], bossBeaten = false } = res;
  const chosen = state.round.answers[state.round.i].choice;
  const head = grade === "correct" ? `${bossBeaten ? "BOSS BEATEN" : "Correct"}. Sank ${delta} m${combo >= 2 ? ` <span class="combo">COMBO ×${combo}</span>` : ""}`
    : grade === "near" ? `Close${delta ? `. Rose ${-delta} m` : ""}` : `Wrong${delta ? `. Rose ${-delta} m` : ""}`;
  const comboNote = grade === "correct" && combo >= 2 && combo <= COMBO.cap ? `<p class="explain">Next right answer sinks ${Math.min(combo, COMBO.cap) * COMBO.step + DEPTH_STEP.correct} m.</p>`
    : lostCombo >= 3 ? `<p class="explain">Combo ×${lostCombo} lost. Get one right to start a new one.</p>` : "";
  const skinBanner = skins.map(k => `<div class="zone-banner"><img class="creature" src="${SKIN_SRC[k.id === "glow" ? "red" : k.id]}" alt="" width="64" height="64" style="${k.id === "glow" ? "filter:hue-rotate(180deg)" : ""}"><p class="zone-title">NEW COSTUME: ${escapeHtml(k.name.toUpperCase())}</p><p class="explain">Your krill is wearing it now. Switch costumes on the home screen.</p></div>`).join("");
  const zoneBanner = skinBanner + zones.map(z => `<div class="zone-banner">${creatureSvg(z.creature)}<p class="zone-title">NEW ZONE: ${escapeHtml(z.name.toUpperCase())}, ${metres(z.m)}</p><p class="explain">${escapeHtml(z.fact)}</p></div>`).join("");
  const graph = renderGraph(v.graph || v.qgraph);
  const last = state.round.i === state.round.items.length - 1;
  show(`${questionBlock(v, !v.graph)}
    <div class="options answered">${v.options.map((o, k) => `<div class="option ${k === v.correct ? "is-correct" : k === chosen ? `is-${grade}` : ""}"><span class="letter">${LETTERS[k]}</span><span>${escapeHtml(o)}</span></div>`).join("")}</div>
    ${zoneBanner}<div class="feedback ${grade}" role="status"><p class="verdict">${head}</p>${comboNote}
      <p class="answer">Answer: ${LETTERS[v.correct]}. ${escapeHtml(v.options[v.correct])}</p>
      <p class="explain">${escapeHtml(v.explanation)}</p>
      ${graph ? `<figure>${graph.svg}<figcaption class="explain">${escapeHtml(graph.caption)}</figcaption></figure>` : ""}</div>
    <button class="primary" data-go="next">${last ? "See round result ▼" : "Next question ▼"}</button>`, v.boss ? "boss" : "");
  const fb = card.querySelector(".zone-banner") || card.querySelector(".feedback");
  if (fb) scrollTo({ top: Math.max(0, fb.getBoundingClientRect().top + scrollY - 90), behavior: sea.reduced ? "auto" : "smooth" });
}

function next() {
  if (screen !== "fb") return;
  const done = advance(state);
  if (!done) return renderQuestion();
  lastSummary = finishRound(state, WEEKS);
  sfx(lastSummary.daily || lastSummary.passed ? "krillion" : "surface");
  if (lastSummary.treasure) treasureSound();
  renderRoundEnd(lastSummary);
}

function renderRoundEnd(s) {
  screen = "end";
  if (s.daily) {
    show(`<h2 class="big">DAILY DIVE ${s.score}/${s.total}</h2>
      <p class="score">${s.streak}-day streak</p>
      <p>${s.streak > 1 ? `That's ${s.streak} days in a row.` : "Day one of your streak."} Come back tomorrow for a new mix${s.bestStreak > s.streak ? ` (best streak: ${s.bestStreak} days)` : ""}.</p>
      ${s.missed.length ? `<p class="qmeta">REVIEW WHAT YOU MISSED</p><ul class="missed">${s.missed.map(v => `<li><p>${escapeHtml(v.text)}</p><p class="answer">${escapeHtml(v.options[v.correct])}</p><p class="explain">${escapeHtml(v.explanation)}</p></li>`).join("")}</ul>` : ""}
      <button class="primary" data-go="home">Back to the week map</button>`);
    return;
  }
  if (s.nomath) {
    const w = WEEKS[s.nextWeek], here = WEEKS[s.week];
    show(s.passed
      ? `<h2 class="big">CONCEPTS CLEARED</h2><p class="score">${s.score}/${s.total}</p>
        <p>Play a full round of ${weekLabel(here)} with Treadmill off to clear the week and find its treasure.</p>
        <button class="primary" data-week="${s.nextWeek}">Next: ${weekLabel(w)} · no math ▼</button>
        <button class="quiet" data-go="home">Week map</button>`
      : `<h2 class="big">${s.score}/${s.total}</h2>
        <p>Get 10/10 to mark the week NM. ${weekLabel(w)} repeats with different concept questions.</p>
        <p class="qmeta">REVIEW WHAT YOU MISSED</p>
        <ul class="missed">${s.missed.map(v => `<li><p>${escapeHtml(v.text)}</p><p class="answer">${escapeHtml(v.options[v.correct])}</p><p class="explain">${escapeHtml(v.explanation)}</p></li>`).join("")}</ul>
        <button class="primary" data-week="${s.nextWeek}">Retry ${weekLabel(w)} · no math ▼</button>
        <button class="quiet" data-go="home">Week map</button>`);
    return;
  }
  const found = s.treasure ? `<div class="treasure-found">${creatureSvg(s.treasure.sprite, 9)}<p class="zone-title">TREASURE FOUND</p><p>${escapeHtml(s.treasure.name)}</p><p class="explain">${Object.keys(state.treasure).length}/${WEEKS.length} treasures collected.</p></div>` : "";
  const w = WEEKS[s.nextWeek], prevWeek = s.passed ? WEEKS[Math.max(0, s.nextWeek - (s.finished ? 0 : 1))] : w;
  if (s.finished) {
    show(`<h2 class="big">DIVE COMPLETE</h2><p class="score">10/10 on the final mix</p>${found}
      <p>You cleared every week. Final depth: <b>${metres(state.depth)}</b> (best ${metres(state.best)}).</p>
      <button class="primary" data-go="home">Back to the week map</button>`);
    return;
  }
  if (s.passed) {
    show(`<h2 class="big">${weekLabel(prevWeek)} CLEARED</h2><p class="score">${s.score}/${s.total}</p>${found}
      <p>Next: ${weekLabel(w)}, ${escapeHtml(w.title)}.</p>
      <button class="primary" data-week="${s.nextWeek}">Dive into ${weekLabel(w)} ▼</button>
      <button class="quiet" data-go="home">Week map</button>`);
  } else {
    show(`<h2 class="big">${s.score}/${s.total}</h2>
      <p>You need 10/10 to clear ${weekLabel(w)}. Retry it with different questions on the same concepts, or pick any other week.</p>
      <p class="qmeta">REVIEW WHAT YOU MISSED</p>
      <ul class="missed">${s.missed.map(v => `<li><p>${escapeHtml(v.text)}</p><p class="answer">${escapeHtml(v.options[v.correct])}</p><p class="explain">${escapeHtml(v.explanation)}</p></li>`).join("")}</ul>
      <button class="primary" data-week="${s.nextWeek}">Retry ${weekLabel(w)} with new questions ▼</button>
      <button class="quiet" data-go="home">Week map</button>`);
  }
}

// Every button clicks, except the ones that already play their own sound.
addEventListener("click", e => {
  const b = e.target.closest?.("button"); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.choice != null || d.week != null || d.skin || d.go === "daily" || d.go === "nomath" || d.hud === "nomath" || d.hud === "mute") return;
  sfx("tap");
}, true);

card.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  sound.init();
  if (b.dataset.choice != null) return answer(Number(b.dataset.choice));
  if (b.dataset.week != null) return begin(Number(b.dataset.week));
  if (b.dataset.skin) { state.skin = sea.skin = b.dataset.skin; sfx("blub"); return renderHome(); }
  const go = b.dataset.go;
  if (go === "next") next();
  else if (go === "home") renderHome();
  else if (go === "resume") resumeRound();
  else if (go === "nomath") { state.nomath = !state.nomath; sfx("blub"); renderHome(); }
  else if (go === "daily") { try { startDaily(state, WEEKS); sfx("begin"); renderQuestion(); } catch { renderHome(); } }
  else if (go === "reset") {
    // Two taps instead of confirm(), which sandboxed frames refuse.
    if (b.dataset.armed) { state = clearState(store); sea.setDepth(0); renderHome(); }
    else { b.dataset.armed = "1"; b.textContent = "Tap again to erase all progress and depth"; }
  }
});
// The HUD stays transparent over the sky and turns solid once the card scrolls under it.
const hudSolid = () => hud.classList.toggle("solid", card.getBoundingClientRect().top < hud.offsetHeight);
addEventListener("scroll", hudSolid, { passive: true }); addEventListener("resize", hudSolid);
hud.addEventListener("click", e => {
  const b = e.target.closest("button[data-hud]"); if (!b) return;
  if (b.dataset.hud === "home") renderHome();
  else if (b.dataset.hud === "nomath") { state.nomath = !state.nomath; sfx("blub"); renderHome(); }
  else { muted = !muted; sound.mute(muted); try { store?.setItem("kc-muted", muted ? "1" : "0"); } catch { /* storage blocked */ } if (!muted) sfx("blub"); setHud(); }
});
addEventListener("keydown", e => {
  if (e.target.closest && e.target.closest("input,textarea")) return;
  const k = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
  if (screen === "q" && k >= 0 && e.key.length === 1) answer(k);
  else if (e.key === "Enter" && screen === "fb") { e.preventDefault(); next(); }
});

function resumeRound() {
  const r = state.round; if (!r) return renderHome();
  if (r.answers.length > r.i) {
    const v = viewQuestion(WEEKS, r), a = r.answers[r.i];
    const grade = gradeChoice(v, a.choice);
    renderFeedback({ view: v, grade, delta: a.delta ?? DEPTH_STEP[grade], combo: a.combo || 0, zones: ZONES.filter(z => (a.zones || []).includes(z.m)), bossBeaten: !!a.boss });
  } else renderQuestion();
}

renderHome();

// Loading screen: the game's sky and water, drawn with the same code as the Sea. The krill perches on the
// logo box; START drops it into the water (splash), it dips, bobs back up, then sinks deeper. The hand-off
// gives the Sea that last depth, and the Sea's own easing floats the krill back to the saved depth.
const splash = document.getElementById("splash");
if (splash) {
  if (/[?&]test\b/.test(location.search)) splash.remove();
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
    const ppm = () => h / 320, subY = () => Math.max(110, h * 0.2);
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
    const go = splash.querySelector(".sp-start");
    setTimeout(() => splash.classList.add("ready"), sea.reduced ? 0 : 1100);
    go.addEventListener("click", () => {
      splash.classList.add("sinking");
      if (sea.reduced) { splash.classList.add("gone"); setTimeout(() => splash.remove(), 520); return; }
      phase = "fall"; t0 = t; from = { ky: sc.ky };
    }, { once: true });
  }
}

if (/[?&]test\b/.test(location.search)) {
  window.__krillComm = window.__econDive = { get state() { return state; }, weeks: WEEKS, current: () => state.round && viewQuestion(WEEKS, state.round), answer, next, begin, home: renderHome, daily: () => { startDaily(state, WEEKS); renderQuestion(); }, get screen() { return screen; } };
}
