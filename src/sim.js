// Simulazione pura: nessun DOM, nessun orologio. Gira identica nel browser e nei test.
import {
  N, PEAK_AT, FINAL_DAY, FINAL_PEAK, SEASONS, SEASON_DAYS, LEVELS, GOODS, RES,
  BUILDINGS, RAISE, CHAPTERS, EVENTS, DIFFICULTY, STORM_DAY, STORM_PEAK, RISE, RAIN, VALLE,
} from './data.js';

export const SAVE_VERSION = 2;
const LOW = -20;
const FORECAST = 6;

export const hard = (s) => DIFFICULTY[s.level];
const perGood = (v) => Object.fromEntries(GOODS.map((r) => [r, v]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function rand(s) {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const seasonOf = (day) => Math.floor((day - 1) / SEASON_DAYS) % 4;
export const yearOf = (day) => Math.floor((day - 1) / (SEASON_DAYS * 4)) + 1;
export const dateLabel = (day) => `${SEASONS[seasonOf(day)]}, giorno ${((day - 1) % SEASON_DAYS) + 1} · anno ${yearOf(day)}`;

export function around(i, r = 1) {
  const x = i % N, y = Math.floor(i / N), out = [];
  for (let b = y - r; b <= y + r; b++) for (let a = x - r; a <= x + r; a++) {
    if ((a !== x || b !== y) && a >= 0 && b >= 0 && a < N && b < N) out.push(b * N + a);
  }
  return out;
}
export function sides(i) {
  const x = i % N, y = Math.floor(i / N), out = [];
  if (x > 0) out.push(i - 1);
  if (x < N - 1) out.push(i + 1);
  if (y > 0) out.push(i - N);
  if (y < N - 1) out.push(i + N);
  return out;
}

/* ---------- nuova partita ---------- */

function makeMap(s) {
  const g = Array.from({ length: 49 }, () => rand(s));
  const noise = (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y), f = x - X, h = y - Y;
    const at = (a, b) => g[(b % 7) * 7 + (a % 7)];
    const u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h);
    return (at(X, Y) * (1 - u) + at(X + 1, Y) * u) * (1 - v) + (at(X, Y + 1) * (1 - u) + at(X + 1, Y + 1) * u) * v;
  };
  const c = (N - 1) / 2;
  const bend = rand(s) * 6;
  const score = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x - c, y - c) / c;
    const ghebo = Math.abs(x - (c + 2.2 * Math.sin(y * 0.55 + bend))) < 0.6 ? 0.45 : 0; // canaletto
    score.push(noise(x / 2.6, y / 2.6) * 0.9 - d * d * 0.85 - ghebo + rand(s) * 0.05);
  }
  const rank = score.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  const h = new Array(N * N).fill(0);
  rank.forEach(([, i], k) => { h[i] = k < 15 ? 3 : k < 55 ? 2 : k < 100 ? 1 : 0; });
  return h.map((v) => ({ h: v, b: null }));
}

function peakFor(s, day) {
  if (day === FINAL_DAY) return FINAL_PEAK;
  if (day === s.storm) return STORM_PEAK;
  if (day === 18) return 126;                 // la prima acqua alta: un avvertimento
  const se = seasonOf(day), y = yearOf(day);
  const base = [74, 62, 96, 80][se], spread = [26, 32, 26, 28][se];
  const rise = clamp(y - 2, 0, 4) * RISE;
  const p = base + (rand(s) * 2 - 1) * spread + (se === 2 ? Math.min(3, y - 1) * 8 : 0) + rise;
  if (day > FINAL_DAY && se === 2 && rand(s) < 0.2) return Math.round(150 + rand(s) * 44);
  return Math.round(Math.min(p, y === 1 ? 118 : 138 + rise)) + hard(s).tide;
}

const building = (type) => ({ type, dmg: 0, ruin: false, off: false, ...(type === 'valle' && { stock: 0 }) });

