// economy.js — the rules of Sunnyshore Strip: state, building, upgrading,
// restocking, pricing, hiring and the end-of-day settlement. Nothing here
// touches the DOM or the canvas, so the logic tests drive it from Node.

import {
  BUILDINGS, BUILDING_ORDER, DAY_SECONDS, LEVEL_APPEAL, LEVEL_CAP,
  PLOT_COUNT, PLOT_UNLOCK_COSTS, PRICE_LEVELS, RENT_BASE, RENT_EVERY,
  RENT_PER_BUILDING, STAFF_MAX, STAFF_WAGE, STAR_THRESHOLDS, START_MONEY,
  START_UNLOCKED, UPGRADE_COST, WEATHERS, WHEEL_AURA,
} from './config.js';
import { makeRng } from './random.js';

export function newGame(seed) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) {
    plots.push({ unlocked: i < START_UNLOCKED, building: null });
  }
  const state = {
    seed,
    rng,
    screen: 'title', // title | play | profit
    money: START_MONEY,
    day: 1,
    timeLeft: DAY_SECONDS,
    speed: 1,
    paused: false,
    muted: false,
    plots,
    priceLevel: { lemonade: 1, burger: 1, icecream: 1, gifts: 1, arcade: 1, wheel: 1 },
    staff: 0,
    customers: [],
    effects: [],
    spawnT: 1,
    weatherToday: 1, // Bright
    weatherTomorrow: drawWeather(rng),
    today: freshDay(),
    ledger: null,
    selected: -1,
    banner: '',
    bannerT: 0,
    won: false,
  };
  // A running start: plot 1 opens as a stocked lemonade stand, so the first
  // customer of day 1 completes the whole loop in front of the player.
  state.plots[1].building = makeBuilding('lemonade');
  state.plots[1].building.stock = stockCapOf(state, 1);
  return state;
}

function freshDay() {
  return { revenue: 0, restock: 0, served: 0, turnedAway: 0 };
}

export function makeBuilding(type) {
  return { type, level: 1, stock: 0, queue: [], serviceT: 0, earned: 0, served: 0 };
}

export function drawWeather(rng) {
  let total = 0;
  for (const w of WEATHERS) total += w.weight;
  let roll = rng.next() * total;
  for (let i = 0; i < WEATHERS.length; i++) {
    roll -= WEATHERS[i].weight;
    if (roll <= 0) return i;
  }
  return 1;
}

export function weatherOf(state) {
  return WEATHERS[state.weatherToday];
}

// How much the weather scales demand for one building type (1 = no change).
export function weatherAffinity(state, type) {
  const w = weatherOf(state);
  const aff = BUILDINGS[type].affinity || {};
  return w.mult * (aff[w.id] ?? 1);
}

export function hasWheel(state) {
  return state.plots.some((p) => p.building && p.building.type === 'wheel');
}

// Total pull of the strip: the sum of every stall's appeal, wheel included.
export function totalAppeal(state) {
  let sum = 0;
  for (let i = 0; i < PLOT_COUNT; i++) {
    const b = state.plots[i].building;
    if (b) sum += BUILDINGS[b.type].appeal * LEVEL_APPEAL[b.level];
  }
  return sum;
}

export function stockCapOf(state, plotIdx) {
  const b = state.plots[plotIdx].building;
  if (!b) return 0;
  return Math.round(BUILDINGS[b.type].stockCap * LEVEL_CAP[b.level]);
}

export function totalStock(state) {
  let sum = 0;
  for (const p of state.plots) if (p.building) sum += p.building.stock;
  return sum;
}

// What one sale pays right now, in whole dollars.
export function salePrice(state, type) {
  const lvl = PRICE_LEVELS[state.priceLevel[type]];
  return Math.max(1, Math.round(BUILDINGS[type].price * lvl.priceMult));
}

export function unlockCost(plotIdx) {
  return PLOT_UNLOCK_COSTS[plotIdx - START_UNLOCKED] ?? 0;
}

export function unlockPlot(state, plotIdx) {
  const plot = state.plots[plotIdx];
  if (!plot || plot.unlocked) return false;
  const cost = unlockCost(plotIdx);
  if (state.money < cost) return false;
  state.money -= cost;
  plot.unlocked = true;
  return true;
}

export function build(state, plotIdx, type) {
  const plot = state.plots[plotIdx];
  if (!plot || !plot.unlocked || plot.building) return false;
  const def = BUILDINGS[type];
  if (!def || state.money < def.cost) return false;
  state.money -= def.cost;
  plot.building = makeBuilding(type);
  return true;
}

export function upgradeCost(state, plotIdx) {
  const b = state.plots[plotIdx].building;
  if (!b || b.level >= 3) return 0;
  return Math.round(BUILDINGS[b.type].cost * UPGRADE_COST[b.level + 1]);
}

export function upgrade(state, plotIdx) {
  const b = state.plots[plotIdx].building;
  if (!b || b.level >= 3) return false;
  const cost = upgradeCost(state, plotIdx);
  if (state.money < cost) return false;
  state.money -= cost;
  b.level += 1;
  return true;
}

