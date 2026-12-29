import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/sim.js';
import { BUILDINGS, CHAPTERS, FINAL_DAY, STORM_DAY, GOODS, LEVELS, EVENTS, DIFFICULTY } from '../src/data.js';

// Giocatore automatico: ragionevole ma non perfetto. `prudente` investe nelle difese.
const SAVINGS = CHAPTERS[5].goals[2][1](S.newGame(1))[1];   // ducati chiesti dal sesto capitolo
export function play(seed, prudente = true, until = FINAL_DAY + 1, level = 1) {
  const s = S.newGame(seed, level), log = { chapters: {}, minPop: 99, broke: 0 };
  const put = (type) => {
    const spots = s.tiles.map((_, i) => i).filter((i) => S.check(s, type, i).ok);
    if (!spots.length) return false;
    const smoke = (i) => S.around(i, 1).filter((j) => (type === 'fornace' ? BUILDINGS[s.tiles[j].b?.type]?.homes : BUILDINGS[type].homes && s.tiles[j].b?.type === 'fornace')).length;
    const walled = (i) => (type === 'murazzo' ? S.sides(i).filter((j) => s.tiles[j].b && !BUILDINGS[s.tiles[j].b.type].immune).length * 4 : 0);
    const inn = (i) => S.around(i, 2).filter((j) => (type === 'osteria' ? BUILDINGS[s.tiles[j].b?.type]?.homes : s.tiles[j].b?.type === 'osteria')).length;
    const val = (i) => walled(i) + S.placeBonus(s, type, i) * 5 + (type === 'tamerici' ? -s.tiles[i].h : s.tiles[i].h) - smoke(i) * 3 + (BUILDINGS[type].homes || type === 'osteria' ? inn(i) * 0.6 : 0);
    spots.sort((a, b) => val(b) - val(a));
    return S.act(s, type, spots[0]).ok;
  };
  const raise = (h) => { const i = s.tiles.findIndex((t) => t.h === h && (h === 1 ? !t.b : t.b && !BUILDINGS[t.b.type].immune)); return i >= 0 && S.act(s, 'rialza', i).ok; };
  while (s.day < until) {
    if (s.pending) { const c = EVENTS[s.pending].choices.findIndex((x) => S.choiceOk(s, x)); S.choose(s, c); }
    const n = (t) => S.countOf(s, t), { free } = S.staffing(s), net = S.dailyNet(s);
    S.deliver(s);
    const risk = Math.max(S.forecastAt(s, 0).peak, S.forecastAt(s, 1).peak) > 105;
    s.tiles.forEach((t, i) => { if (t.b?.stock > (risk ? 1 : 60)) S.act(s, 'raccogli', i); });
    const surplus = (r, base) => { const k = Math.max(base, s.order?.r === r ? s.order.n : 0); if (s.res[r] > k) S.sell(s, r, s.res[r] - k); };
    surplus('pesce', S.capacity(s) - 5);
    surplus('sale', s.chapter >= 2 ? 30 : 0);
    surplus('vetro', s.chapter >= 3 ? 45 : 0);
    surplus('merletto', 14);
    if (s.res.legna > S.capacity(s) - 5) S.sell(s, 'legna', 10);
    for (const t of s.tiles) if (t.b?.ruin) { const i = s.tiles.indexOf(t); if (!S.act(s, 'ripara', i).ok && s.res.ducati > 300) S.act(s, 'demolisci', i); }
    const c = s.chapter;
    if (s.res.legna < 40 && s.res.ducati > 250) S.buy(s, 'legna', 10);
    if (prudente && c >= 3 && s.res.vetro < 25 && s.res.ducati > 700 && (n('campanile') < 1 || n('paratoia') < 2)) S.buy(s, 'vetro', 5);
    // Il primo desiderio possibile vince: se manca il posto alza il terreno, se mancano i soldi aspetta.
    const want = (type) => {
      if (s.tiles.some((t) => !t.b && BUILDINGS[type].on.includes(t.h))) { put(type); return true; }
      return BUILDINGS[type].on[0] > 1 && s.chapter >= 1 && s.tiles.some((t) => !t.b && t.h === 1) && (raise(1), true);
    };
    const home = S.housing(s) - s.pop < 2 && s.pop < (c >= 4 ? 38 : 26);
    const plan = [
      [n('tamerici') < 1, 'tamerici'], [n('peschiera') < 2, 'peschiera'],
      [net.pesce < 2 && free > 0, n('peschiera') <= n('orto') * 2 ? 'peschiera' : 'orto'],
      [c >= 1 && s.pop > S.water(s) - 2 && n('pozzo') < 3, 'pozzo'],
      [home, 'casone'], [home && c >= 2, 'palafitta'],
      [c >= 2 && n('valle') < 1 && free > 0, 'valle'], [c >= 1 && n('salina') < 3 && free > 1, 'salina'],
      [c >= 1 && n('osteria') < (c >= 4 ? 3 : s.pop > 14 ? 2 : 1), 'osteria'],
      [c >= 2 && n('fornace') < (c >= 3 ? 2 : 1) && s.res.legna > 25, 'fornace'],
      [n('tamerici') < 3 && free > 0, 'tamerici'], [c >= 1 && n('magazzino') < (c >= 4 ? 2 : 1), 'magazzino'],
      ...(prudente && c >= 3 ? [
        [n('campanile') < 1, 'campanile'], [n('paratoia') < 2, 'paratoia'], [c >= 4 && n('idrovora') < 1, 'idrovora'],
        [c >= 4 && n('merletti') < 2 && free > 0, 'merletti'], [c === 5 && n('squero') < 1, 'squero'], [c === 6 && n('murazzo') < 4, 'murazzo'],
      ] : []),
    ];
    if (!plan.some(([yes, type]) => yes && want(type)) && prudente && c >= 3 && (c !== 5 || n('squero') < 1 || s.res.ducati > SAVINGS + 200)) raise(2) || raise(3);
    for (const e of S.tick(s, 0.1)) if (e.type === 'capitolo') log.chapters[e.done] = s.day;
    log.minPop = Math.min(log.minPop, s.pop);
    for (const r in s.res) assert.ok(s.res[r] >= 0 && Number.isFinite(s.res[r]), `${r} valido`);
  }
  return { s, log };
}

