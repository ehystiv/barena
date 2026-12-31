import { N, DAY_SECONDS, BUILDINGS, CHAPTERS, DIFFICULTY, FINAL_DAY, RES, SEASONS } from './data.js';
import * as S from './sim.js';
import { View } from './render.js';
import * as UI from './ui.js';
import { store, prefs, onOtherTab } from './session.js';
import { Cloud } from './cloud.js';
import * as Audio from './audio.js';

const { $ } = UI;
const cv = $('laguna');
const view = new View(cv);
const ui = { speed: 1, tool: null, selected: -1, playing: false };
const queue = [];                       // finestre in attesa, una alla volta
let s = null, bar = -1, lastSpeed = 1, frozen = false;

/* ---------- avvio ---------- */

let saved = null;
try { const raw = await store.load(); if (raw) saved = S.restore(raw); } catch { UI.toast('Il salvataggio precedente non è leggibile.', true); }
s = saved ?? S.newGame(20);
if (!saved) s.t = 0.74;
let written = saved ? body(saved) : '';
function title() { $('continua').hidden = !saved; $('nuova').classList.toggle('pieno', !saved); }
title();

function enter(state, fresh) {
  s = state; bar = -1; queue.length = 0;
  Object.assign(ui, { playing: true, tool: null, selected: -1, speed: 1 });
  view.water = null; view.floats = []; view.fit();
  document.body.classList.remove('titolo');
  $('capitolo').open = innerWidth > 1000;
  Audio.start(prefs.sound);
  $('finestra').close();
  if (fresh) { save(); cloud.push(); UI.welcome(); } else if (s.pending) queue.push(() => UI.event(s));
  refresh();
}
$('continua').onclick = () => enter(s, false);
$('nuova').onclick = () => UI.newIsland(!!saved, !!cloud.user);

let warned = false;
// `last` cambia solo se la partita è cambiata: è così che il cloud riconosce una copia intatta.
function body(x) { return JSON.stringify({ ...x, last: 0 }); }
function stamp() { const b = body(s); if (b !== written) { written = b; s.last = Date.now(); } }
async function save() {
  if (frozen) return;
  stamp();
  if (!(await store.save(s)) && !warned) { warned = true; UI.toast('Il browser non permette di salvare. Usa Esporta dal menu.', true); }
}
document.addEventListener('visibilitychange', () => {
  Audio.sleep(document.hidden);
  if (frozen) return;
  if (document.hidden) { if (ui.playing) save(); cloud.hide(); } else cloud.show(s.last);
});

/* ---------- salvataggio online ---------- */

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const calm = async () => { while ($('finestra').open || queue.length) await wait(200); };
let keep = null;                        // risposta attesa alla domanda "quale isola tieni?"
const cloud = new Cloud({
  save() { if (ui.playing) save(); return JSON.stringify(s); },
  last: () => s.last,
  blank: () => !ui.playing && !saved,
  check: (text) => { try { S.restore(JSON.parse(text)); return true; } catch { return false; } },
  async ask(text) {
    if ($('finestra').dataset.view === 'online') $('finestra').close();
    await calm();
    const there = S.restore(JSON.parse(text));
    for (;;) {                          // alcuni browser chiudono comunque la finestra con Esc: si richiede
      UI.which(s, there);
      const v = await new Promise((r) => { keep = r; });
      if (v) return v;
    }
  },
  async pull(text) {
    await calm();
    const x = S.restore(JSON.parse(text));
    written = body(x); saved = x;
    if (ui.playing) enter(x, false); else { s = x; view.water = null; title(); }
    await store.save(x);
    UI.toast('Partita online caricata.');
  },
  gone() { UI.toast('Non sei più collegato. La partita resta in questo browser.'); },
  changed() { UI.cover(cloud); if ($('finestra').open && $('finestra').dataset.view === 'online' && cloud.user) UI.online(cloud); },
});
UI.cover(cloud);
cloud.start(saved ? s.last : NaN);
onOtherTab(() => { frozen = true; cloud.on = false; cloud.user = null; ui.speed = 0; Audio.mute(true); UI.elsewhere(); });

const problem = (e) => (/blocked/.test(e.code) ? 'Il browser ha bloccato la finestra di Google. Consentila e riprova.' : /closed|cancelled/.test(e.code) ? 'Accesso annullato.' : 'Non riuscito. Riprova.');
async function attempt(job, view_, message) {
  UI.outcome('', false);
  try {
    await job();
    if ($('finestra').dataset.view === view_) $('finestra').close();
    UI.toast(message);
  } catch (e) { console.warn(e.code || e.message); UI.outcome(problem(e)); }
}

