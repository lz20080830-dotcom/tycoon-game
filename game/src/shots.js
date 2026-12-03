// shots.js — the screenshot scenes. Each one builds a real game state with
// the ordinary rules (buildings raised through economy.js, customers
// stepped through crowd.js) and freezes it, so every screenshot is a true
// render of the game mid-play, never a mock-up.

import { DAY_SECONDS } from './config.js';
import { stepCrowd } from './crowd.js';
import { build, newGame, settleDay, stockCapOf, unlockPlot, upgrade } from './economy.js';

function stockUp(state, i, frac = 0.8) {
  const b = state.plots[i].building;
  if (b) b.stock = Math.round(stockCapOf(state, i) * frac);
}

function settleCrowd(state, seconds) {
  const dt = 1 / 30;
  for (let t = 0; t < seconds; t += dt) stepCrowd(state, dt);
}

// A busy day-6 strip in the sun: six plots built, queues forming, a coin
// in the air. This is the cover.
function shotCover(state) {
  state.money = 3000; // building money; the scene's till is set at the end
  build(state, 0, 'burger');
  upgrade(state, 0);
  build(state, 2, 'icecream');
  upgrade(state, 2);
  upgrade(state, 2);
  build(state, 3, 'gifts');
  unlockPlot(state, 4);
  build(state, 4, 'arcade');
  unlockPlot(state, 5);
  build(state, 5, 'wheel');
  // plot 1 already holds the starter lemonade stand; raise it a level.
  upgrade(state, 1);
  stockUp(state, 0, 0.75);
  stockUp(state, 1, 0.6);
  stockUp(state, 2, 0.85);
  stockUp(state, 3, 0.5);
  stockUp(state, 4, 0.9);
  state.staff = 2;
  state.day = 6;
  state.weatherToday = 0; // Sunny
  state.weatherTomorrow = 4; // Heatwave coming
  state.timeLeft = DAY_SECONDS * 0.55;
  settleCrowd(state, 21);
  state.money = 486;
  state.effects.push({ kind: 'coin', x: 418, y: 416, t: 0, ttl: 99, text: '+$5' });
  state.screen = 'play';
  state.selected = -1;
}

function shotTitle(state) {
  state.screen = 'title';
}

// Day 2: two stalls up, an empty plot selected, the build menu open with
// all six building types and their costs on show.
function shotBuild(state) {
  state.money = 400;
  build(state, 0, 'burger');
  stockUp(state, 0, 0.7);
  stockUp(state, 1, 0.8);
  state.day = 2;
  state.weatherToday = 1;
  state.weatherTomorrow = 0;
  state.timeLeft = DAY_SECONDS * 0.7;
  settleCrowd(state, 7);
  state.money = 268;
  state.screen = 'play';
  state.selected = 2;
}

// The books of day 7, rent night: a full ledger from a real settlement.
function shotProfit(state) {
  state.money = 900;
  build(state, 0, 'burger');
  build(state, 2, 'icecream');
  build(state, 3, 'gifts');
  stockUp(state, 0);
  stockUp(state, 1);
  stockUp(state, 2);
  stockUp(state, 3);
  state.staff = 2;
  state.day = 7;
  state.today = { revenue: 231, restock: 41, served: 38, turnedAway: 6 };
  state.money = 512;
  settleDay(state);
  state.screen = 'profit';
}

const SCENES = { cover: shotCover, title: shotTitle, build: shotBuild, profit: shotProfit };

export function applyShot(state, name) {
  const scene = SCENES[name] || shotCover;
  scene(state);
  state.paused = true; // frozen: the driver steps nothing, the frame is the game
  return state;
}

export function makeShotGame(seed, name) {
  const state = newGame(seed);
  return applyShot(state, name);
}
