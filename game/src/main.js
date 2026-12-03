// main.js — the day clock and the screen flow of Sunnyshore Strip.
// It owns the canvas, runs the crowd while the sun is up, closes the books
// when the day runs out, and turns clicks from input.js into economy rules.

import { stepCrowd } from './crowd.js';
import {
  build, demolish, fireStaff, hireStaff, newGame, restock, restockAll,
  setPriceLevel, settleDay, unlockPlot, upgrade,
} from './economy.js';
import { drawGame } from './render.js';
import { bindInput } from './input.js';
import { sfx } from './audio.js';
import { makeShotGame } from './shots.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 11);
const state = shotName ? makeShotGame(seed, shotName) : newGame(seed);
window.__strip = state;

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

function fit() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(800 * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

function banner(msg) {
  state.banner = msg;
  state.bannerT = 2.6;
}

function dispatch(action, data) {
  if (action === 'mute') { state.muted = !state.muted; return; }
  if (state.screen === 'title') {
    if (action === 'start' || action === 'enter') { state.screen = 'play'; sfx.pop(state); }
    return;
  }
  if (state.screen === 'profit') {
    if (action === 'continue' || action === 'enter') { state.screen = 'play'; sfx.pop(state); }
    return;
  }
  switch (action) {
    case 'pause': state.paused = !state.paused; break;
    case 'speed': state.speed = state.speed === 1 ? 3 : 1; sfx.pop(state); break;
    case 'plot': state.selected = data; sfx.pop(state); break;
    case 'deselect': state.selected = -1; break;
    case 'build':
      if (build(state, state.selected, data)) { sfx.build(state); banner(`${data} stall raised`); }
      else { sfx.error(state); banner('Not enough money for that stall'); }
      break;
    case 'unlock':
      if (unlockPlot(state, data)) { sfx.build(state); banner('A new plot joins the strip'); }
      else { sfx.error(state); banner('Not enough money for that plot'); }
      break;
    case 'upgrade':
      if (upgrade(state, data)) { sfx.build(state); banner('Upgraded — more appeal, bigger shelves'); }
      else { sfx.error(state); banner('Not enough money to upgrade'); }
      break;
    case 'demolish':
      demolish(state, data);
      sfx.pop(state);
      banner('Stall demolished — the plot is clear');
      break;
    case 'restock': {
      const spent = restock(state, data);
      if (spent > 0) { sfx.coin(state); banner(`Shelves restocked for $${Math.round(spent)}`); }
      else { sfx.error(state); banner('Nothing to restock, or no money for stock'); }
      break;
    }
    case 'restockAll': {
      const spent = restockAll(state);
      if (spent > 0) { sfx.coin(state); banner(`Every shelf restocked for $${Math.round(spent)}`); }
      else { sfx.error(state); banner('Shelves are full, or no money for stock'); }
      break;
    }
    case 'price':
      setPriceLevel(state, data.type, data.level);
      sfx.pop(state);
      break;
    case 'hire':
      if (hireStaff(state)) { sfx.pop(state); banner('A new hand joins the crew — counters run faster'); }
      else { sfx.error(state); banner('The crew is full at four hands'); }
      break;
    case 'fire':
      if (fireStaff(state)) { sfx.pop(state); banner('A hand leaves the crew'); }
      break;
    default: break;
  }
}
bindInput(canvas, dispatch);

const seenEffects = new Set();
let last = performance.now();

function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  const now = nowMs / 1000;
  if (state.screen === 'play' && !state.paused && !shotName) {
    state.timeLeft -= dt * state.speed;
    for (let k = 0; k < state.speed; k++) stepCrowd(state, dt);
    for (const e of state.effects) {
      if (!seenEffects.has(e)) {
        seenEffects.add(e);
        if (e.kind === 'coin') sfx.coin(state);
      }
    }
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.timeLeft <= 0) {
      settleDay(state);
      state.screen = 'profit';
      state.selected = -1;
      sfx.dayEnd(state);
    }
  }
  drawGame(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
