// Disegno isometrico procedurale: nessuna immagine esterna.
export const HW = 34, HH = 17;          // mezza larghezza / mezza altezza di una casella

const cache = new Map();
export function shade(hex, f) {
  const key = hex + f;
  if (!cache.has(key)) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(Math.max(0, Math.min(255, f < 1 ? v * f : v + (255 - v) * (f - 1)))));
    cache.set(key, `rgb(${c})`);
  }
  return cache.get(key);
}

// Pennello legato a una casella: coordinate locali u,v in 0..1 e z in pixel.
export function brush(ctx, ox, oy, lights) {
  const P = (u, v, z = 0) => [ox + (u - v) * HW, oy + (u + v) * HH - z];
  const poly = (pts, fill, stroke) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.8; ctx.stroke(); }
  };
  const box = (u0, v0, u1, v1, z0, z1, c, top = c) => {
    poly([P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)], shade(c, 0.86));
    poly([P(u1, v0, z0), P(u1, v1, z0), P(u1, v1, z1), P(u1, v0, z1)], shade(c, 0.66));
    poly([P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)], shade(top, 1.08));
  };
  // Tetto a due falde con colmo lungo u.
  const gable = (u0, v0, u1, v1, z, h, c, wall) => {
    const m = (v0 + v1) / 2, o = 0.04;
    poly([P(u0 - o, v0 - o, z), P(u1 + o, v0 - o, z), P(u1 + o, m, z + h), P(u0 - o, m, z + h)], shade(c, 0.6));
    poly([P(u1, v0, z), P(u1, v1, z), P(u1, m, z + h)], shade(wall, 0.66));
    poly([P(u0 - o, v1 + o, z - 1), P(u1 + o, v1 + o, z - 1), P(u1 + o, m, z + h), P(u0 - o, m, z + h)], c);
    ctx.strokeStyle = shade(c, 0.8); ctx.lineWidth = 0.7;
    for (let k = 1; k < 5; k++) {
      const u = u0 + ((u1 - u0) * k) / 5;
      line(P(u, v1 + o, z - 1), P(u, m, z + h));
    }
  };
  const line = (a, b, color, w) => {
    if (color) ctx.strokeStyle = color;
    if (w) ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
  };
  // Finestra sulla faccia sinistra (v fisso) o destra (u fisso); di notte si accende.
  const winL = (u, v, z, w = 0.1, h = 5, lit = true) => {
    poly([P(u, v, z), P(u + w, v, z), P(u + w, v, z + h), P(u, v, z + h)], '#2c3f48');
    if (lit) lights?.push([...P(u + w / 2, v, z + h / 2), 1]);
  };
  const winR = (u, v, z, w = 0.1, h = 5, lit = true) => {
    poly([P(u, v, z), P(u, v + w, z), P(u, v + w, z + h), P(u, v, z + h)], '#22323b');
    if (lit) lights?.push([...P(u, v + w / 2, z + h / 2), 0.8]);
  };
  const post = (u, v, z0, z1, c = '#5d4634', w = 2) => line(P(u, v, z0), P(u, v, z1), c, w);
  const blob = (u, v, z, r, c) => {
    const [x, y] = P(u, v, z);
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, 0, 0, 7); ctx.fill();
  };
  const glow = (u, v, z, k = 1) => lights?.push([...P(u, v, z), k]);
  return { ctx, P, poly, box, gable, line, winL, winR, post, blob, glow };
}

const WALLS = ['#c9694f', '#d9a35b', '#7fa3a0', '#c98a86', '#dcc9a0', '#6f8fa8'];
const TILE = '#b4583c', REED = '#b79a5c', WOOD = '#7a5a40', STONE = '#e3dccb';

