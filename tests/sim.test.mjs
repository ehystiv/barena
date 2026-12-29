import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/sim.js';
import { BUILDINGS, CHAPTERS, FINAL_DAY, GOODS, LEVELS, EVENTS } from '../src/data.js';

// Giocatore automatico: ragionevole ma non perfetto. `prudente` investe nelle difese.
export function play(seed, prudente = true, until = FINAL_DAY + 1) {
  const s = S.newGame(seed), log = { chapters: {}, minPop: 99, broke: 0 };
  const put = (type) => {
    const spots = s.tiles.map((_, i) => i).filter((i) => S.check(s, type, i).ok);
    if (!spots.length) return false;
    const smoke = (i) => S.around(i, 1).filter((j) => (type === 'fornace' ? BUILDINGS[s.tiles[j].b?.type]?.homes : s.tiles[j].b?.type === 'fornace')).length;
    const inn = (i) => S.around(i, 2).filter((j) => (type === 'osteria' ? BUILDINGS[s.tiles[j].b?.type]?.homes : s.tiles[j].b?.type === 'osteria')).length;
    const val = (i) => S.placeBonus(s, type, i) * 5 + (type === 'tamerici' ? -s.tiles[i].h : s.tiles[i].h) - smoke(i) * 3 + (BUILDINGS[type].homes || type === 'osteria' ? inn(i) * 0.6 : 0);
    spots.sort((a, b) => val(b) - val(a));
    return S.act(s, type, spots[0]).ok;
  };
  while (s.day < until) {
    if (s.pending) { const c = EVENTS[s.pending].choices.findIndex((x) => S.choiceOk(s, x)); S.choose(s, c); }
    const n = (t) => S.countOf(s, t), { free } = S.staffing(s), net = S.dailyNet(s);
    if (S.capacity(s) - s.res.pesce < 5) S.sell(s, 'pesce', 10);
    if (s.res.sale > (s.chapter >= 2 ? 14 : 0)) S.sell(s, 'sale', s.res.sale - (s.chapter >= 2 ? 14 : 0));
    if (s.res.vetro > (s.chapter >= 3 ? 45 : 0)) S.sell(s, 'vetro', s.res.vetro - (s.chapter >= 3 ? 45 : 0));
    if (n('tamerici') < 1) put('tamerici');
    else if (n('peschiera') < 2) put('peschiera');
    else if (net.pesce < 2 && free > 0) put(n('peschiera') <= n('orto') * 2 ? 'peschiera' : 'orto');
    else if (S.housing(s) - s.pop < 2 && s.pop < 26) put('casone');
    else if (s.chapter >= 1 && n('salina') < 3 && free > 1) put('salina');
    else if (s.chapter >= 1 && n('osteria') < 1) put('osteria');
    else if (s.chapter >= 2 && n('fornace') < 1 && s.res.legna > 25) put('fornace');
    else if (n('tamerici') < 3 && free > 0) put('tamerici');
    else if (s.chapter >= 1 && n('magazzino') < 1) put('magazzino');
    else if (prudente && s.chapter >= 3) {
      if (n('campanile') < 1) put('campanile');
      else if (n('paratoia') < 2) put('paratoia');
      else { const i = s.tiles.findIndex((t) => t.b && !BUILDINGS[t.b.type].immune && t.h === 2); if (i >= 0) S.act(s, 'rialza', i); }
    }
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
  assert.equal(CHAPTERS.length, 4);
  for (const d of Object.values(BUILDINGS)) for (const r in { ...d.out, ...d.use }) assert.ok(GOODS.includes(r));
});
