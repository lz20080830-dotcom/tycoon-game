// sound.js — small synthesized effects, no audio files: a coin's blip
// when a sale lands, a soft thunk for building, a low buzz for a move
// the till refuses, and a short jingle when the day is counted. The
// context is created lazily on the first user gesture, as browsers ask.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function ensureContext() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type = 'sine', gainPeak = 0.12, when = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(gainPeak, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

export function playCoin() {
  tone(1180, 1560, 0.09, 'square', 0.05);
}

export function playBuild() {
  tone(220, 130, 0.14, 'triangle', 0.16);
  tone(330, 330, 0.08, 'sine', 0.08, 0.05);
}

export function playRefused() {
  tone(140, 110, 0.16, 'sawtooth', 0.06);
}

export function playDayEnd() {
  tone(523, 523, 0.12, 'triangle', 0.1);
  tone(659, 659, 0.12, 'triangle', 0.1, 0.11);
  tone(784, 784, 0.2, 'triangle', 0.1, 0.22);
}