export function newGame(seed = (Math.random() * 2 ** 31) | 0, level = 1) {
  const s = {
    v: SAVE_VERSION, last: 0, level, seed, rng: seed, day: 1, t: 0.24, tiles: [],
    res: { ducati: DIFFICULTY[level].ducati, ...perGood(0), legna: 40, pesce: 32 },
    pop: 4, morale: 50, mood: 0, hungry: false, chapter: 0,
    stats: { sold: perGood(0), made: perGood(0), floods: 0, orders: 0, missed: 0 },
    prices: perGood(1),
    keep: perGood(null),
    order: null, nextOrder: 0, storm: STORM_DAY, epilogo: null,
    forecast: [], pending: null, seen: [], nextEvent: 5, finale: null, granda: null,
  };
  s.tiles = makeMap(s);
  for (let d = 1; d <= FORECAST; d++) s.forecast.push({ peak: peakFor(s, d), err: Math.round((rand(s) * 2 - 1) * 14) || 0 });
  const c = (N - 1) / 2, dist = (i) => Math.hypot((i % N) - c, Math.floor(i / N) - c);
  const best = (f) => s.tiles.map((_, i) => i).filter(f).sort((a, b) => dist(a) - dist(b))[0];
  s.tiles[best((i) => s.tiles[i].h === 3)].b = building('casone');
  const dock = best((i) => s.tiles[i].h === 1 && sides(i).some((j) => s.tiles[j].h === 0))
    ?? best((i) => s.tiles[i].h === 1);
  s.tiles[dock].b = building('approdo');
  return s;
}

/* ---------- maree ---------- */

export const countOf = (s, type) => s.tiles.reduce((n, t) => n + (t.b?.type === type && !t.b.ruin ? 1 : 0), 0);

export function gated(s, raw) {
  return raw > 100 ? Math.max(100, raw - 30 * countOf(s, 'paratoia')) : raw;
}
// Previsione visibile: esatta per oggi e domani, poi sempre più incerta.
export function forecastAt(s, k) {
  const f = s.forecast[k], gauge = s.tiles.findIndex((t) => t.b?.type === 'mareografo');
  const sure = k < 2 || (gauge >= 0 && staffing(s).at[gauge] > 0) || s.day + k === FINAL_DAY || s.day + k === s.storm;
  const w = sure ? 0 : (k - 1) / (FORECAST - 2);
  return { day: s.day + k, peak: gated(s, Math.round(f.peak + f.err * w)), band: Math.round(14 * w) };
}
const curve = (phase) => (0.5 + 0.5 * Math.cos(2 * Math.PI * (phase - PEAK_AT))) ** 1.4;
export const levelFor = (peak, phase) => LOW + (peak - LOW) * curve(phase);
export const tideNow = (s) => levelFor(gated(s, s.forecast[0].peak), s.t);

/* ---------- economia ---------- */

export function capacity(s) { return 60 + 60 * countOf(s, 'magazzino'); }
export function housing(s) {
  return s.tiles.reduce((n, t) => n + (t.b && !t.b.ruin ? BUILDINGS[t.b.type].homes ?? 0 : 0), 0);
}

const PRIORITY = ['mareografo', 'peschiera', 'orto', 'mulino', 'valle', 'tamerici', 'osteria', 'salina', 'fornace', 'merletti', 'squero'];
export function staffing(s) {
  let free = s.pop;
  const at = {};
  for (const type of PRIORITY) s.tiles.forEach((t, i) => {
    if (t.b?.type !== type || t.b.ruin || t.b.off) return;
    at[i] = Math.min(free, BUILDINGS[type].workers);
    free -= at[i];
  });
  return { at, free };
}

export function placeBonus(s, type, i) {
  const near = (f) => sides(i).filter((j) => f(s.tiles[j])).length;
  if (type === 'peschiera') return 0.15 * near((t) => t.h === 0);
  if (type === 'salina') return 0.2 * near((t) => t.b?.type === 'salina');
  if (type === 'orto') return 0.25 * near((t) => t.b && !t.b.ruin && BUILDINGS[t.b.type].homes);
  if (type === 'merletti') return 0.15 * near((t) => !t.b);
  return 0;
}