// a: { time, seed, active, season }
export const ART = {
  casone(b, a) {
    const wall = WALLS[a.seed % WALLS.length], thatch = a.seed % 3 === 0;
    b.box(0.2, 0.24, 0.82, 0.76, 0, 15, wall);
    b.winL(0.3, 0.76, 6); b.winL(0.62, 0.76, 6);
    b.poly([b.P(0.46, 0.76, 0), b.P(0.56, 0.76, 0), b.P(0.56, 0.76, 9), b.P(0.46, 0.76, 9)], '#3b2f2a');
    b.winR(0.82, 0.45, 7);
    b.gable(0.2, 0.24, 0.82, 0.76, 15, thatch ? 17 : 11, thatch ? REED : TILE, wall);
    b.box(0.3, 0.36, 0.4, 0.46, 18, 31, wall);          // camino alla veneziana
    b.box(0.27, 0.33, 0.43, 0.49, 31, 34, STONE);
    smoke(b, 0.35, 0.41, 36, a, 0.35);
  },
  // Le strutture su pali restano ferme: `water` è la quota dell'acqua (o del terreno) da cui i pali spuntano.
  palafitta(b, a) {
    const w = a.water ?? -6;
    for (const [u, v] of [[0.18, 0.2], [0.8, 0.2], [0.18, 0.8], [0.8, 0.8], [0.5, 0.8], [0.8, 0.5]]) if (w < 27) b.post(u, v, w, 27, '#4f3b2d', 2.4);
    b.box(0.1, 0.12, 0.9, 0.9, 26, 28.5, WOOD);
    const wall = ['#4f7f86', '#b5574b', '#cf9a4c'][a.seed % 3];
    b.box(0.2, 0.2, 0.72, 0.68, 28.5, 41, wall);
    b.winL(0.28, 0.68, 33); b.winL(0.52, 0.68, 33); b.winR(0.72, 0.4, 33);
    b.gable(0.2, 0.2, 0.72, 0.68, 41, 9, '#6d6a62', wall);
    b.post(0.86, 0.86, 28, 38, '#4f3b2d', 1.4); b.glow(0.86, 0.86, 38, 1.2);
  },
  peschiera(b, a) {
    const s = Math.sin(a.time * 1.3 + a.seed) * 0.8;
    b.ctx.setLineDash([2, 2]);
    const net = 'rgba(240,236,215,.75)';
    b.line(b.P(0.12, 0.2, 8), b.P(0.5, 0.5, 6 + s), net, 1); b.line(b.P(0.5, 0.5, 6 + s), b.P(0.85, 0.2, 8), net, 1);
    b.line(b.P(0.12, 0.2, 5), b.P(0.5, 0.5, 3 + s), net, 1); b.line(b.P(0.5, 0.5, 3 + s), b.P(0.85, 0.2, 5), net, 1);
    b.line(b.P(0.5, 0.5, 6 + s), b.P(0.5, 0.92, 8), net, 1); b.line(b.P(0.5, 0.5, 3), b.P(0.5, 0.92, 5), net, 1);
    b.ctx.setLineDash([]);
    for (const [u, v] of [[0.12, 0.2], [0.3, 0.35], [0.5, 0.5], [0.68, 0.35], [0.85, 0.2], [0.5, 0.72], [0.5, 0.92]]) b.post(u, v, -4, 13, '#584233', 2);
    if (a.active) boat(b, 0.78, 0.72, a.afloat ?? 0, '#2d4a52', a);
  },
  orto(b, a) {
    b.box(0.08, 0.08, 0.92, 0.92, 0, 2.5, '#7c5b40', '#86654a');
    const c = [['#7fa050', '#a3bd62'], ['#6f9a48', '#8a62a0'], ['#8f8f48', '#c08a3e'], ['#8b8a6c', '#9a9880']][a.season];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) b.blob(0.17 + k * 0.16, 0.19 + r * 0.2, 4.5, 3.4, c[(r + k) % 2]);
  },
  tamerici(b, a) {
    const c = [['#8fa88a', '#c99aa8'], ['#7f9c78', '#8fae86'], ['#b08a55', '#a27848'], ['#8a8a7c', '#9a998a']][a.season];
    [[0.35, 0.3, 1], [0.7, 0.4, 0.8], [0.35, 0.7, 0.85], [0.68, 0.74, 1.05]].forEach(([u, v, k], n) => {
      const w = Math.sin(a.time + n + a.seed) * 0.012;
      b.post(u, v, 0, 14 * k, '#5a4738', 2);
      b.blob(u - 0.05, v + 0.03, 15 * k, 7 * k, shade(c[0], 0.82));
      b.blob(u + 0.05 + w, v, 19 * k, 7.5 * k, c[0]);
      b.blob(u + w, v - 0.04, 24 * k, 5 * k, c[1]);
    });
  },
  salina(b, a) {
    b.poly([b.P(0.06, 0.06, 1), b.P(0.94, 0.06, 1), b.P(0.94, 0.94, 1), b.P(0.06, 0.94, 1)], '#93836b');
    const pan = ['#c7d3cf', '#dfe3da', '#c9b5b0', '#a9bfc0'];
    [[0.12, 0.12], [0.53, 0.12], [0.12, 0.53], [0.53, 0.53]].forEach(([u, v], k) => {
      const c = pan[(k + a.seed) % 4];
      b.poly([b.P(u, v, 1.5), b.P(u + 0.35, v, 1.5), b.P(u + 0.35, v + 0.35, 1.5), b.P(u, v + 0.35, 1.5)], c);
    });
    if (a.active) for (const [u, v] of [[0.7, 0.3], [0.3, 0.7], [0.78, 0.36]]) {
      b.poly([b.P(u - 0.09, v + 0.09, 1), b.P(u + 0.09, v + 0.09, 1), b.P(u, v, 10)], '#f7f8f4');
      b.poly([b.P(u + 0.09, v + 0.09, 1), b.P(u + 0.09, v - 0.09, 1), b.P(u, v, 10)], '#c4ccca');
    }
  },
  osteria(b, a) {
    b.box(0.14, 0.18, 0.7, 0.72, 0, 20, '#a83f3a');
    b.winL(0.2, 0.72, 11, 0.09, 5); b.winL(0.37, 0.72, 11, 0.09, 5); b.winL(0.54, 0.72, 11, 0.09, 5);
    b.poly([b.P(0.3, 0.72, 0), b.P(0.45, 0.72, 0), b.P(0.45, 0.72, 8), b.P(0.3, 0.72, 8)], '#f0c070'); b.glow(0.38, 0.72, 4, 1.6);
    b.winR(0.7, 0.3, 11); b.winR(0.7, 0.52, 11);
    b.gable(0.14, 0.18, 0.7, 0.72, 20, 10, TILE, '#a83f3a');
    // pergola con lanterne
    for (const [u, v] of [[0.76, 0.86], [0.94, 0.86], [0.94, 0.3]]) b.post(u, v, 0, 12, '#59442f', 1.6);
    b.poly([b.P(0.72, 0.28, 12), b.P(0.96, 0.28, 12), b.P(0.96, 0.9, 12), b.P(0.72, 0.9, 12)], ['#86a35a', '#6d9150', '#b8763c', '#8c7f68'][a.season]);
    for (const v of [0.4, 0.62, 0.84]) { b.blob(0.96, v, 9, 1.6, '#f6c66b'); b.glow(0.96, v, 9, 0.9); }
  },
  fornace(b, a) {
    b.box(0.12, 0.2, 0.86, 0.82, 0, 17, '#9b5a45');
    b.gable(0.12, 0.2, 0.86, 0.82, 17, 9, '#77706a', '#9b5a45');
    const [x, y] = b.P(0.32, 0.82, 0);
    b.ctx.fillStyle = a.active ? '#ff9a3c' : '#2c2422';
    b.ctx.beginPath(); b.ctx.ellipse(x + 2, y - 5 + 0.5, 5, 6, 0, 0, 7); b.ctx.fill();
    if (a.active) b.glow(0.34, 0.82, 5, 2.2 + Math.sin(a.time * 7) * 0.3);
    b.winL(0.6, 0.82, 7, 0.14, 5, a.active);
    b.box(0.62, 0.3, 0.76, 0.44, 17, 44, '#a9654d');
    b.box(0.6, 0.28, 0.78, 0.46, 44, 47, '#7f4636');
    if (a.active) smoke(b, 0.69, 0.37, 49, a, 1);
  },
  magazzino(b) {
    b.box(0.1, 0.16, 0.9, 0.84, 0, 16, '#cdbb93');
    for (const u of [0.18, 0.42, 0.66]) b.poly([b.P(u, 0.84, 0), b.P(u + 0.15, 0.84, 0), b.P(u + 0.15, 0.84, 10), b.P(u + 0.075, 0.84, 13), b.P(u, 0.84, 10)], '#4c3d33');
    b.winR(0.9, 0.42, 8, 0.14, 4, false);
    b.gable(0.1, 0.16, 0.9, 0.84, 16, 10, '#9c5a42', '#cdbb93');
  },
  paratoia(b, a) {
    const w = a.water ?? -6, top = 36, lift = Math.min(top - 1, w + (a.closed ? 12 : 3));
    b.box(0.02, 0.4, 0.2, 0.62, w, top, STONE);
    b.box(0.2, 0.46, 0.8, 0.54, w, lift, '#d6a21f');
    b.box(0.8, 0.4, 0.98, 0.62, w, top, STONE);
    b.box(0.02, 0.46, 0.98, 0.56, top, top + 3, '#6b7f83');
    for (const u of [0.1, 0.9]) { b.blob(u, 0.5, top + 6, 2, '#b0306a'); b.glow(u, 0.5, top + 6, 1.3); }
  },
  campanile(b) {
    b.box(0.22, 0.22, 0.78, 0.78, 0, 5, STONE);
    b.box(0.32, 0.32, 0.68, 0.68, 5, 58, '#b86a50');
    for (const u of [0.4, 0.5, 0.6]) b.line(b.P(u, 0.68, 8), b.P(u, 0.68, 54), '#8f4c3a', 1);
    b.box(0.3, 0.3, 0.7, 0.7, 58, 61, STONE);
    b.box(0.35, 0.35, 0.65, 0.65, 61, 73, STONE);
    b.winL(0.4, 0.65, 63, 0.08, 8); b.winL(0.53, 0.65, 63, 0.08, 8); b.winR(0.65, 0.4, 63, 0.08, 8); b.winR(0.65, 0.53, 63, 0.08, 8);
    b.box(0.3, 0.3, 0.7, 0.7, 73, 75, STONE);
    b.poly([b.P(0.33, 0.67, 75), b.P(0.67, 0.67, 75), b.P(0.5, 0.5, 100)], '#5f8f82');
    b.poly([b.P(0.67, 0.67, 75), b.P(0.67, 0.33, 75), b.P(0.5, 0.5, 100)], '#43695f');
    b.blob(0.5, 0.5, 101, 1.8, '#e0b84c');
  },
  pozzo(b) {
    b.box(0.14, 0.14, 0.86, 0.86, 0, 3, STONE);
    b.box(0.34, 0.34, 0.66, 0.66, 3, 14, '#d8cdb8');
    b.poly([b.P(0.4, 0.4, 14.5), b.P(0.6, 0.4, 14.5), b.P(0.6, 0.6, 14.5), b.P(0.4, 0.6, 14.5)], '#2d5a66');
    b.post(0.34, 0.5, 14, 27, '#3a3330', 1.6); b.post(0.66, 0.5, 14, 27, '#3a3330', 1.6);
    b.line(b.P(0.34, 0.5, 27), b.P(0.66, 0.5, 27), '#3a3330', 1.6);
    b.line(b.P(0.5, 0.5, 27), b.P(0.5, 0.5, 19), '#8b6a4b', 1); b.box(0.45, 0.45, 0.55, 0.55, 16, 20, '#8b6a4b');
  },
  valle(b, a) {
    b.poly([b.P(0.05, 0.05, 1), b.P(0.95, 0.05, 1), b.P(0.95, 0.95, 1), b.P(0.05, 0.95, 1)], '#8d7a58');
    b.poly([b.P(0.13, 0.13, 1.5), b.P(0.87, 0.13, 1.5), b.P(0.87, 0.87, 1.5), b.P(0.13, 0.87, 1.5)], '#3f7f8a');
    const n = Math.round((a.stock ?? 45) / 9);       // si vede quanto pesce c'è
    for (let k = 0; k < n; k++) {
      const t = a.time * 0.35 + k * 2.4 + a.seed, u = 0.5 + Math.cos(t) * (0.12 + (k % 3) * 0.08), v = 0.5 + Math.sin(t * 1.1) * (0.12 + (k % 4) * 0.06);
      b.line(b.P(u, v, 2), b.P(u + 0.07, v + 0.02, 2), '#dff1ee', 2);
    }
    for (let k = 0; k <= 6; k++) { b.post(0.06 + k * 0.147, 0.94, 0, 8, '#6b5239', 1.5); b.post(0.94, 0.06 + k * 0.147, 0, 8, '#6b5239', 1.5); }
  },
  mareografo(b, a) {
    const w = a.water ?? -6;
    for (const [u, v] of [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]]) if (w < 25) b.post(u, v, w, 25, '#4f3b2d', 2.2);
    b.box(0.22, 0.22, 0.78, 0.78, 24, 26, WOOD);
    b.box(0.32, 0.32, 0.68, 0.68, 26, 42, '#f0ead8'); b.winL(0.44, 0.68, 31, 0.12, 6);
    b.poly([b.P(0.28, 0.72, 42), b.P(0.72, 0.72, 42), b.P(0.5, 0.5, 54)], '#b0306a');
    b.poly([b.P(0.72, 0.72, 42), b.P(0.72, 0.28, 42), b.P(0.5, 0.5, 54)], '#7f2350');
    // asta graduata: ogni tacca coperta è acqua che sale
    for (let k = 0; k < 8; k++) { const lo = Math.max(w, -11 + k * 6), hi = -5 + k * 6; if (hi > lo) b.line(b.P(0.9, 0.9, lo), b.P(0.9, 0.9, hi), k % 2 ? '#16323b' : '#f0ead8', 3); }
    const s = Math.sin(a.time * 2 + a.seed) * 0.05; b.line(b.P(0.5, 0.5, 54), b.P(0.5, 0.5, 64), '#3a3330', 1.2); b.line(b.P(0.4 + s, 0.6, 62), b.P(0.6 - s, 0.4, 62), '#3a3330', 1.6);
  },
  mulino(b, a) {
    const w = a.water ?? -6, g = b.ctx;
    for (const [u, v] of [[0.12, 0.62], [0.68, 0.62], [0.68, 0.14]]) if (w < 18) b.post(u, v, w, 18, '#4f3b2d', 2.4);
    b.box(0.1, 0.12, 0.7, 0.62, 16, 34, '#d5c39a'); b.winL(0.18, 0.62, 23); b.winL(0.36, 0.62, 23);
    b.gable(0.1, 0.12, 0.7, 0.62, 34, 11, TILE, '#d5c39a');
    const [x, y] = b.P(0.52, 0.84, 12), r = 15, spin = a.active ? a.time * 0.9 : 0;
    g.save(); g.beginPath(); g.rect(x - 30, y - 40, 60, 40 + 12 - w); g.clip();     // le pale entrano nell'acqua
    g.strokeStyle = '#5a4230'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r, r, 0, 0, 7); g.stroke();
    for (let k = 0; k < 8; k++) { const t = spin + (k * Math.PI) / 4; b.line([x, y], [x + Math.cos(t) * (r + 2), y + Math.sin(t) * (r + 2)], '#7a5a40', 1.6); }
    g.restore();
  },
  idrovora(b, a) {
    b.box(0.14, 0.2, 0.8, 0.74, 0, 19, '#a9573f');
    for (const u of [0.22, 0.42, 0.62]) b.winL(u, 0.74, 5, 0.1, 9);
    b.gable(0.14, 0.2, 0.8, 0.74, 19, 7, '#5f6f74', '#a9573f');
    b.box(0.24, 0.28, 0.36, 0.4, 19, 40, '#8f4a36'); smoke(b, 0.3, 0.34, 42, a, 0.6);
    b.line(b.P(0.8, 0.5, 6), b.P(0.97, 0.5, 6), '#33454b', 5); b.line(b.P(0.97, 0.5, 6), b.P(0.97, 0.5, 0), '#33454b', 5);
    b.blob(0.97, 0.56, 1, 4, 'rgba(210,236,236,.8)');
  },
  merletti(b, a) {
    b.box(0.2, 0.16, 0.86, 0.6, 0, 22, '#e2cfc4');
    for (const u of [0.27, 0.47, 0.67]) { b.winL(u, 0.6, 12, 0.12, 7); b.winL(u, 0.6, 3, 0.12, 6); }
    b.winR(0.86, 0.3, 12, 0.12, 7);
    b.gable(0.2, 0.16, 0.86, 0.6, 22, 10, TILE, '#e2cfc4');
    // merletti stesi al sole
    for (const u of [0.12, 0.5, 0.9]) b.post(u, 0.86, 0, 13, '#59442f', 1.5);
    b.line(b.P(0.12, 0.86, 12), b.P(0.9, 0.86, 12), '#efe8dc', 0.8);
    [0.16, 0.34, 0.56, 0.74].forEach((u, k) => {
      const w = Math.sin(a.time * 1.5 + k + a.seed) * 0.02;
      b.poly([b.P(u, 0.86, 12), b.P(u + 0.12, 0.86, 12), b.P(u + 0.12 + w, 0.86, 4), b.P(u + 0.06 + w, 0.86, 2), b.P(u + w, 0.86, 4)], k % 2 ? '#fbf8f1' : '#dcd2ec');
    });
  },
  squero(b, a) {
    b.box(0.1, 0.08, 0.6, 0.5, 0, 17, '#6f4f3a');
    b.poly([b.P(0.2, 0.5, 0), b.P(0.5, 0.5, 0), b.P(0.5, 0.5, 12), b.P(0.2, 0.5, 12)], '#2f2723');
    b.gable(0.1, 0.08, 0.6, 0.5, 17, 11, '#8f5a42', '#6f4f3a');
    b.poly([b.P(0.16, 0.54, 3), b.P(0.94, 0.54, 3), b.P(0.94, 0.98, -3), b.P(0.16, 0.98, -3)], '#a58a68');
    for (const u of [0.3, 0.5, 0.7]) b.line(b.P(u, 0.54, 3.5), b.P(u, 0.98, -2.5), '#6b5239', 1.2);
    boat(b, 0.56, 0.72, 5, '#16262c', { time: 0, seed: a.seed });
    b.post(0.78, 0.24, 0, 20, '#59442f', 1.6); b.blob(0.78, 0.24, 21, 1.8, '#f6c66b'); b.glow(0.78, 0.24, 21, 1.2);
  },
  murazzo(b) {
    b.box(0.04, 0.04, 0.96, 0.96, -6, 6, '#c9c1ae');
    b.box(0.16, 0.16, 0.84, 0.84, 6, 14, '#d8d0bd');
    b.box(0.3, 0.3, 0.7, 0.7, 14, 21, STONE);
    for (const u of [0.27, 0.5, 0.73]) b.line(b.P(u, 0.96, -5), b.P(u, 0.96, 5), '#9b937f', 0.8);
    for (const v of [0.27, 0.5, 0.73]) b.line(b.P(0.96, v, -5), b.P(0.96, v, 5), '#87806e', 0.8);
  },
  approdo(b, a) {
    for (const [u, v] of [[0.1, 0.35], [0.1, 0.65], [0.9, 0.35], [0.9, 0.65], [0.5, 0.65]]) b.post(u, v, -6, 7, '#4f3b2d', 2.4);
    b.box(0.05, 0.35, 0.95, 0.65, 6, 8, '#8b6a4b');
    b.box(0.14, 0.4, 0.28, 0.54, 8, 14, '#a9824f'); b.box(0.32, 0.42, 0.42, 0.52, 8, 12, '#c3b28a');
    // bricole a strisce
    for (const u of [0.2, 0.55, 0.9]) for (let k = 0; k < 6; k++) b.line(b.P(u, 0.9, -4 + k * 5), b.P(u, 0.9, 1 + k * 5), k % 2 ? '#f0ead8' : '#b0306a', 2.6);
    b.post(0.88, 0.5, 8, 24, '#3a3330', 1.4); b.blob(0.88, 0.5, 25, 2.2, '#f6c66b'); b.glow(0.88, 0.5, 25, 1.8);
    boat(b, 0.4, 0.95, a.afloat ?? 0, '#1f2b30', a);
  },
};

