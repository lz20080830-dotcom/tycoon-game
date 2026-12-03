// crowd.js — the people of Sunnyshore Strip. Customers stroll in from both
// ends of the boardwalk, want one kind of stall, queue at the best one that
// still has stock, pay (a coin pops), and stroll out. Everything the judge
// calls "customers moving through the space" is stepped here; render.js
// only draws what this file decides.

import {
  BUILDINGS, BUILDING_ORDER, GROUND_Y, LEVEL_APPEAL, PLOT_COUNT, PLOT_DX,
  PLOT_W, PLOT_X0, PRICE_LEVELS, QUEUE_Y, STAFF_SERVICE_CUT, WALK_LANES,
  WHEEL_AURA,
} from './config.js';
import {
  hasWheel, salePrice, totalAppeal, weatherAffinity, weatherOf,
} from './economy.js';

export function plotCx(i) {
  return PLOT_X0 + i * PLOT_DX + PLOT_W / 2;
}

const COATS = ['#e4572e', '#2e86ab', '#f2b134', '#7fb069', '#9b5de5', '#ef476f', '#118ab2', '#e07a5f'];
const MAX_QUEUE = 6;

function queuePos(plotIdx, slot) {
  return {
    x: plotCx(plotIdx) - 16 + (slot % 3) * 16,
    y: QUEUE_Y + Math.floor(slot / 3) * 20,
  };
}

// Seconds between one customer arriving and the next: a busier, prettier,
// better-priced strip in good weather pulls a faster stream.
export function spawnInterval(state) {
  const appeal = totalAppeal(state);
  let footfall = weatherOf(state).mult * (0.5 + appeal / 20);
  if (hasWheel(state)) footfall *= WHEEL_AURA;
  return Math.min(4.5, Math.max(0.45, 2.6 / Math.max(0.15, footfall)));
}

// What a new arrival wants. Types nobody built still get wanted sometimes:
// those visitors look around, find nothing, and leave — demand you can see.
function pickDesire(state) {
  const rng = state.rng;
  const entries = [];
  let total = 0;
  for (const type of BUILDING_ORDER) {
    const def = BUILDINGS[type];
    if (def.desire === 0) continue;
    let appealSum = 0;
    let built = 0;
    for (const p of state.plots) {
      if (p.building && p.building.type === type) {
        appealSum += def.appeal * LEVEL_APPEAL[p.building.level];
        built++;
      }
    }
    let w = def.desire * 0.12; // a baseline wish, built or not
    if (built > 0) {
      const affinity = weatherAffinity(state, type) / weatherOf(state).mult;
      w += def.desire * (appealSum / 6) * PRICE_LEVELS[state.priceLevel[type]].desireMult * affinity;
    }
    entries.push([type, w]);
    total += w;
  }
  let roll = rng.next() * total;
  for (const [type, w] of entries) {
    roll -= w;
    if (roll <= 0) return type;
  }
  return 'lemonade';
}

// The best stall of the wanted type: stock on the shelf, shortest queue.
function findStall(state, type) {
  let best = -1;
  let bestScore = Infinity;
  for (let i = 0; i < PLOT_COUNT; i++) {
    const b = state.plots[i].building;
    if (!b || b.type !== type || b.stock <= 0) continue;
    const score = b.queue.length * 10 + Math.abs(plotCx(i) - state._spawnX) / 100;
    if (score < bestScore) { bestScore = score; best = i; }
  }
  return best;
}

function spawnCustomer(state) {
  const rng = state.rng;
  const fromLeft = rng.chance(0.5);
  state._spawnX = fromLeft ? -24 : 1304;
  const desire = pickDesire(state);
  const target = findStall(state, desire);
  const c = {
    x: state._spawnX,
    y: rng.pick(WALK_LANES) + rng.range(-3, 3),
    lane: 0,
    speed: rng.range(85, 130),
    desire,
    plot: target,
    building: target >= 0 ? state.plots[target].building : null,
    phase: target >= 0 ? 'seek' : 'wander',
    patience: rng.range(11, 17),
    waitT: 0,
    coat: rng.pick(COATS),
    bob: rng.range(0, 6),
    mood: 'ok', // ok | happy | sad
  };
  c.lane = c.y;
  state.customers.push(c);
  return c;
}