export function demolish(state, plotIdx) {
  const plot = state.plots[plotIdx];
  if (!plot || !plot.building) return false;
  plot.building = null;
  return true;
}

// Fill one stall's shelves; returns the dollars spent (0 if already full or
// the till cannot cover even one unit). Partial fills are allowed.
export function restock(state, plotIdx) {
  const b = state.plots[plotIdx].building;
  if (!b || BUILDINGS[b.type].stockCap === 0) return 0;
  const room = stockCapOf(state, plotIdx) - b.stock;
  if (room <= 0) return 0;
  const unit = BUILDINGS[b.type].stockCost;
  const affordable = Math.floor(state.money / unit);
  const units = Math.min(room, affordable);
  if (units <= 0) return 0;
  const spent = Math.round(units * unit * 100) / 100;
  state.money -= spent;
  b.stock += units;
  state.today.restock += spent;
  return spent;
}

export function restockAll(state) {
  let spent = 0;
  for (let i = 0; i < PLOT_COUNT; i++) spent += restock(state, i);
  return spent;
}

export function setPriceLevel(state, type, levelIdx) {
  if (!(type in state.priceLevel)) return false;
  if (levelIdx < 0 || levelIdx >= PRICE_LEVELS.length) return false;
  state.priceLevel[type] = levelIdx;
  return true;
}

export function hireStaff(state) {
  if (state.staff >= STAFF_MAX) return false;
  state.staff += 1; // hands are paid at the settlement, not up front
  return true;
}

export function fireStaff(state) {
  if (state.staff <= 0) return false;
  state.staff -= 1;
  return true;
}

// What the whole strip is worth: cash plus what the buildings cost to raise.
export function netWorth(state) {
  let worth = state.money;
  for (let i = 0; i < PLOT_COUNT; i++) {
    const plot = state.plots[i];
    if (!plot.unlocked) continue;
    if (i >= START_UNLOCKED) worth += unlockCost(i);
    const b = plot.building;
    if (b) {
      worth += BUILDINGS[b.type].cost;
      for (let l = 2; l <= b.level; l++) worth += Math.round(BUILDINGS[b.type].cost * UPGRADE_COST[l]);
    }
  }
  return Math.round(worth);
}

export function starCount(state) {
  const worth = netWorth(state);
  let stars = 0;
  for (const t of STAR_THRESHOLDS) if (worth >= t) stars++;
  return stars;
}

export function rentDueOn(day) {
  return day % RENT_EVERY === 0;
}

export function rentAmount(state) {
  const built = state.plots.filter((p) => p.building).length;
  return RENT_BASE + RENT_PER_BUILDING * built;
}

// Close the books on the day that just ended: build the ledger the profit
// screen shows, take wages, upkeep and any rent out of the till, then roll
// the weather and the calendar forward. Returns the ledger.
export function settleDay(state) {
  const lines = [];
  const revenue = Math.round(state.today.revenue);
  lines.push({ label: 'Sales', amount: revenue });
  const restockSpent = Math.round(state.today.restock);
  if (restockSpent > 0) lines.push({ label: 'Restocking', amount: -restockSpent });
  const wages = state.staff * STAFF_WAGE;
  if (wages > 0) lines.push({ label: `Staff wages (${state.staff} hands)`, amount: -wages });
  let upkeep = 0;
  for (const p of state.plots) if (p.building) upkeep += BUILDINGS[p.building.type].upkeep + (p.building.level - 1);
  if (upkeep > 0) lines.push({ label: 'Upkeep', amount: -upkeep });
  let rent = 0;
  if (rentDueOn(state.day)) {
    rent = rentAmount(state);
    lines.push({ label: 'Boardwalk rent', amount: -rent });
  }
  // Sales were banked and restocking was paid during the day itself, so
  // only the end-of-day charges move the till now.
  state.money -= wages + upkeep + rent;
  if (state.money < 0) {
    const fee = Math.ceil(-state.money * 0.1);
    lines.push({ label: 'Overdraft fee (10%)', amount: -fee });
    state.money -= fee;
  }
  const ledger = {
    day: state.day,
    lines,
    net: lines.reduce((s, l) => s + l.amount, 0),
    served: state.today.served,
    turnedAway: state.today.turnedAway,
    rentTomorrow: rentDueOn(state.day + 1),
  };
  state.ledger = ledger;
  state.day += 1;
  state.timeLeft = DAY_SECONDS;
  state.weatherToday = state.weatherTomorrow;
  state.weatherTomorrow = drawWeather(state.rng);
  state.today = freshDay();
  state.customers = [];
  state.effects = [];
  for (const p of state.plots) if (p.building) { p.building.queue = []; p.building.serviceT = 0; }
  if (starCount(state) >= 5) state.won = true;
  return ledger;
}

export { BUILDING_ORDER, PRICE_LEVELS, WEATHERS, WHEEL_AURA };