/* ---------- ciclo ---------- */

let prev = performance.now(), hudIn = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
  if (ui.playing && !frozen) {
    cloud.tick(dt);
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
      if (e.fish.length) { UI.toast('La marea ha superato gli argini della valle: il pesce è scappato.', true); for (const i of e.fish) view.float(i, 'Vuota', '#ff9a86'); }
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
      if (s.day === s.storm - 3) UI.toast('Mancano tre giorni all’ultima marea.', true);
      if (s.pending) queue.push(() => UI.event(s));
      save();
    } else if (e.type === 'capitolo') {
      if (e.done < CHAPTERS.length - 1) { Audio.play.capitolo(); queue.push(() => UI.chapterDone(s, e.done)); }
      save();
    } else if (e.type === 'finale' || e.type === 'epilogo') { Audio.play.capitolo(); queue.push(() => UI.finale(s, e.type === 'epilogo')); }
    else if (e.type === 'ordine') UI.toast(`Da Venezia chiedono ${s.order.n} di ${RES[s.order.r].name.toLowerCase()}.`);
    else if (e.type === 'scaduto') UI.toast(`Ordine mancato: ${e.lost} ducati di penale.`, true);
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
  else {
    ui.selected = ui.selected === i ? -1 : i;
    if (ui.selected >= 0 && innerWidth <= 1000) $('capitolo').open = false;   // sul telefono coprirebbero la scheda
    refresh();
  }
}

const actions = {
  speed: (v) => setSpeed(+v),
  tool: (t) => setTool(t),
  close: () => { ui.selected = -1; refresh(); },
  do: (t) => { perform(t, ui.selected); if (t === 'demolisci') ui.selected = -1; refresh(); },
  toggle: () => { const b = s.tiles[ui.selected].b; b.off = !b.off; refresh(); },
  market: () => UI.market(s),
  people: () => UI.people(s),
  deliver: () => { const o = S.deliver(s); if (!o) return; Audio.play.moneta(); UI.toast(`Ordine consegnato: +${o.pay} ducati.`); react(S.progress(s)); save(); refresh(); },
  level: () => { s.level = (s.level + 1) % DIFFICULTY.length; save(); UI.menu(s, prefs.sound, cloud); refresh(); },
  menu: () => UI.menu(s, prefs.sound, cloud),
  help: () => UI.welcome(),
  dismiss: () => $('finestra').close(),
  restart: () => UI.newIsland(true, !!cloud.user),
  fresh: (k) => enter(S.newGame(undefined, +k), true),
  sound: () => { prefs.sound = !prefs.sound; Audio.mute(!prefs.sound); UI.menu(s, prefs.sound, cloud); },
  sell: (r, n) => { const x = S.sell(s, r, +n); if (x.n) Audio.play.moneta(); react(S.progress(s)); UI.market(s); refresh(); },
  buy: (r, n) => { if (S.buy(s, r, +n).n) Audio.play.moneta(); UI.market(s); refresh(); },
  choose: (k) => { const text = S.choose(s, +k); if (text) { $('finestra').close(); UI.toast(text); react(S.progress(s)); save(); refresh(); } },
  online: () => {
    UI.online(cloud);
    // La finestra di Google va aperta nel clic: la libreria deve essere già pronta.
    if (!cloud.user) cloud.load().then(() => UI.outcome(''), () => UI.outcome('Nessun collegamento. Riprova più tardi.', false));
  },
  login: () => attempt(() => cloud.signIn(), 'login', 'Accesso riuscito.'),
  cloudsave: () => cloud.push(),
  logout: async () => { $('finestra').close(); try { await cloud.signOut(); UI.toast('Sei uscito. La partita resta in questo browser.'); } catch { UI.toast('Non riuscito. Riprova.', true); } },
  erase: () => UI.erase(),
  eraseyes: () => attempt(() => cloud.erase(), 'erase', 'Dati online cancellati.'),
  keep: (v) => { const r = keep; keep = null; $('finestra').close(); r?.(v); },
  reload: () => location.reload(),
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
$('finestra').addEventListener('close', () => { const r = keep; keep = null; r?.(null); if (frozen) { UI.elsewhere(); return; } if (ui.playing && s.pending && !queue.length) queue.push(() => { if (s.pending) UI.event(s); }); });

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
