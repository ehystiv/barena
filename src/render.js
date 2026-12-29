import { N, BUILDINGS, PEAK_AT } from './data.js';
import { seasonOf, tideNow, gated, staffing, yieldOf, around, check } from './sim.js';
import { ART, HW, HH, brush, ruin, shade, boat } from './art.js';

const TOP = [-14, 2, 11, 20, 30];       // altezza in pixel di ogni livello
const PILES = 2;                        // sul canale si costruisce su pali: quota fissa, non segue l'acqua
const CM = [[-20, -7], [40, 2], [100, 11], [140, 20], [200, 30], [260, 40]];
function waterZ(cm) {                   // l'acqua tocca il terreno esattamente alla quota dichiarata
  for (let k = 1; k < CM.length; k++) if (cm <= CM[k][0] || k === CM.length - 1) {
    const [a, za] = CM[k - 1], [b, zb] = CM[k];
    return za + ((cm - a) / (b - a)) * (zb - za);
  }
}
const GROUND = [
  null,
  ['#94a368', '#a68fa3', '#b05f49', '#918a70'],   // barena: limonio d'estate, salicornia rossa d'autunno
  ['#a3b86e', '#bcb76a', '#b8975a', '#a3a88f'],
  ['#b5c47c', '#cbc07a', '#c4a467', '#b2b59f'],
  ['#ddd6c4', '#e2dac6', '#d9d0bd', '#d5d2c9'],
];
const SKY = [[0, [98, 116, 174]], [0.14, [102, 118, 172]], [0.23, [240, 196, 178]], [0.33, [255, 250, 240]], [0.6, [255, 246, 226]], [0.73, [246, 172, 138]], [0.84, [118, 118, 172]], [1, [98, 116, 174]]];
const lerp = (a, b, t) => a + (b - a) * t;
function ambient(t) {
  const k = Math.max(1, SKY.findIndex((s) => s[0] >= t));
  const [a, ca] = SKY[k - 1], [b, cb] = SKY[k], f = (t - a) / (b - a || 1);
  return ca.map((c, i) => lerp(c, cb[i], f));
}
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
const SAND = [178, 190, 146], SHOAL = [104, 176, 166], FINE = 8;   // FINE: punti per lato di casella nei bassifondi
const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export class View {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.zoom = 1; this.cx = 0; this.cy = N * HH;
    this.water = null; this.floats = []; this.hover = -1; this.tool = null; this.selected = -1;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resize(); this.fit();
  }
  resize() {
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.w = innerWidth; this.h = innerHeight;
    this.cv.width = this.w * this.dpr; this.cv.height = this.h * this.dpr;
  }
  fit() {
    this.zoom = Math.max(0.55, Math.min(1.7, Math.min(this.w / (N * HW * 1.75), this.h / (N * HH * 2.7))));
    this.cx = 0; this.cy = N * HH;
  }
  pan(dx, dy) {
    this.cx = Math.max(-420, Math.min(420, this.cx - dx / this.zoom));
    this.cy = Math.max(-20, Math.min(N * HH * 2 + 40, this.cy - dy / this.zoom));
  }
  zoomAt(f, x, y) {
    const z = Math.max(0.5, Math.min(3, this.zoom * f));
    this.cx += (x - this.w / 2) * (1 / this.zoom - 1 / z); this.cy += (y - this.h / 2) * (1 / this.zoom - 1 / z);
    this.zoom = z; this.pan(0, 0);
  }
  world(x, y) { return [(x - this.w / 2) / this.zoom + this.cx, (y - this.h / 2) / this.zoom + this.cy]; }
  origin(i) { const x = i % N, y = Math.floor(i / N); return [(x - y) * HW, (x + y) * HH]; }
  surface(s, i) { return Math.max(TOP[s.tiles[i].h], this.water ?? -7); }

  // Casella sotto il puntatore, partendo da quelle più vicine a chi guarda.
  pick(s, px, py) {
    const [wx, wy] = this.world(px, py);
    for (let i = N * N - 1; i >= 0; i--) {
      const [ox, oy] = this.origin(i);
      const dy = wy - (oy + HH - this.surface(s, i));
      if (Math.abs(wx - ox) / HW + Math.abs(dy) / HH <= 1) return i;
    }
    return -1;
  }
  float(i, text, color) { this.floats.push({ i, text, color, age: 0, lane: this.floats.filter((f) => f.i === i && f.age < 0.1).length }); }

  draw(s, now, dt) {
    const { ctx } = this;
    const time = this.calm ? 0 : now;
    const season = seasonOf(s.day), peak = gated(s, s.forecast[0].peak);
    const goal = waterZ(tideNow(s));
    this.water = this.water === null ? goal : lerp(this.water, goal, Math.min(1, dt * 4));
    const wz = this.water;
    const k = this.dpr * this.zoom;
    const lights = [];

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, this.cv.height);
    g.addColorStop(0, '#8fbab2'); g.addColorStop(0.5, '#5f9a98'); g.addColorStop(1, '#3d7a80');
    ctx.fillStyle = g; ctx.fillRect(0, 0, this.cv.width, this.cv.height);
    ctx.setTransform(k, 0, 0, k, this.cv.width / 2 - this.cx * k, this.cv.height / 2 - this.cy * k);
    this.glints(time);

    const { at } = staffing(s);
    const boats = [0, 1, 2].map((n) => {
      const a = time * (0.018 + n * 0.005) * (n === 1 ? -1 : 1) + n * 2.3;
      return { x: Math.cos(a) * (N * HW + 40 + n * 50), y: N * HH + Math.sin(a) * (N * HH + 30 + n * 28), n };
    });
    const drawBoat = (o) => {
      const b = brush(ctx, o.x, o.y, lights);
      boat(b, 0, 0, wz, '#22343a', { time, seed: o.n });
      b.poly([[o.x - 1, o.y - wz - 34], [o.x - 1, o.y - wz - 5], [o.x + 14, o.y - wz - 9]], ['#c2583c', '#d9a441', '#e4d9bf'][o.n]);
      lights.push([o.x - 10, o.y - wz - 8, 1.3]);
    };
    boats.filter((o) => o.y < N * HH).forEach(drawBoat);

    this.shoals(s, wz, season);
    const near = this.tool && this.hover >= 0 ? this.influence(s) : null;
    for (let i = 0; i < N * N; i++) this.tile(s, i, { wz, time, season, peak, at, lights, near });
    boats.filter((o) => o.y >= N * HH).forEach(drawBoat);

    // Luce del giorno: si moltiplica sulla scena, poi si aggiungono le lampade.
    let c = ambient(s.t);
    const storm = peak > 105 ? Math.min(1, (peak - 105) / 40) * (1 - Math.min(1, Math.abs(s.t - PEAK_AT) / 0.4)) : 0;
    c = c.map((v, n) => v * lerp(1, [0.62, 0.68, 0.74][n], storm));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgb(${c.map(Math.round)})`; ctx.fillRect(0, 0, this.cv.width, this.cv.height);
    ctx.globalCompositeOperation = 'lighter';
    const dark = Math.max(0, Math.min(1, (225 - (c[0] + c[1]) / 2) / 110));
    ctx.setTransform(k, 0, 0, k, this.cv.width / 2 - this.cx * k, this.cv.height / 2 - this.cy * k);
    if (dark > 0.02) for (const [x, y, p] of lights) this.lamp(x, y, p, dark);
    ctx.globalCompositeOperation = 'source-over';

    this.fog(time, [0.1, 0.03, 0.2, 0.32][season] + (s.pending === 'nebbia' ? 0.3 : 0), c);
    if (storm > 0.1) this.rain(now, storm);
    this.labels(s, dt);
  }

  glints(time) {
    const { ctx } = this;
    const [x0, y0] = this.world(0, 0), [x1, y1] = this.world(this.w, this.h);
    ctx.strokeStyle = '#e8f4ea'; ctx.lineWidth = 1;
    for (let a = Math.floor(x0 / 74); a <= x1 / 74; a++) for (let b = Math.floor(y0 / 26); b <= y1 / 26; b++) {
      const h = hash(a * 57 + b * 131), al = Math.sin(time * (0.5 + h) + h * 40) * 0.3;
      if (al < 0.04) continue;
      const x = a * 74 + h * 60, y = b * 26 + hash(h * 99) * 20, l = 6 + h * 16;
      ctx.globalAlpha = al; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y - 1.5, x + l, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Terreno sommerso: un'unica superficie dai bordi morbidi, sempre più velata con la profondità.
  shoals(s, wz, season) {
    const M = N + 2, W = M * FINE, key = `${Math.round(wz * 2)}|${season}|${s.tiles.map((t) => t.h).join('')}`;
    if (this.shoalKey !== key) {
      this.shoalKey = key;
      const cv = this.shoal ??= Object.assign(document.createElement('canvas'), { width: W, height: W });
      const g = cv.getContext('2d'), img = g.createImageData(W, W);
      const tint = GROUND.map((c) => c && rgb(c[season]).map((v, k) => lerp(v, SAND[k], 0.6)));
      const level = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : s.tiles[y * N + x].h);
      for (let py = 0; py < W; py++) for (let px = 0; px < W; px++) {
        const x = (px + 0.5) / FINE - 1.5, y = (py + 0.5) / FINE - 1.5, X = Math.floor(x), Y = Math.floor(y), f = x - X, h = y - Y;
        let z = Math.sin(x * 4.1 + y * 1.7) * 1.1 + Math.sin(y * 5.3 - x * 2.3) * 1.1, land = 0;
        const c = [0, 0, 0];
        for (const [a, b, w] of [[X, Y, (1 - f) * (1 - h)], [X + 1, Y, f * (1 - h)], [X, Y + 1, (1 - f) * h], [X + 1, Y + 1, f * h]]) {
          const l = level(a, b);
          z += TOP[l] * w;
          if (l) { land += w; for (let k = 0; k < 3; k++) c[k] += tint[l][k] * w; }
        }
        if (!land) continue;
        const deep = Math.max(0, wz - z), edge = Math.max(0, Math.min(1, (z + 11) / 11));
        const veil = 0.3 + 0.6 * Math.min(1, deep / 11), o = (py * W + px) * 4;
        for (let k = 0; k < 3; k++) img.data[o + k] = lerp(c[k] / land, SHOAL[k], veil);
        img.data[o + 3] = 255 * 0.92 * Math.exp(-deep / 18) * edge * edge * (3 - 2 * edge);
      }
      g.putImageData(img, 0, 0);
    }
    const { ctx } = this;
    ctx.save();
    ctx.transform(HW, HH, -HW, HH, 0, -wz);
    ctx.drawImage(this.shoal, -1, -1, M, M);
    ctx.restore();
  }

  // Riflessi del sole sul fondale basso.
  ripples(b, seed, wz, z, time) {
    const { ctx } = b, k = Math.max(0, 1 - (wz - z) / 14);
    if (!k) return;
    ctx.strokeStyle = '#f2fbef'; ctx.lineWidth = 0.9;
    for (let n = 0; n < 3; n++) {
      const u = 0.18 + hash(seed + n * 7) * 0.6, v = 0.18 + hash(seed + n * 7 + 3) * 0.6, w = 0.08 + hash(seed + n) * 0.09;
      const drift = Math.sin(time * 0.5 + seed + n * 2) * 0.04, [x0, y0] = b.P(u + drift, v, wz), [x1, y1] = b.P(u + drift + w, v - w, wz);
      ctx.globalAlpha = k * (0.16 + 0.16 * Math.sin(time * 0.9 + seed * 1.7 + n * 2.1));
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, y0 - 2.5, x1, y1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  influence(s) {
    const d = BUILDINGS[this.tool];
    if (!d?.radius) return null;
    return new Set(around(this.hover, d.radius));
  }

  tile(s, i, e) {
    const { ctx } = this, t = s.tiles[i], [ox, oy] = this.origin(i), { wz } = e;
    const z = TOP[t.h], sunk = z <= wz + 0.01, seed = Math.floor(hash(i + 3) * 97);
    const b = brush(ctx, ox, oy, e.lights);
    const face = (h) => [b.P(0, 0, h), b.P(1, 0, h), b.P(1, 1, h), b.P(0, 1, h)];
    if (t.h > 0) {
      const base = GROUND[t.h][e.season], tone = shade(base, 0.96 + (seed % 5) * 0.02);
      if (sunk) {
        this.ripples(b, seed, wz, z, e.time);
        // Con uno strumento in mano le caselle sommerse adatte tornano leggibili.
        if (this.tool && !t.b && (BUILDINGS[this.tool]?.on.includes(t.h) || this.tool === 'rialza')) b.poly(face(wz), 'rgba(240,250,236,.10)', 'rgba(240,250,236,.55)');
      }
      else {
        const side = t.h === 4 ? '#cfc6b2' : '#8a6f55';
        b.poly([b.P(0, 1, wz - 1), b.P(1, 1, wz - 1), b.P(1, 1, z), b.P(0, 1, z)], shade(side, 0.88));
        b.poly([b.P(1, 0, wz - 1), b.P(1, 1, wz - 1), b.P(1, 1, z), b.P(1, 0, z)], shade(side, 0.68));
        b.poly(face(z), tone, shade(base, 0.9));
        const foam = 'rgba(236,246,238,.55)';
        const x = i % N, y = Math.floor(i / N);
        if (y === N - 1 || TOP[s.tiles[i + N].h] <= wz) b.line(b.P(0, 1, wz), b.P(1, 1, wz), foam, 1.2);
        if (x === N - 1 || TOP[s.tiles[i + 1].h] <= wz) b.line(b.P(1, 0, wz), b.P(1, 1, wz), foam, 1.2);
      }
      if (!t.b) this.weeds(b, t.h, z, seed, e, sunk);
    }
    if (e.near?.has(i)) b.poly(face(this.surface(s, i)), 'rgba(176,48,106,.22)');
    if (t.b) {
      const y = yieldOf(s, i, e.at[i] ?? 0, e.peak);
      const base = t.h ? z : t.b.ruin ? wz : PILES;
      ctx.save();
      if (sunk && t.h > 0) {            // la parte sotto il pelo dell'acqua non si vede
        const l = b.P(0, 1, wz - 4), m = b.P(1, 1, wz - 4), r = b.P(1, 0, wz - 4);
        ctx.beginPath(); ctx.moveTo(...l); ctx.lineTo(...m); ctx.lineTo(...r); ctx.lineTo(r[0], r[1] - 170); ctx.lineTo(l[0], l[1] - 170); ctx.closePath(); ctx.clip();
      }
      const a = { time: e.time, seed, season: e.season, stock: t.b.stock, afloat: Math.max(0, wz - base), water: t.h ? Math.max(0, wz - base) : wz - base, active: !!y && !y.why, closed: e.peak >= 100 && s.t > 0.35 && s.t < 0.85 };
      const pen = brush(ctx, ox, oy - base, t.b.ruin || t.b.off ? null : e.lights);
      if (t.b.ruin) ruin(pen, seed); else ART[t.b.type](pen, a);
      ctx.restore();
      const top = base + ({ campanile: 112, palafitta: 58, mulino: 56 }[t.b.type] ?? 46);
      if (t.b.dmg && !t.b.ruin) {
        const [x, yy] = b.P(0.5, 0.5, top);
        ctx.fillStyle = '#16323b'; ctx.fillRect(x - 12, yy, 24, 4);
        ctx.fillStyle = t.b.dmg > 50 ? '#e0523f' : '#ecc15a'; ctx.fillRect(x - 11, yy + 1, 22 * (1 - t.b.dmg / 100), 2);
      }
    }
    if (i === this.selected) b.poly(face(this.surface(s, i)), 'rgba(255,255,255,.12)', '#fff');
    if (i === this.hover) {
      const c = this.tool ? check(s, this.tool, i) : null;
      const col = !c ? '255,255,255' : c.ok ? '120,220,150' : '224,82,63';
      b.poly(face(this.surface(s, i)), `rgba(${col},.32)`, `rgb(${col})`);
      if (c?.ok && ART[this.tool]) {
        ctx.globalAlpha = 0.65;
        const base = t.h ? z : PILES;
        ART[this.tool](brush(ctx, ox, oy - base, null), { water: t.h ? Math.max(0, wz - base) : wz - base, time: e.time, seed, season: e.season, active: true });
        ctx.globalAlpha = 1;
      }
    }
  }

  weeds(b, h, z, seed, e, sunk) {
    const { ctx } = b;
    if (h === 1 && seed % 3 !== 0 && z + 6 > e.wz) {
      const c = ['#7d8f4f', '#8a5f96', '#c9a25a', '#a79a78'][e.season];
      for (let k = 0; k < 6; k++) {
        const u = 0.15 + hash(seed + k) * 0.7, v = 0.15 + hash(seed + k + 20) * 0.7, sway = Math.sin(e.time * 1.4 + u * 5) * 0.02;
        b.line(b.P(u, v, Math.max(z, e.wz)), b.P(u + sway, v - sway, z + 7 + hash(seed + k + 9) * 5), c, 1.3);
      }
    } else if (!sunk && h === 3 && seed % 4 === 0) {
      b.post(0.5, 0.5, z, z + 10, '#5a4738', 2.4);
      const c = ['#7f9f58', '#6f9150', '#b9793e', '#8c8a78'][e.season];
      b.blob(0.46, 0.54, z + 14, 9, shade(c, 0.85)); b.blob(0.55, 0.48, z + 19, 8, c);
    } else if (!sunk && (h === 2 || h === 3) && seed % 3 === 1) {
      ctx.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        const u = 0.2 + hash(seed + k) * 0.6, v = 0.2 + hash(seed + k + 7) * 0.6;
        b.line(b.P(u, v, z), b.P(u, v, z + 4), 'rgba(70,90,45,.5)', 1);
      }
    }
  }

  lamp(x, y, p, dark) {
    const { ctx } = this;
    if (!this.glowImg) {
      const c = this.glowImg = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(0.12, 'rgba(255,178,86,.55)'); r.addColorStop(1, 'rgba(255,140,60,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    }
    const r = 15 * Math.sqrt(p);
    ctx.globalAlpha = dark * 0.85; ctx.drawImage(this.glowImg, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
  }

  fog(time, k, c) {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const tint = c.map((v) => Math.round(lerp(v, 225, 0.35)));
    for (let n = 0; n < 6; n++) {
      const r = this.w * (0.28 + hash(n) * 0.2) + 120;
      const x = ((hash(n + 9) * 1.6 + time * 0.006 * (0.5 + hash(n + 5))) % 1.6 - 0.3) * this.w, y = hash(n + 17) * this.h;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${tint},${k})`); g.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  rain(now, k) {
    if (this.calm) return;
    const { ctx } = this;
    ctx.strokeStyle = `rgba(214,230,232,${0.35 * k})`; ctx.lineWidth = 1; ctx.beginPath();
    for (let n = 0; n < 130; n++) {
      const f = (now * (1.3 + hash(n) * 0.5) + hash(n + 50)) % 1, x = hash(n + Math.floor(now * 1.3 + hash(n + 50))) * (this.w + 80), y = f * (this.h + 40) - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
  }
  labels(s, dt) {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const f of this.floats) {
      f.age += dt;
      const [ox, oy] = this.origin(f.i);
      const x = (ox - this.cx) * this.zoom + this.w / 2, y = (oy - 34 - this.cy) * this.zoom + this.h / 2 - f.age * 22 - f.lane * 17;
      ctx.globalAlpha = Math.max(0, Math.min(1, 2.2 - f.age));
      ctx.lineWidth = 4; ctx.strokeStyle = '#16323b'; ctx.lineJoin = 'round'; ctx.strokeText(f.text, x, y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, x, y);
    }
    ctx.globalAlpha = 1;
    this.floats = this.floats.filter((f) => f.age < 2.2);
  }
}