test('ogni seme produce una mappa giocabile', () => {
  for (let seed = 1; seed < 200; seed++) {
    const s = S.newGame(seed);
    assert.equal(S.countOf(s, 'casone'), 1);
    assert.equal(S.countOf(s, 'approdo'), 1);
    assert.ok(s.tiles.filter((t) => t.h === 1 && !t.b).length > 20);
  }
});

test('stesso seme, stessa partita', () => {
  assert.deepEqual(play(7).s, play(7).s);
});

test('una partita prudente finisce la storia, e difendersi conviene', () => {
  let brave = 0, careless = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const a = play(seed), b = play(seed, false);
    assert.ok(a.s.finale, `seme ${seed}: c'è un finale`);
    assert.ok(a.log.chapters[2] < FINAL_DAY - 5, `seme ${seed}: terzo capitolo in tempo`);
    brave += a.s.finale.rank; careless += b.s.finale.rank;
  }
  assert.ok(brave < careless);
});

test('l’acqua danneggia solo chi sta sotto la quota', () => {
  const s = S.newGame(3);
  const low = s.tiles.findIndex((t) => t.h === 2 && !t.b), high = s.tiles.findIndex((t) => t.h === 3 && !t.b);
  s.tiles[low].b = { type: 'casone', dmg: 0, ruin: false, off: false };
  s.tiles[high].b = { type: 'casone', dmg: 0, ruin: false, off: false };
  s.forecast[0].peak = LEVELS[2].floods + 20;
  s.t = 0.55; S.tick(s, 0.1);
  assert.ok(s.tiles[low].b.dmg > 0);
  assert.equal(s.tiles[high].b.dmg, 0);
});

test('i premi oltre la capienza non tolgono merci', () => {
  const s = S.newGame(3);
  s.res.legna = 80; s.pending = 'relitto'; S.choose(s, 0);
  assert.equal(s.res.legna, 80);
});

test('salvataggio: andata e ritorno, e rifiuto dei dati corrotti', () => {
  const { s } = play(5);
  assert.deepEqual(S.restore(JSON.parse(JSON.stringify(s))), s);
  assert.throws(() => S.restore({}));
  const evil = JSON.parse(JSON.stringify(s)); evil.pop = '<img onerror=x>';
  assert.throws(() => S.restore(evil));
});

test('i salvataggi senza data si leggono ancora', () => {
  const old = JSON.parse(JSON.stringify(S.newGame(5))); delete old.last;
  assert.equal(S.restore(old).last, 0);
});

test('i capitoli chiedono solo edifici già sbloccati', () => {
  for (const d of Object.values(BUILDINGS)) for (const r in { ...d.out, ...d.use }) assert.ok(GOODS.includes(r));
});

test('la campagna lunga si può finire, e la difficoltà si sente', () => {
  const rank = DIFFICULTY.map(() => 0), days = DIFFICULTY.map(() => 0);
  DIFFICULTY.forEach((_, level) => {
    for (let seed = 1; seed <= 12; seed++) {
      const { s, log } = play(seed, true, STORM_DAY + 1, level);
      assert.ok(s.epilogo, `seme ${seed}: c'è la seconda prova`);
      rank[level] += s.epilogo.rank; days[level] += log.chapters[2] ?? STORM_DAY;
      if (level < 2) assert.ok(log.chapters[4], `seme ${seed}, ${DIFFICULTY[level].name}: finisce il quinto capitolo`);
    }
  });
  assert.ok(rank[2] >= rank[0] && days[2] > days[0], `${rank} ${days}`);
});

