import { N, DAY_SECONDS, BUILDINGS, FINAL_DAY, RES, SEASONS } from './data.js';
import * as S from './sim.js';
import { View } from './render.js';
import * as UI from './ui.js';
import { openSession, prefs } from './session.js';
import * as Audio from './audio.js';

const { $ } = UI;
const cv = $('laguna');
const view = new View(cv);
const ui = { speed: 1, tool: null, selected: -1, playing: false };
const queue = [];                       // finestre in attesa, una alla volta
const session = await openSession();
let s = null, bar = -1, lastSpeed = 1;

/* ---------- avvio ---------- */

let saved = null;
try { const raw = await session.store.load(); if (raw) saved = S.restore(raw); } catch { UI.toast('Il salvataggio precedente non è leggibile.', true); }
s = saved ?? S.newGame(20);
if (saved) { $('continua').hidden = false; } else { $('nuova').classList.add('pieno'); s.t = 0.74; }

function enter(state, fresh) {
  s = state; bar = -1; queue.length = 0;
  Object.assign(ui, { playing: true, tool: null, selected: -1, speed: 1 });
  view.water = null; view.floats = []; view.fit();
  document.body.classList.remove('titolo');
  $('capitolo').open = innerWidth > 1000;
  Audio.start(prefs.sound);
  $('finestra').close();
  if (fresh) { save(); UI.welcome(); } else if (s.pending) queue.push(() => UI.event(s));
  refresh();
}
$('continua').onclick = () => enter(s, false);
$('nuova').onclick = () => (saved ? UI.confirmRestart() : enter(S.newGame(), true));

let warned = false;
async function save() {
  if (!(await session.store.save(s)) && !warned) { warned = true; UI.toast('Il browser non permette di salvare. Usa Esporta dal menu.', true); }
}
addEventListener('visibilitychange', () => { if (document.hidden && ui.playing) save(); });

/* ---------- ciclo ---------- */

let prev = performance.now(), hudIn = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
  if (ui.playing) {
    if (!$('finestra').open) {
      if (queue.length) queue.shift()();
      else if (ui.speed) react(S.tick(s, (dt * ui.speed) / DAY_SECONDS));
    }
    if ((hudIn -= dt) <= 0) { hudIn = 0.2; refresh(); }
  }
  view.tool = ui.tool; view.selected = ui.selected;
  view.draw(s, now / 1000, dt);
  requestAnimationFrame(frame);
}

function refresh() {
  if (bar !== s.chapter) { bar = s.chapter; UI.buildBar(s); }
  UI.hud(s, ui); UI.hint(s, ui, view.hover);
  Audio.tide(Math.max(0, Math.min(1, (S.tideNow(s) + 20) / 200)));
}

function react(events) {
  for (const e of events) {
    if (e.type === 'colmo') {
      if (e.hit.length) {
        Audio.play.allarme();
        UI.toast(`Acqua alta a ${e.peak} cm: ${e.hit.length} edifici allagati${e.lost.length ? `, ${e.lost.length} perduti` : ''}.`, true);
        for (const i of e.hit) view.float(i, e.lost.includes(i) ? 'Crollato' : 'Allagato', '#ff9a86');
      }
    } else if (e.type === 'alba') {
      Audio.play.alba();
      for (const f of e.floats) view.float(f.i, `+${f.n.toFixed(1).replace('.', ',')}`, RES[f.r].color === '#8a5a35' ? '#d9a878' : f.r === 'vetro' ? '#f29ab9' : f.r === 'pesce' ? '#a8e0e6' : '#ffffff');
      if (e.pop > 0) UI.toast(e.pop === 1 ? 'È arrivata una persona nuova.' : `Sono arrivate ${e.pop} persone.`);
      if (e.pop < 0) UI.toast(e.pop === -1 ? 'Una persona ha lasciato l’isola.' : `${-e.pop} persone hanno lasciato l’isola.`, true);
      if (s.hungry) UI.toast('Non c’era cibo per tutti.', true);
      const next = S.forecastAt(s, 1);
      if (next.peak > 100) UI.toast(`Domani acqua alta: ${next.peak} cm.`, true);
      if ((s.day - 1) % 7 === 0) UI.toast(`${SEASONS[S.seasonOf(s.day)]}.`);
      if (s.day === FINAL_DAY - 3) UI.toast('Mancano tre giorni all’Acqua Granda.', true);
      if (s.pending) queue.push(() => UI.event(s));
      save();
    } else if (e.type === 'capitolo') {
      if (e.done < 3) { Audio.play.capitolo(); queue.push(() => UI.chapterDone(e.done)); }
      save();
    } else if (e.type === 'finale') { Audio.play.capitolo(); queue.push(() => UI.finale(s)); }
  }
}

/* ---------- comandi ---------- */

function setTool(t) { ui.tool = ui.tool === t ? null : t; ui.selected = -1; refresh(); }
function setSpeed(v) { if (v) lastSpeed = v; ui.speed = v; refresh(); }