// Quota oltre la quale un edificio del tipo dato, in quella casella, si allaga.
export function limitOf(s, i, type = s.tiles[i].b?.type) {
  const wall = sides(i).some((j) => s.tiles[j].b?.type === 'murazzo' && !s.tiles[j].b.ruin);
  return (BUILDINGS[type]?.stands ?? LEVELS[s.tiles[i].h].floods) + (wall ? BUILDINGS.murazzo.shelter : 0);
}

// Resa giornaliera di un edificio, con il motivo se è ferma.
export function yieldOf(s, i, workers, peak = gated(s, s.forecast[0].peak)) {
  const t = s.tiles[i], d = BUILDINGS[t.b.type];
  if (!d.out) return null;
  let why = null;
  if (t.b.ruin) why = 'È in rovina.';
  else if (t.b.off) why = 'L’hai fermata tu.';
  else if (!workers) why = 'Nessuno ci lavora.';
  else if (d.needsTide && peak <= LEVELS[t.h].floods) why = 'Oggi la marea non arriva.';
  const k = why ? 0 : (workers / d.workers) * (1 - t.b.dmg / 100) * (0.75 + s.morale / 200)
    * (d.season?.[seasonOf(s.day)] ?? 1) * (1 + placeBonus(s, t.b.type, i))
    * (t.b.type === 'mulino' ? clamp(peak / 80, 0.2, 1.8) : 1);
  const out = {}, use = {};
  for (const r in d.out) out[r] = d.out[r] * k;
  for (const r in d.use ?? {}) use[r] = d.use[r] * k;
  return { out, use, why };
}

export const hunger = (s) => s.pop * hard(s).food;
export function taxes(s) { return s.pop * 0.9 * (0.5 + s.morale / 100); }
export function upkeep(s) {
  const all = s.tiles.filter((t) => t.b && !t.b.ruin);
  return all.reduce((n, t) => n + (t.b.off ? 0 : BUILDINGS[t.b.type].upkeep ?? 0), 0) + Math.max(0, all.length - 12) * hard(s).wear;
}
// Abitanti che hanno acqua dolce: un pozzo danneggiato è salato.
export const water = (s) => RAIN + s.tiles.reduce((n, t) => n + (t.b?.type === 'pozzo' && !t.b.ruin && !t.b.dmg ? BUILDINGS.pozzo.water : 0), 0);

export function moraleFactors(s) {
  const homes = [], open = staffing(s).at;
  let smoky = 0, ruins = 0, served = 0;
  s.tiles.forEach((t, i) => {
    if (t.b?.ruin) ruins++;
    else if (t.b && BUILDINGS[t.b.type].homes) homes.push(i);
  });
  for (const i of homes) {
    if (around(i, 1).some((j) => s.tiles[j].b?.type === 'fornace' && !s.tiles[j].b.ruin && !s.tiles[j].b.off)) smoky++;
    if (around(i, 2).some((j) => s.tiles[j].b?.type === 'osteria' && !s.tiles[j].b.ruin && open[j])) served++;
  }
  const list = [['Vita sull’isola', 50]];
  if (homes.length) list.push([`Osterie (${served} case su ${homes.length})`, Math.round(28 * served / homes.length)]);
  if (countOf(s, 'campanile')) list.push(['Campanile', 10]);
  const crowd = Math.min(25, Math.round(Math.max(0, s.pop - 14) * hard(s).crowd));
  if (crowd) list.push(['Isola affollata', -crowd]);
  const dry = s.chapter >= 1 ? s.pop - water(s) : 0;
  if (dry > 0) list.push([`Senza acqua dolce: ${dry}`, -Math.min(24, 4 + dry * 2)]);
  if (s.hungry) list.push(['Manca il cibo', -30]);
  if (s.pop > housing(s)) list.push(['Gente senza casa', -12]);
  if (smoky) list.push(['Fumo della fornace', -Math.min(16, smoky * 4)]);
  if (ruins) list.push(['Rovine', -Math.min(16, ruins * 4)]);
  if (Math.round(s.mood)) list.push(['Fatti recenti', Math.round(s.mood)]);
  return { list, target: clamp(list.reduce((n, f) => n + f[1], 0), 0, 100) };
}