test('ordini: consegna, premio e penale', () => {
  const s = S.newGame(4);
  s.order = { r: 'sale', n: 5, due: s.day, pay: 100 };
  assert.equal(S.deliver(s), null);
  s.res.sale = 6; const before = s.res.ducati;
  assert.ok(S.deliver(s));
  assert.deepEqual([s.res.sale, s.res.ducati, s.stats.orders, s.order], [1, before + 100, 1, null]);
  s.order = { r: 'sale', n: 50, due: s.day, pay: 100 };
  const seen = []; for (let k = 0; k < 10; k++) seen.push(...S.tick(s, 0.1).map((e) => e.type));
  assert.ok(seen.includes('scaduto')); assert.equal(s.stats.missed, 1); assert.equal(s.order, null);
});

test('il murazzo alza la quota degli edifici sui lati', () => {
  const s = S.newGame(3), i = 6 * 13 + 6;
  s.tiles[i] = { h: 2, b: { type: 'casone', dmg: 0, ruin: false, off: false } };
  for (const j of S.sides(i)) s.tiles[j].b = null;
  assert.equal(S.limitOf(s, i), 100);
  s.tiles[i + 1].b = { type: 'murazzo', dmg: 0, ruin: false, off: false };
  assert.equal(S.limitOf(s, i), 125);
});

test('i salvataggi della prima versione proseguono nella nuova campagna', () => {
  const v1 = (day, chapter) => {
    const o = JSON.parse(JSON.stringify(play(5).s));
    Object.assign(o, { v: 1, day, chapter, granda: { peak: 134, all: 20, hit: 3, lost: 0 } });
    for (const k of ['level', 'order', 'nextOrder', 'storm', 'epilogo']) delete o[k];
    for (const m of [o.res, o.prices, o.keep, o.stats.sold, o.stats.made]) delete m.merletto;
    delete o.stats.orders; delete o.stats.missed; delete o.finale.orders;
    return o;
  };
  const s = S.restore(v1(50, 4));
  assert.deepEqual([s.v, s.level, s.storm, s.chapter, s.granda, s.epilogo], [2, 0, STORM_DAY, 4, null, null]);
  assert.equal(S.goals(s).length, 3);
  for (let k = 0; k < 100; k++) S.tick(s, 0.1);
  assert.equal(s.epilogo, null);
  const late = S.restore(v1(200, 4));
  assert.ok(late.storm >= 250 && S.seasonOf(late.storm) === 2 && S.seasonOf(late.storm + 1) === 3);
  assert.deepEqual(S.restore(JSON.parse(JSON.stringify(s))), s);
});

test('strutture speciali: valle, pozzo, mareografo, mulino, idrovora', () => {
  const s = S.newGame(3, 0), b = (type) => ({ type, dmg: 0, ruin: false, off: false });
  const day = (peak) => { s.forecast[0].peak = peak; s.pending = null; s.t = 0; for (let k = 0; k < 10; k++) S.tick(s, 0.100001); };
  s.tiles.forEach((t) => { t.b = null; }); s.pop = 8; s.res.pesce = 60;
  const at = (x, y, h, type) => { const i = y * 13 + x; s.tiles[i] = { h, b: b(type) }; return i; };
  at(1, 1, 4, 'casone'); at(2, 1, 4, 'casone'); at(3, 1, 4, 'casone');
  const valle = at(5, 5, 1, 'valle'), pozzo = at(7, 7, 2, 'pozzo'), mill = at(9, 1, 0, 'mulino'); s.tiles[valle].b.stock = 0;
  day(80); const one = s.tiles[valle].b.stock; day(80);
  assert.ok(s.tiles[valle].b.stock > one * 2, 'il pesce cresce sempre più in fretta');
  assert.equal(S.water(s), 24);
  assert.ok(S.yieldOf(s, mill, 1, 120).out.pesce > S.yieldOf(s, mill, 1, 60).out.pesce * 1.9);
  s.res.pesce = 20; const stock = s.tiles[valle].b.stock;
  assert.ok(S.act(s, 'raccogli', valle).ok); assert.equal(s.res.pesce, 20 + stock);
  s.tiles[valle].b.stock = 50; s.forecast[0].peak = 115; s.t = 0.55; S.tick(s, 0.1);
  assert.equal(s.tiles[valle].b.stock, 0); assert.ok(s.tiles[pozzo].b.dmg > 0); assert.equal(S.water(s), 12);
  const dry = s.tiles[pozzo].b.dmg;
  s.tiles[pozzo].b.dmg = 0; at(8, 8, 3, 'idrovora'); s.t = 0.55; S.tick(s, 0.1);
  assert.ok(Math.abs(s.tiles[pozzo].b.dmg - dry / 2) < 1e-9);
  s.t = 0.95; S.tick(s, 0.1); assert.equal(s.tiles[pozzo].b.dmg, 0);
  s.forecast[4] = { peak: 90, err: 12 }; assert.notEqual(S.forecastAt(s, 4).peak, 90);
  at(11, 11, 0, 'mareografo'); assert.deepEqual([S.forecastAt(s, 4).peak, S.forecastAt(s, 4).band], [90, 0]);
});
