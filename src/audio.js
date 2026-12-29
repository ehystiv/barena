// Suoni sintetizzati: una musica d'ambiente lenta e pochi effetti, tutti nella stessa tonalità (Re maggiore).
const VOLUME = 0.6, BAR = 9;            // secondi per accordo
const CHORDS = [
  [146.8, 220, 277.2, 370],             // Re maj7
  [123.5, 185, 220, 293.7],             // Si m7
  [98, 146.8, 246.9, 370],              // Sol maj7
  [110, 164.8, 220, 293.7],             // La sus4
];
const TUNE = [293.7, 329.6, 370, 440, 493.9, 587.3];
let ac = null, master = null, tone = null, echo = null, on = false, next = 0, bar = 0, step = 2;

export function start(sound) {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 600; tone.Q.value = 0.3; tone.connect(master);
    echo = ac.createDelay(1); echo.delayTime.value = 0.62;
    const back = ac.createGain(), wet = ac.createGain(); back.gain.value = 0.35; wet.gain.value = 0.4;
    echo.connect(back).connect(echo); echo.connect(wet).connect(master);
    setInterval(compose, 1000);
  }
  ac.resume(); mute(!sound); compose();
}
export function mute(m) { on = !m; if (ac) master.gain.setTargetAtTime(m ? 0 : VOLUME, ac.currentTime, 0.3); }
export function sleep(hidden) { if (ac) { if (hidden) ac.suspend(); else ac.resume(); } }
/** Con l'acqua alta la musica si fa un po' più chiara. */
export function tide(k) { if (ac) tone.frequency.setTargetAtTime(500 + k * 500, ac.currentTime, 2); }

// Prepara un accordo alla volta, poco prima che serva.
function compose() {
  if (!on || ac.state !== 'running') return;
  next = Math.max(next, ac.currentTime + 0.1);
  if (next > ac.currentTime + 2) return;
  for (const f of CHORDS[bar % CHORDS.length]) pad(f, next);
  // Poche note sparse, a passi vicini, con qualche battuta di silenzio.
  if (bar % 4 !== 3) for (let k = 0; k < 4; k++) if (Math.random() < 0.6) {
    step = Math.max(0, Math.min(TUNE.length - 1, step + Math.floor(Math.random() * 3) - 1));
    pluck(TUNE[step], 2.6, 0.045, next - ac.currentTime + 1 + k * 2 + Math.random() * 0.15, true);
  }
  next += BAR; bar++;
}
function pad(f, t) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.value = f; o.detune.value = Math.random() * 8 - 4;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + 3.5);
  g.gain.setValueAtTime(0.045, t + BAR - 2); g.gain.linearRampToValueAtTime(0, t + BAR + 2.5);
  o.connect(g).connect(tone); o.start(t); o.stop(t + BAR + 2.6);
}
function pluck(f, len, vol, delay = 0, wet = false) {
  if (!ac || !on) return;
  const t = ac.currentTime + delay;
  for (const [m, v] of [[1, 1], [2, 0.18]]) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = f * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len / m);
    o.connect(g).connect(master); if (wet) g.connect(echo);
    o.start(t); o.stop(t + len / m);
  }
}
export const play = {
  alba: () => { pluck(440, 2, 0.04, 0, true); pluck(587.3, 2.4, 0.035, 0.25, true); },
  posa: () => pluck(146.8, 0.3, 0.13),
  no: () => pluck(110, 0.25, 0.09),
  moneta: () => { pluck(587.3, 0.35, 0.05); pluck(880, 0.45, 0.04, 0.07); },
  capitolo: () => [293.7, 370, 440, 587.3].forEach((f, i) => pluck(f, 2.4, 0.07, i * 0.2, true)),
  allarme: () => { pluck(220, 1.6, 0.11, 0, true); pluck(174.6, 2, 0.11, 0.45, true); },
};
