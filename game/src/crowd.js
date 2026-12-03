// crowd.js — the visitors of Sunnyshore Strip: where they stroll, what
// they fancy, where they queue and when they give up and walk off.
// The promenade's geometry lives here too (plot positions, the counter
// line, the walking lanes) because the crowd is what moves through it;
// view.js reads the same numbers to draw the scene.

import { BUILDINGS, PRICE_TIERS } from './data.js';
import {
  pullOf, recordSale, serveFactor, weatherNow, wheelAura,
} from './economy.js';
import { nextFloat, chance } from './rng.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const PLOT_W = 132;
export const PLOT_GAP = 14;
export const PLOT_X0 = (VIEW_W - (8 * PLOT_W + 7 * PLOT_GAP)) / 2;
export const PLOT_BASE_Y = 470;   // where a building's counter stands
export const QUEUE_Y = 522;       // the line in front of the counters
export const LANE_Y = [566, 606]; // strolling lanes on the deck

export function plotCentreX(index) {
  return PLOT_X0 + index * (PLOT_W + PLOT_GAP) + PLOT_W / 2;
}

const SHIRTS = ['#d1495b', '#30638e', '#f2a541', '#5da05d', '#7d5ba6', '#2aa8a0', '#e5e5e5', '#c97b2d'];
const BASE_SPAWN_SECONDS = 1.15;
const MAX_FOLK = 30;
const PATIENCE = 16;

export function createCrowd() {
  return { folk: [], popups: [], spawnIn: 0.4 };
}

export function queueLength(crowd, plotIndex) {
  let n = 0;
  for (const c of crowd.folk) {
    if (c.target === plotIndex && (c.mood === 'queue' || c.mood === 'served')) n++;
  }
  return n;
}

// What the crowds fancy right now, kind by kind: the weather's bend,
// the price tier's pull, and how strongly the stalls of that kind draw.
function wantWeights(game) {
  const weather = weatherNow(game);
  const weights = {};
  for (const type in BUILDINGS) {
    if (type === 'wheel') continue;
    let pull = 0;
    for (const plot of game.plots) {
      if (plot.building && plot.building.type === type) pull += pullOf(plot.building);
    }
    if (pull === 0) continue;
    weights[type] = weather.demand[type] * PRICE_TIERS[game.tiers[type]].want * pull;
  }
  return weights;
}