// Icona per la barra di costruzione, disegnata con la stessa arte della mappa.
export function icon(canvas, type) {
  const W = 72, H = 58, d = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * d; canvas.height = H * d;
  const ctx = canvas.getContext('2d');
  const k = { campanile: 0.46, mareografo: 0.56, palafitta: 0.68, mulino: 0.68, paratoia: 0.68 }[type] ?? 0.78;
  ctx.setTransform(d * k, 0, 0, d * k, (W / 2) * d, (H - 4 - HH * 2 * k) * d);
  const b = brush(ctx, 0, 0, null);
  const wet = BUILDINGS[type] && Math.max(...BUILDINGS[type].on) <= 1;
  if (type === 'rialza') {
    b.box(0.1, 0.1, 0.9, 0.9, 0, 12, '#8a6f55', '#a3b86e');
    b.line(b.P(0.5, 0.5, 14), b.P(0.5, 0.5, 38), '#a62464', 4);
    b.poly([b.P(0.36, 0.64, 32), b.P(0.64, 0.36, 32), b.P(0.5, 0.5, 48)], '#a62464');
  } else if (type === 'demolisci') ruin(b, 3);
  else {
    b.poly([b.P(0, 0), b.P(1, 0), b.P(1, 1), b.P(0, 1)], wet ? '#7fb0ad' : '#a3b86e');
    ART[type](b, { time: 1, seed: 1, season: 0, active: true });
  }
}