// Bilancio previsto per la prossima alba, per il pannello in alto.
export function dailyNet(s) {
  const net = { ducati: taxes(s) - upkeep(s), ...perGood(0), pesce: -hunger(s) };
  const { at } = staffing(s);
  s.tiles.forEach((t, i) => {
    if (!t.b) return;
    const y = yieldOf(s, i, at[i] ?? 0);
    if (!y) return;
    for (const r in y.out) net[r] += y.out[r];
    for (const r in y.use) net[r] -= y.use[r];
  });
  return net;
}

/* ---------- azioni del giocatore ---------- */

// Ogni edificio uguale costa un po' di più del precedente.
export function costOf(s, type) {
  const { cost } = BUILDINGS[type], k = 1 + hard(s).grow * s.tiles.filter((t) => t.b?.type === type).length;
  return Object.fromEntries(Object.entries(cost).map(([r, n]) => [r, r === 'vetro' ? n : Math.round(n * k)]));
}
export const affordable = (s, cost) => Object.entries(cost).every(([r, n]) => s.res[r] >= n);
const pay = (s, cost) => { for (const r in cost) s.res[r] -= cost[r]; };
const halved = (cost) => Object.fromEntries(Object.entries(cost).map(([r, n]) => [r, Math.ceil(n / 2)]));
const missing = (s, cost) => {
  const r = Object.keys(cost).find((k) => s.res[k] < cost[k]);
  return r ? `Manca: ${RES[r].name.toLowerCase()} (${Math.floor(s.res[r])} su ${cost[r]}).` : null;
};

export function check(s, tool, i) {
  const t = s.tiles[i];
  const no = (reason) => ({ ok: false, reason });
  if (!t) return no('Fuori dalla laguna.');
  if (tool === 'rialza') {
    if (s.chapter < 1) return no('Si sblocca dopo il primo capitolo.');
    if (t.h >= 4) return no('È già alla quota massima.');
    if (t.b && !t.b.ruin && !BUILDINGS[t.b.type].on.includes(t.h + 1)) return no(`${BUILDINGS[t.b.type].name}: non si può alzare.`);
    if (t.b?.ruin) return no('Prima sgombera le rovine.');
    if (t.h === 0 && !sides(i).some((j) => s.tiles[j].h > 0)) return no('Serve terra accanto.');
    const cost = RAISE[t.h], m = missing(s, cost);
    return m ? { ok: false, reason: m, cost } : { ok: true, cost };
  }
  if (tool === 'demolisci') {
    if (!t.b) return no('Qui non c’è niente da demolire.');
    if (t.b.type === 'approdo') return no('L’approdo non si tocca.');
    return { ok: true, cost: {} };
  }
  if (tool === 'ripara') {
    if (!t.b || !t.b.dmg) return no('Non è danneggiato.');
    const cost = t.b.ruin ? halved(BUILDINGS[t.b.type].cost) : { ducati: Math.ceil(t.b.dmg / 6), legna: Math.ceil(t.b.dmg / 12) };
    const m = missing(s, cost);
    return m ? { ok: false, reason: m, cost } : { ok: true, cost };
  }
  if (tool === 'raccogli') {
    if (!(t.b?.stock >= 1)) return no('Non c’è ancora pesce.');
    return capacity(s) - s.res.pesce < 1 ? no('Il magazzino del cibo è pieno.') : { ok: true, cost: {} };
  }
  const d = BUILDINGS[tool];
  if (!d || d.chapter > s.chapter) return no('Non ancora disponibile.');
  if (t.b) return no('La casella è occupata.');
  if (!d.on.includes(t.h)) return no(`Va su: ${d.on.map((l) => LEVELS[l].name.toLowerCase()).join(', ')}.`);
  if (d.max && s.tiles.filter((x) => x.b?.type === tool).length >= d.max) return no('Ne hai già costruite abbastanza.');
  const cost = costOf(s, tool), m = missing(s, cost);
  return m ? { ok: false, reason: m, cost } : { ok: true, cost };
}

