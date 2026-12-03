// main.js — the controller: it owns the canvas, the clock and the
// screens (title, the strip by day, the profit ledger by night), wires
// input.js's actions to economy.js's moves, and steps crowd.js while a
// day runs. With ?shot=<name> it stages one of scenes.js's moments and
// holds it still, which is how the entry's screenshots are taken.

import { DAY_SECONDS } from './data.js';
import {
  createGame, buildOn, buyPlot, hireHand, restockAll, restockOn,
  setTier, settleNight, upgradeOn,
} from './economy.js';
import { createCrowd, updateCrowd, VIEW_W, VIEW_H } from './crowd.js';
import { createView, draw } from './view.js';
import { attachInput } from './input.js';
import { playBuild, playCoin, playDayEnd, playRefused } from './sound.js';
import { SCENES } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261203);

const game = createGame(seed);
const crowd = createCrowd();
const view = createView();
const ui = {
  screen: 'title',
  selected: -1,
  paused: false,
  speed: 1,
  dayT: 0,
  time: 0,
};

const shotName = params.get('shot');
if (shotName && SCENES[shotName]) {
  const scene = SCENES[shotName];
  scene.run(game, crowd);
  ui.screen = scene.screen;
  ui.selected = scene.selected;
  ui.dayT = 0.45;
  ui.time = 2.4;
}

// Keep the stage's aspect on any window: fit 1280x800 inside it.
function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.style.position = 'absolute';
  canvas.style.left = `${Math.floor((window.innerWidth - VIEW_W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - VIEW_H * scale) / 2)}px`;
}
window.addEventListener('resize', fit);
fit();

function endDay() {
  settleNight(game);
  crowd.folk = [];
  crowd.popups = [];
  ui.dayT = 0;
  ui.screen = 'profit';
  playDayEnd();
}

function ok(done) {
  if (done) playBuild();
  else playRefused();
  return done;
}

function onAction(action, arg) {
  if (action === 'start') {
    ui.screen = 'play';
    playBuild();
    return;
  }
  if (action === 'continue') {
    ui.screen = 'play';
    ui.dayT = 0;
    return;
  }
  if (ui.screen !== 'play') return;
  switch (action) {
    case 'plot': ui.selected = arg; break;
    case 'background': ui.selected = -1; break;
    case 'deselect': ui.selected = -1; break;
    case 'buyPlot': ok(buyPlot(game, arg)); break;
    case 'build': ok(buildOn(game, ui.selected, arg)); break;
    case 'restock': ok(restockOn(game, arg) > 0); break;
    case 'restockAll': ok(restockAll(game) > 0); break;
    case 'upgrade': ok(upgradeOn(game, arg)); break;
    case 'hire': ok(hireHand(game)); break;
    case 'tier': {
      const plot = game.plots[ui.selected];
      if (plot && plot.building) setTier(game, plot.building.type, arg);
      break;
    }
    case 'pause': ui.paused = !ui.paused; break;
    case 'speed1': ui.speed = 1; ui.paused = false; break;
    case 'speed3': ui.speed = 3; ui.paused = false; break;
    case 'endDay': endDay(); break;
    default: break;
  }
}

function onKey(key) {
  if (key === ' ') {
    if (ui.screen === 'title') onAction('start');
    else if (ui.screen === 'profit') onAction('continue');
    else ui.paused = !ui.paused;
  } else if (key === 'f' || key === 'F') {
    ui.speed = ui.speed === 1 ? 3 : 1;
  } else if (key === 'Escape') {
    ui.selected = -1;
  }
}

attachInput(canvas, view, onAction, onKey);

let last = performance.now();
let lastSales = 0;
let lastCoinAt = 0;

function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) {
    ui.time += rawDt;
    if (ui.screen === 'play' && !ui.paused) {
      const dt = rawDt * ui.speed;
      updateCrowd(game, crowd, dt);
      ui.dayT += dt / DAY_SECONDS;
      if (game.daySales !== lastSales) {
        lastSales = game.daySales;
        if (now - lastCoinAt > 90) {
          playCoin();
          lastCoinAt = now;
        }
      }
      if (ui.dayT >= 1) endDay();
    }
  }
  draw(ctx, view, game, crowd, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (shotName) window.__shotReady = shotName;