// The best counter of a kind to head for: strongest pull, shortest
// queue, and it must still have something on the shelf.
function bestCounter(game, crowd, type) {
  let best = -1;
  let bestScore = -Infinity;
  for (let i = 0; i < game.plots.length; i++) {
    const b = game.plots[i].building;
    if (!b || b.type !== type || b.stock <= 0) continue;
    const score = pullOf(b) - 0.18 * queueLength(crowd, i);
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

function spawnOne(game, crowd) {
  const rng = game.rng;
  const fromLeft = chance(rng, 0.5);
  const weights = wantWeights(game);
  let want = null;
  let total = 0;
  for (const key in weights) total += weights[key];
  if (total > 0) {
    let roll = nextFloat(rng) * total;
    for (const key in weights) {
      roll -= weights[key];
      if (roll <= 0) { want = key; break; }
    }
  }
  const customer = {
    x: fromLeft ? -24 : VIEW_W + 24,
    y: LANE_Y[Math.floor(nextFloat(rng) * LANE_Y.length)],
    dir: fromLeft ? 1 : -1,
    speed: 52 + nextFloat(rng) * 34,
    want,
    mood: want ? 'seek' : 'stroll',
    target: -1,
    slot: 0,
    wait: 0,
    serve: 0,
    shirt: SHIRTS[Math.floor(nextFloat(rng) * SHIRTS.length)],
    bob: nextFloat(rng) * Math.PI * 2,
  };
  if (want) {
    customer.target = bestCounter(game, crowd, want);
    if (customer.target === -1) customer.mood = 'disappointed';
  }
  crowd.folk.push(customer);
}

function leave(crowd, customer, unhappy, game) {
  customer.mood = 'leaving';
  customer.target = -1;
  if (unhappy) {
    game.missed += 1;
    crowd.popups.push({ x: customer.x, y: customer.y - 46, text: '…', t: 0, kind: 'sad' });
  }
}

// Assign queue slots per counter, front of the queue first (the order
// customers joined is the order of the folk array).
function assignSlots(crowd) {
  const next = {};
  for (const c of crowd.folk) {
    if (c.mood !== 'queue' && c.mood !== 'served') continue;
    c.slot = next[c.target] || 0;
    next[c.target] = c.slot + 1;
  }
}

export function updateCrowd(game, crowd, dt) {
  const weather = weatherNow(game);

  // New arrivals, thinned or thickened by the weather and the wheels.
  crowd.spawnIn -= dt;
  if (crowd.spawnIn <= 0 && crowd.folk.length < MAX_FOLK) {
    spawnOne(game, crowd);
    const pace = BASE_SPAWN_SECONDS / (weather.footfall * wheelAura(game));
    crowd.spawnIn = pace * (0.6 + nextFloat(game.rng) * 0.8);
  }

  assignSlots(crowd);

  for (const c of crowd.folk) {
    c.bob += dt * 6;
    if (c.mood === 'stroll' || c.mood === 'leaving' || c.mood === 'disappointed') {
      c.x += c.dir * c.speed * dt;
      if (c.mood === 'disappointed') {
        // Heading for a stall that turned out to be bare: drift to the
        // nearest end and off, counted as a miss on the way out.
        if (!c.counted) { c.counted = true; game.missed += 1; }
        c.dir = c.x < VIEW_W / 2 ? -1 : 1;
      }
    } else if (c.mood === 'seek') {
      const plot = game.plots[c.target];
      if (!plot || !plot.building || plot.building.stock <= 0) {
        // The shelf emptied on the way over: try another counter of the
        // same kind, else give up.
        const other = bestCounter(game, crowd, c.want);
        if (other === -1) leave(crowd, c, true, game);
        else c.target = other;
      } else {
        const tx = plotCentreX(c.target);
        const dx = tx - c.x;
        if (Math.abs(dx) < 6 && Math.abs(c.y - QUEUE_Y) < 8) {
          c.mood = 'queue';
          c.y = QUEUE_Y;
        } else {
          c.x += Math.sign(dx) * Math.min(Math.abs(dx), c.speed * 1.25 * dt);
          c.y += Math.sign(QUEUE_Y - c.y) * Math.min(Math.abs(QUEUE_Y - c.y), c.speed * dt);
        }
      }
    } else if (c.mood === 'queue') {
      const tx = plotCentreX(c.target) - c.slot * 22;
      const dx = tx - c.x;
      c.x += Math.sign(dx) * Math.min(Math.abs(dx), 95 * dt);
      c.wait += dt;
      if (c.wait > PATIENCE) {
        leave(crowd, c, true, game);
      } else if (c.slot === 0 && Math.abs(dx) < 4) {
        const b = game.plots[c.target].building;
        c.mood = 'served';
        c.serve = 1.5 * serveFactor(game) / (1 + 0.15 * (b.level - 1));
      }
    } else if (c.mood === 'served') {
      c.serve -= dt;
      if (c.serve <= 0) {
        const b = game.plots[c.target].building;
        const price = b ? recordSale(game, b) : 0;
        if (price > 0) {
          crowd.popups.push({ x: c.x, y: PLOT_BASE_Y - 128, text: `+$${price}`, t: 0, kind: 'coin' });
          leave(crowd, c, false, game);
        } else {
          leave(crowd, c, true, game);
        }
      }
    }
  }

  crowd.folk = crowd.folk.filter((c) => c.x > -60 && c.x < VIEW_W + 60);

  for (const p of crowd.popups) {
    p.t += dt;
    p.y -= 26 * dt;
  }
  crowd.popups = crowd.popups.filter((p) => p.t < 1.15);
}