export function act(s, tool, i) {
  const c = check(s, tool, i);
  if (!c.ok) return c;
  const t = s.tiles[i];
  pay(s, c.cost);
  if (tool === 'rialza') t.h++;
  else if (tool === 'demolisci') {
    if (!t.b.ruin) for (const r in BUILDINGS[t.b.type].cost) gain(s, r, Math.floor(BUILDINGS[t.b.type].cost[r] / 3));
    t.b = null;
  } else if (tool === 'ripara') { t.b.dmg = 0; t.b.ruin = false; }
  else if (tool === 'raccogli') {
    const n = Math.min(t.b.stock, capacity(s) - s.res.pesce);
    s.res.pesce += n; t.b.stock -= n; s.stats.made.pesce += n;
  } else t.b = building(tool);
  return c;
}

function gain(s, r, n) {
  if (r === 'ducati') { s.res.ducati = Math.max(0, s.res.ducati + n); return; }
  // Un premio oltre la capienza non toglie mai quello che c'è già.
  s.res[r] = n > 0 ? Math.max(s.res[r], Math.min(capacity(s), s.res[r] + n)) : Math.max(0, s.res[r] + n);
}

export const priceOf = (s, r) => RES[r].price * s.prices[r] * hard(s).price;
export function sell(s, r, n) {
  n = Math.min(Math.floor(n), Math.floor(s.res[r]));
  let got = 0;
  for (let k = 0; k < n; k++) {
    got += priceOf(s, r);
    s.prices[r] = Math.max(0.35, s.prices[r] * (RES[r].price >= 20 ? 0.98 : 0.99));
  }
  if (n > 0) { s.res[r] -= n; s.res.ducati += got; s.stats.sold[r] += n; }
  return { n: Math.max(0, n), got };
}
export const buyPrice = (s, r) => RES[r].price * s.prices[r] * 1.6;
export function buy(s, r, n) {
  let k = 0, spent = 0;
  while (k < n && s.res[r] + 1 <= capacity(s) && s.res.ducati >= buyPrice(s, r)) {
    const p = buyPrice(s, r);
    s.res.ducati -= p; spent += p; s.res[r]++; k++;
    s.prices[r] = Math.min(1.8, s.prices[r] * 1.01);
  }
  return { n: k, spent };
}

export function choose(s, k) {
  const c = EVENTS[s.pending]?.choices[k];
  if (!c || !choiceOk(s, c)) return null;
  for (const [r, n] of Object.entries(c[1])) {
    if (r === 'pop') s.pop = Math.max(2, s.pop + n);
    else if (r === 'mood') s.mood += n;
    else gain(s, r, n);
  }
  s.pending = null;
  return c[2];
}
export const choiceOk = (s, c) => Object.entries(c[1]).every(([r, n]) => n >= 0 || r === 'mood' || r === 'pop' || s.res[r] >= -n);

/* ---------- ordini da Venezia ---------- */

function newOrder(s) {
  const pool = ['pesce', 'sale', ...['vetro', 'merletto'].filter((r) => s.stats.made[r] >= 8)];
  const r = pool[Math.floor(rand(s) * pool.length)], fast = countOf(s, 'squero') > 0;
  const worth = (60 + 16 * Math.min(14, s.stats.orders)) * (0.8 + rand(s) * 0.4);
  const n = clamp(Math.round(worth / RES[r].price), 3, Math.floor(capacity(s) * 0.75));
  return { r, n, due: s.day + 6 + (fast ? 3 : 0), pay: Math.round(n * RES[r].price * hard(s).price * 1.5 * (fast ? 1.2 : 1)) };
}
export const fine = (s) => Math.min(Math.floor(s.res.ducati), Math.round(s.order.pay * 0.2));
export function deliver(s) {
  const o = s.order;
  if (!o || s.res[o.r] < o.n) return null;
  s.res[o.r] -= o.n; s.res.ducati += o.pay; s.stats.sold[o.r] += o.n; s.stats.orders++;
  s.order = null; s.nextOrder = s.day + 2 + Math.floor(rand(s) * 3);
  return o;
}