function smoke(b, u, v, z, a, k) {
  for (let n = 0; n < 5; n++) {
    const f = (a.time * 0.22 + n / 5 + a.seed * 0.13) % 1;
    const [x, y] = b.P(u, v, z);
    b.ctx.fillStyle = `rgba(222,222,215,${(0.38 * (1 - f) * k).toFixed(3)})`;
    b.ctx.beginPath(); b.ctx.arc(x + f * 13 + Math.sin(f * 6 + n) * 2, y - f * 26, 1.5 + f * 6 * (0.6 + k * 0.4), 0, 7); b.ctx.fill();
  }
}
export function boat(b, u, v, z, c, a) {
  const [x, y0] = b.P(u, v, z), y = y0 + Math.sin(a.time * 1.6 + a.seed) * 0.8, g = b.ctx;
  g.fillStyle = 'rgba(10,30,36,.25)'; g.beginPath(); g.ellipse(x, y + 2.5, 14, 3, 0, 0, 7); g.fill();
  g.fillStyle = c; g.beginPath(); g.moveTo(x - 15, y - 5); g.quadraticCurveTo(x, y + 7, x + 15, y - 5); g.quadraticCurveTo(x, y + 1, x - 15, y - 5); g.fill();
}
export function ruin(b, seed) {
  b.box(0.2, 0.25, 0.75, 0.35, 0, 7 + (seed % 4), '#93806f');
  b.box(0.2, 0.35, 0.3, 0.75, 0, 11, '#86705f');
  for (const [u, v] of [[0.5, 0.6], [0.65, 0.7], [0.55, 0.45], [0.75, 0.55]]) b.box(u, v, u + 0.12, v + 0.09, 0, 3, '#a3614b');
  b.line(b.P(0.4, 0.8, 1), b.P(0.8, 0.5, 10), '#5d4634', 2.5);
}