function perform(tool, i) {
  const c = S.act(s, tool, i);
  if (!c.ok) { Audio.play.no(); UI.toast(c.reason, true); return; }
  Audio.play.posa();
  react(S.progress(s));
  // Uno strumento che non ci si può più permettere si posa da solo.
  if (ui.tool && BUILDINGS[ui.tool] && !S.affordable(s, BUILDINGS[ui.tool].cost)) ui.tool = null;
  save(); refresh();
}
function tap(i) {
  if (i < 0) { ui.selected = -1; refresh(); return; }
  if (ui.tool) perform(ui.tool, i);
  else { ui.selected = ui.selected === i ? -1 : i; refresh(); }
}

const actions = {
  speed: (v) => setSpeed(+v),
  tool: (t) => setTool(t),
  close: () => { ui.selected = -1; refresh(); },
  do: (t) => { perform(t, ui.selected); if (t === 'demolisci') ui.selected = -1; refresh(); },
  toggle: () => { const b = s.tiles[ui.selected].b; b.off = !b.off; refresh(); },
  market: () => UI.market(s),
  people: () => UI.people(s),
  menu: () => UI.menu(prefs.sound),
  help: () => UI.welcome(),
  dismiss: () => $('finestra').close(),
  restart: () => UI.confirmRestart(),
  fresh: () => enter(S.newGame(), true),
  sound: () => { prefs.sound = !prefs.sound; Audio.mute(!prefs.sound); UI.menu(prefs.sound); },
  sell: (r, n) => { const x = S.sell(s, r, +n); if (x.n) Audio.play.moneta(); react(S.progress(s)); UI.market(s); refresh(); },
  buy: (r, n) => { if (S.buy(s, r, +n).n) Audio.play.moneta(); UI.market(s); refresh(); },
  choose: (k) => { const text = S.choose(s, +k); if (text) { $('finestra').close(); UI.toast(text); react(S.progress(s)); save(); refresh(); } },
  export: () => {
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }));
    a.href = url; a.download = `barena-giorno-${s.day}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  import: () => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
    f.onchange = async () => {
      try { enter(S.restore(JSON.parse(await f.files[0].text())), false); save(); UI.toast('Isola caricata.'); } catch { UI.toast('Questo file non è un salvataggio di Barena.', true); }
    };
    f.click();
  },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const [name, ...args] = b.dataset.act.split(':');
  actions[name](...args);
});
document.addEventListener('change', (e) => {
  const r = e.target.dataset?.keep;
  if (r) { s.keep[r] = e.target.value === '' ? null : +e.target.value; save(); }
});
$('finestra').addEventListener('cancel', (e) => { if ($('finestra').dataset.closable === 'false') e.preventDefault(); });
// Se il browser chiude comunque un evento senza scelta, lo si ripropone.
$('finestra').addEventListener('close', () => { if (ui.playing && s.pending && !queue.length) queue.push(() => { if (s.pending) UI.event(s); }); });

/* ---------- puntatore, tocco, tastiera ---------- */

const pts = new Map();
let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 1) moved = 0; else { moved = 99; pinch = spread(); }
});
const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.addEventListener('pointermove', (e) => {
  if (!ui.playing) return;
  const p = pts.get(e.pointerId);
  if (p) {
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 2) {
      const d = spread(), [a, b] = [...pts.values()];
      if (pinch) view.zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      pinch = d;
    } else if (moved > 7) view.pan(dx, dy);
  }
  if (e.pointerType !== 'touch') { const h = view.pick(s, e.clientX, e.clientY); if (h !== view.hover) { view.hover = h; UI.hint(s, ui, h); } }
});
const up = (e) => {
  const was = pts.delete(e.pointerId);
  if (was && e.type === 'pointerup' && ui.playing && moved <= 7 && e.button === 0) tap(view.pick(s, e.clientX, e.clientY));
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerleave', () => { view.hover = -1; });
cv.addEventListener('contextmenu', (e) => { e.preventDefault(); ui.tool = null; refresh(); });
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (ui.playing) view.zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
addEventListener('resize', () => { view.resize(); if (!ui.playing) view.fit(); });

addEventListener('keydown', (e) => {
  if (!ui.playing || $('finestra').open || e.metaKey || e.ctrlKey || e.altKey) return;
  const onMap = document.activeElement === cv || document.activeElement === document.body;
  if (e.key === 'Escape') { ui.tool = null; ui.selected = -1; refresh(); }
  else if (e.key === ' ' && onMap) { e.preventDefault(); setSpeed(ui.speed ? 0 : lastSpeed); }
  else if (/^[1-9]$/.test(e.key)) { const b = $('cantiere').children[e.key - 1]; if (b) setTool(b.dataset.act.slice(5)); }
  else if (onMap && e.key.startsWith('Arrow')) {
    e.preventDefault();
    let x = view.hover < 0 ? 6 : view.hover % N, y = view.hover < 0 ? 6 : Math.floor(view.hover / N);
    if (e.key === 'ArrowLeft') x--; if (e.key === 'ArrowRight') x++; if (e.key === 'ArrowUp') y--; if (e.key === 'ArrowDown') y++;
    view.hover = Math.max(0, Math.min(N - 1, y)) * N + Math.max(0, Math.min(N - 1, x));
    UI.hint(s, ui, view.hover);
  } else if (onMap && e.key === 'Enter' && view.hover >= 0) tap(view.hover);
});

requestAnimationFrame(frame);