/* ---------- scorrere del tempo ---------- */

function nearPump(s) {
  const all = new Set();
  s.tiles.forEach((t, i) => { if (t.b?.type === 'idrovora' && !t.b.ruin && !t.b.off) for (const j of around(i, 2)) all.add(j); });
  return all;
}

function flood(s, out) {
  const peak = gated(s, s.forecast[0].peak);
  const soft = countOf(s, 'campanile') ? 0.6 : 1;
  const hit = [], lost = [], fish = [];
  const pumped = nearPump(s);
  s.tiles.forEach((t, i) => {
    if (!t.b || t.b.ruin) return;
    if (t.b.type === 'valle' && peak > VALLE.escape && t.b.stock >= 1) { t.b.stock = 0; fish.push(i); }
    const d = BUILDINGS[t.b.type];
    const limit = limitOf(s, i);
    if (d.immune || peak <= limit) return;
    t.b.dmg = Math.min(100, t.b.dmg + (28 + (peak - limit) * 1.4) * soft * hard(s).harm * (pumped.has(i) ? 0.5 : 1));
    hit.push(i);
    if (t.b.dmg >= 100) { t.b.ruin = true; lost.push(i); }
  });
  if (hit.length) s.stats.floods++;
  if ((s.day === FINAL_DAY && !s.finale) || (s.day === s.storm && !s.epilogo)) {
    const all = s.tiles.filter((t) => t.b && t.b.type !== 'approdo').length;
    s.granda = { peak, all, hit: hit.length, lost: lost.length };
  }
  out.push({ type: 'colmo', peak, hit, lost, fish });
}

function dawn(s, out) {
  const floats = [];
  const { at } = staffing(s);
  const peak = gated(s, s.forecast[0].peak);
  const cap = capacity(s);
  s.tiles.forEach((t, i) => {
    if (!t.b) return;
    const y = yieldOf(s, i, at[i] ?? 0, peak);
    if (!y || y.why) return;
    let k = 1;
    for (const r in y.use) k = Math.min(k, y.use[r] ? s.res[r] / y.use[r] : 1);
    for (const r in y.use) s.res[r] = Math.max(0, s.res[r] - y.use[r] * k);
    for (const r in y.out) {
      const n = y.out[r] * k;
      if (n < 0.05) continue;
      s.res[r] = Math.max(s.res[r], Math.min(cap, s.res[r] + n));
      s.stats.made[r] += n;
      floats.push({ i, r, n });
    }
  });
  s.tiles.forEach((t, i) => {
    if (t.b?.type === 'valle' && at[i]) t.b.stock = Math.min(VALLE.max, t.b.stock + (3 + t.b.stock * 0.14));
  });
  const pumped = nearPump(s);
  for (const i of pumped) if (s.tiles[i].b && !s.tiles[i].b.ruin) s.tiles[i].b.dmg = 0;
  // Riparazioni lente: un po' di legna al giorno per ogni edificio danneggiato.
  for (const t of s.tiles) if (t.b?.dmg && !t.b.ruin && s.res.legna >= 1) { s.res.legna--; t.b.dmg = Math.max(0, t.b.dmg - 20); }

  s.hungry = s.res.pesce < hunger(s);
  s.res.pesce = Math.max(0, s.res.pesce - hunger(s));
  s.res.ducati = Math.max(0, s.res.ducati + taxes(s) - upkeep(s));

  s.morale += (moraleFactors(s).target - s.morale) * 0.35;
  s.mood *= 0.8;
  const room = housing(s) - s.pop, before = s.pop;
  if (room < 0) s.pop -= Math.min(2, -room);
  else if (s.morale < 25) s.pop -= 1;
  else if (room > 0 && !s.hungry && s.morale >= 42) s.pop += Math.min(room, s.morale >= 65 ? 2 : 1);
  s.pop = Math.max(2, s.pop);

  for (const r of GOODS) {
    s.prices[r] = clamp(s.prices[r] + (1 - s.prices[r]) * hard(s).market + (rand(s) - 0.5) * 0.08, 0.35, 1.8);
    if (s.keep[r] !== null && s.res[r] > s.keep[r]) sell(s, r, s.res[r] - s.keep[r]);
  }

  if (s.granda) {
    const f = { ...s.granda, pop: s.pop, ducati: Math.floor(s.res.ducati), orders: s.stats.orders }, last = s.day === s.storm;
    f.rank = rankOf(f, last);
    s[last ? 'epilogo' : 'finale'] = f; s.granda = null;
    out.push({ type: last ? 'epilogo' : 'finale' });
  }
  s.day++;
  if (s.order && s.day > s.order.due) {
    const lost = fine(s);
    s.res.ducati -= lost; s.mood -= 10; s.stats.missed++;
    s.order = null; s.nextOrder = s.day + 2;
    out.push({ type: 'scaduto', lost });
  } else if (!s.order && s.chapter >= 2 && s.day >= s.nextOrder) { s.order = newOrder(s); out.push({ type: 'ordine' }); }
  s.forecast.shift();
  s.forecast.push({ peak: peakFor(s, s.day + FORECAST - 1), err: Math.round((rand(s) * 2 - 1) * 14) || 0 });
  if (s.day >= s.nextEvent && s.day !== FINAL_DAY && s.day !== s.storm) {
    const pool = Object.keys(EVENTS).filter((e) => !s.seen.includes(e) && EVENTS[e].choices.some((c) => choiceOk(s, c))
      && (EVENTS[e].when?.(s) ?? true) && (e !== 'dogaressa' || s.res.vetro >= 6) && (e !== 'nebbia' || seasonOf(s.day) >= 2) && (e !== 'anguille' || seasonOf(s.day) >= 2)
      && (e !== 'squerarolo' || s.chapter >= 1) && (e !== 'gabelliere' || s.res.ducati > 80));
    if (pool.length) {
      s.pending = pool[Math.floor(rand(s) * pool.length)];
      s.seen.push(s.pending);
      if (s.seen.length > 10) s.seen.shift();
    }
    s.nextEvent = s.day + 4 + Math.floor(rand(s) * 3);
  }
  out.push({ type: 'alba', floats, pop: s.pop - before });
}

