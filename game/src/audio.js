// audio.js — tiny synthesized sound effects: no audio files, just a
// WebAudio oscillator and a few envelopes. A coin, a build thud, a pop for
// buttons and a short jingle when the day's books close.

let ctx = null;
let master = null;

function ensure(state) {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

function blip(state, freq, dur, type = 'sine', vol = 1, slide = 0) {
  if (state.muted || !ensure(state)) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  coin(state) { blip(state, 1320, 0.09, 'square', 0.35); setTimeout(() => blip(state, 1760, 0.12, 'square', 0.3), 35); },
  build(state) { blip(state, 160, 0.16, 'triangle', 0.9, -60); setTimeout(() => blip(state, 240, 0.1, 'triangle', 0.5), 60); },
  pop(state) { blip(state, 520, 0.06, 'sine', 0.5, 160); },
  error(state) { blip(state, 140, 0.18, 'sawtooth', 0.4, -40); },
  dayEnd(state) {
    blip(state, 523, 0.14, 'triangle', 0.6);
    setTimeout(() => blip(state, 659, 0.14, 'triangle', 0.6), 120);
    setTimeout(() => blip(state, 784, 0.22, 'triangle', 0.6), 240);
  },
};