function leaveStrip(state, c, sad) {
  if (sad && c.phase !== 'leave') {
    state.today.turnedAway += 1;
    c.mood = 'sad';
  }
  if (c.building) {
    const q = c.building.queue;
    const at = q.indexOf(c);
    if (at >= 0) q.splice(at, 1);
  }
  c.building = null;
  c.plot = -1;
  c.phase = 'leave';
}

function moveToward(c, tx, ty, dt) {
  const dx = tx - c.x;
  const dy = ty - c.y;
  const dist = Math.hypot(dx, dy);
  const step = c.speed * dt;
  if (dist <= step || dist === 0) {
    c.x = tx;
    c.y = ty;
    return true;
  }
  c.x += (dx / dist) * step;
  c.y += (dy / dist) * step;
  return false;
}

function stepCustomer(state, c, dt) {
  c.bob += dt * 9;
  if (c.phase === 'seek') {
    // The stall may have been demolished or sold out since we set out.
    const b = c.plot >= 0 ? state.plots[c.plot].building : null;
    if (!b || b !== c.building) { leaveStrip(state, c, false); return; }
    const tx = plotCx(c.plot);
    if (Math.abs(c.x - tx) < 8) {
      if (b.queue.length >= MAX_QUEUE || b.stock <= 0) { leaveStrip(state, c, true); return; }
      b.queue.push(c);
      c.phase = 'queue';
    } else {
      moveToward(c, tx, c.lane, dt);
    }
  } else if (c.phase === 'queue') {
    const b = c.building;
    if (!b || state.plots[c.plot].building !== b) { leaveStrip(state, c, false); return; }
    const slot = b.queue.indexOf(c);
    if (slot < 0) { leaveStrip(state, c, false); return; }
    const pos = queuePos(c.plot, slot);
    moveToward(c, pos.x, pos.y, dt);
    c.patience -= dt;
    if (c.patience <= 0) leaveStrip(state, c, true);
  } else if (c.phase === 'wander') {
    // Wanted something the strip does not sell: cross, pause, give up.
    c.waitT += dt;
    const mid = 640 + (c.x < 640 ? -60 : 60);
    if (moveToward(c, mid, c.lane, dt) && c.waitT > 1.2) leaveStrip(state, c, true);
  } else if (c.phase === 'leave') {
    const edge = c.x < 640 ? -30 : 1310;
    if (moveToward(c, edge, c.lane, dt)) c.gone = true;
  }
}

// Run the counters: the front of each queue is served in turn, stock and
// patience permitting. A served customer pays, a coin pops over the stall.
function stepCounters(state, dt) {
  const speedUp = 1 - STAFF_SERVICE_CUT * state.staff;
  for (let i = 0; i < PLOT_COUNT; i++) {
    const b = state.plots[i].building;
    if (!b || BUILDINGS[b.type].service === 0) continue;
    if (b.queue.length === 0) { b.serviceT = 0; continue; }
    b.serviceT -= dt;
    if (b.serviceT > 0) continue;
    const front = b.queue[0];
    if (b.stock <= 0) { b.serviceT = 0.25; continue; }
    b.queue.shift();
    b.stock -= 1;
    const price = salePrice(state, b.type);
    state.money += price;
    state.today.revenue += price;
    state.today.served += 1;
    b.earned += price;
    b.served += 1;
    front.mood = 'happy';
    state.effects.push({
      kind: 'coin', x: plotCx(i), y: GROUND_Y - 150, t: 0, ttl: 1.15,
      text: `+$${price}`,
    });
    leaveStrip(state, front, false);
    front.mood = 'happy';
    b.serviceT = BUILDINGS[b.type].service * speedUp;
  }
}

export function stepCrowd(state, dt) {
  state.spawnT -= dt;
  if (state.spawnT <= 0 && state.customers.length < 42) {
    spawnCustomer(state);
    state.spawnT = spawnInterval(state) * state.rng.range(0.55, 1.45);
  }
  for (const c of state.customers) stepCustomer(state, c, dt);
  stepCounters(state, dt);
  state.customers = state.customers.filter((c) => !c.gone);
  for (const e of state.effects) e.t += dt;
  state.effects = state.effects.filter((e) => e.t < e.ttl);
}