export function rankOf(f, last = false) {
  const safe = f.all ? 1 - f.hit / f.all : 0;
  const points = last ? safe * 55 + Math.min(25, f.pop * 0.6) + Math.min(8, f.ducati / 300) + Math.min(12, f.orders * 0.8) - f.lost * 3 : safe * 60 + Math.min(30, f.pop) + Math.min(10, f.ducati / 60) - f.lost * 3;
  return points >= 82 ? 0 : points >= 60 ? 1 : points >= 36 ? 2 : 3;
}

export function goals(s) {
  const c = CHAPTERS[s.chapter];
  return c ? c.goals.map(([text, f]) => { const [a, b] = f(s); return { text, now: Math.min(a, b), of: b, done: a >= b }; }) : [];
}

// Avanza di `dt` giorni e restituisce ciò che è successo.
export function tick(s, dt) {
  const out = [];
  dt = Math.min(dt, 0.3);
  const before = s.t;
  s.t += dt;
  if (before < PEAK_AT && s.t >= PEAK_AT) flood(s, out);
  if (s.t >= 1) { s.t -= 1; dawn(s, out); }
  progress(s, out);
  return out;
}
export function progress(s, out = []) {
  if (s.chapter < CHAPTERS.length && goals(s).every((g) => g.done)) {
    const c = CHAPTERS[s.chapter];
    for (const r in c.reward) gain(s, r, c.reward[r]);
    out.push({ type: 'capitolo', done: s.chapter });
    s.chapter++;
  }
  return out;
}

/* ---------- salvataggi ---------- */

