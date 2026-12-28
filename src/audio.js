// Suoni sintetizzati: risacca continua, campana all'alba, piccoli tocchi per le azioni.
let ac = null, master = null, wash = null;

export function start(on) {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    const buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    wash = ac.createBiquadFilter(); wash.type = 'lowpass'; wash.frequency.value = 420;
    const g = ac.createGain(); g.gain.value = 0.16;
    const lfo = ac.createOscillator(), depth = ac.createGain();
    lfo.frequency.value = 0.13; depth.gain.value = 0.08; lfo.connect(depth).connect(g.gain); lfo.start();
    src.connect(wash).connect(g).connect(master); src.start();
  }
  ac.resume(); mute(!on);
}
export function mute(m) { if (ac) master.gain.setTargetAtTime(m ? 0 : 0.7, ac.currentTime, 0.2); }
export function tide(k) { if (ac) wash.frequency.setTargetAtTime(320 + k * 700, ac.currentTime, 1); }

function note(f, len, vol, type = 'sine', delay = 0) {
  if (!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(master); o.start(t); o.stop(t + len);
}
const bell = (f, vol, d = 0) => [[1, 1], [2.02, 0.5], [2.74, 0.35], [4.1, 0.15]].forEach(([m, v]) => note(f * m, 2.8 / m, vol * v, 'sine', d));
export const play = {
  alba: () => bell(392, 0.05),
  posa: () => { note(180, 0.12, 0.25, 'triangle'); note(120, 0.18, 0.2, 'triangle', 0.05); },
  no: () => note(130, 0.15, 0.12, 'triangle'),
  moneta: () => { note(1180, 0.15, 0.06); note(1570, 0.25, 0.06, 'sine', 0.06); },
  capitolo: () => [392, 494, 587, 784].forEach((f, i) => bell(f, 0.07, i * 0.22)),
  allarme: () => { for (let i = 0; i < 3; i++) bell(262, 0.12, i * 0.5); },
};