// Ricostruisce uno stato da dati non fidati (file importato, cloud): tiene solo campi noti.
export function restore(raw) {
  const bad = () => { throw new Error('Salvataggio non valido'); };
  if (!raw || ![1, SAVE_VERSION].includes(raw.v) || !Array.isArray(raw.tiles) || raw.tiles.length !== N * N) bad();
  const num = (v, lo = -1e9, hi = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : bad());
  const old = raw.v === 1;                  // prima di difficoltà, ordini, merletto e seconda prova
  const s = newGame(num(raw.seed) | 0, old ? 0 : Math.floor(num(raw.level, 0, DIFFICULTY.length - 1)));
  s.rng = num(raw.rng, -(2 ** 31), 2 ** 31) | 0;
  s.last = num(raw.last ?? 0, 0, 1e15);     // assente nei salvataggi più vecchi
  s.day = Math.floor(num(raw.day, 1)); s.t = num(raw.t, 0, 0.9999);
  s.pop = Math.floor(num(raw.pop, 2)); s.morale = num(raw.morale, 0, 100); s.mood = num(raw.mood, -100, 100);
  s.hungry = raw.hungry === true; s.chapter = Math.floor(num(raw.chapter, 0, CHAPTERS.length));
  s.nextEvent = num(raw.nextEvent);
  s.tiles = raw.tiles.map((t) => ({
    h: Math.floor(num(t?.h, 0, 4)),
    b: t.b ? (Object.hasOwn(BUILDINGS, t.b.type) ? { type: t.b.type, dmg: num(t.b.dmg, 0, 100), ruin: t.b.ruin === true, off: t.b.off === true, ...(t.b.type === 'valle' && { stock: num(t.b.stock, 0, VALLE.max) }) } : bad()) : null,
  }));
  const or0 = (v) => (old ? v ?? 0 : v);
  for (const r in s.res) s.res[r] = num(or0(raw.res?.[r]), 0);
  for (const r of GOODS) {
    s.prices[r] = num(old ? raw.prices?.[r] ?? 1 : raw.prices?.[r], 0.35, 1.8);
    s.keep[r] = raw.keep?.[r] == null ? null : num(raw.keep[r], 0);
    s.stats.sold[r] = num(or0(raw.stats?.sold?.[r]), 0); s.stats.made[r] = num(or0(raw.stats?.made?.[r]), 0);
  }
  s.stats.floods = num(raw.stats.floods, 0);
  s.stats.orders = num(or0(raw.stats.orders), 0); s.stats.missed = num(or0(raw.stats.missed), 0);
  s.nextOrder = num(or0(raw.nextOrder), 0);
  // Chi ha già giocato oltre l'Acqua Granda ha comunque quasi due anni per prepararsi alla seconda prova.
  s.storm = old ? Math.max(STORM_DAY, FINAL_DAY + SEASON_DAYS * 4 * Math.ceil((s.day + 50 - FINAL_DAY) / (SEASON_DAYS * 4))) : num(raw.storm, STORM_DAY);
  s.order = raw.order ? { r: GOODS.includes(raw.order.r) ? raw.order.r : bad(), n: num(raw.order.n, 1), due: num(raw.order.due), pay: num(raw.order.pay, 0) } : null;
  if (!Array.isArray(raw.forecast) || raw.forecast.length !== FORECAST) bad();
  s.forecast = raw.forecast.map((f) => ({ peak: num(f?.peak, -20, 300), err: num(f?.err, -50, 50) }));
  s.pending = Object.hasOwn(EVENTS, raw.pending ?? '') ? raw.pending : null;
  s.seen = (Array.isArray(raw.seen) ? raw.seen : []).filter((e) => Object.hasOwn(EVENTS, e));
  const pick = (o, keys) => (o ? Object.fromEntries(keys.map((k) => [k, num(k === 'orders' ? o[k] ?? 0 : o[k])])) : null);
  s.granda = old && raw.finale ? null : pick(raw.granda, ['peak', 'all', 'hit', 'lost']);
  s.finale = pick(raw.finale, ['peak', 'all', 'hit', 'lost', 'pop', 'ducati', 'orders', 'rank']);
  s.epilogo = pick(raw.epilogo, ['peak', 'all', 'hit', 'lost', 'pop', 'ducati', 'orders', 'rank']);
  for (const f of [s.finale, s.epilogo]) if (f) f.rank = clamp(Math.floor(f.rank), 0, 3);
  return s;
}
