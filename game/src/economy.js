// economy.js — the rules of Sunnyshore Strip, with no drawing and no
// DOM: the state of one run and every way the player (or the night) can
// change it. crowd.js spends the day against these rules; view.js only
// reads them. Everything here is deterministic in the state's seed.

import {
  BUILDINGS, PRICE_TIERS, PLOT_COUNT, FREE_PLOTS, PLOT_PRICES,
  START_MONEY, STAFF_MAX, STAFF_HIRE_FEE, STAFF_WAGE, SERVE_PER_HAND,
  SHELF_PER_LEVEL, PULL_PER_LEVEL, UPGRADE_COST_MULT, WEATHERS,
  WEATHER_WEIGHTS, RENT_EVERY, RENT_BASE, RENT_PER_BUILDING,
  UPKEEP_PER_LEVEL, OVERDRAFT_RATE, STAR_GOALS,
} from './data.js';
import { makeRng, pickWeighted } from './rng.js';

export function createGame(seed) {
  const game = {
    rng: makeRng(seed),
    money: START_MONEY,
    day: 1,
    staff: 0,
    plots: [],
    tiers: {},
    weather: 0,
    forecast: 1,
    daySales: 0,
    dayRestock: 0,
    served: 0,
    missed: 0,
    lastReport: null,
  };
  for (let i = 0; i < PLOT_COUNT; i++) {
    game.plots.push({ bought: i < FREE_PLOTS, building: null });
  }
  for (const type in BUILDINGS) game.tiers[type] = 1; // fair, to start
  game.weather = drawWeather(game);
  game.forecast = drawWeather(game);
  return game;
}

function drawWeather(game) {
  const id = pickWeighted(game.rng, WEATHER_WEIGHTS);
  return WEATHERS.findIndex((w) => w.id === id);
}

export function weatherNow(game) {
  return WEATHERS[game.weather];
}

export function weatherNext(game) {
  return WEATHERS[game.forecast];
}

// ---- buildings ------------------------------------------------------

export function shelfCapacity(building) {
  const base = BUILDINGS[building.type].shelf;
  return base === 0 ? 0 : base + SHELF_PER_LEVEL * (building.level - 1);
}

export function pullOf(building) {
  return 1 + PULL_PER_LEVEL * (building.level - 1);
}

export function unitPrice(game, type) {
  const tier = PRICE_TIERS[game.tiers[type]];
  return Math.max(1, Math.round(BUILDINGS[type].price * tier.take));
}

export function buildingCount(game) {
  return game.plots.reduce((n, p) => n + (p.building ? 1 : 0), 0);
}

export function totalStock(game) {
  return game.plots.reduce((n, p) => n + (p.building ? p.building.stock : 0), 0);
}

// The Ferris wheels lend the whole strip extra footfall.
export function wheelAura(game) {
  const wheels = game.plots.reduce(
    (n, p) => n + (p.building && p.building.type === 'wheel' ? 1 : 0), 0);
  return 1 + 0.2 * wheels;
}

// Every hired hand makes every counter serve this much faster.
export function serveFactor(game) {
  return Math.pow(SERVE_PER_HAND, game.staff);
}

// ---- the player's moves ---------------------------------------------

export function buyPlot(game, index) {
  const plot = game.plots[index];
  if (!plot || plot.bought) return false;
  const price = PLOT_PRICES[index];
  if (game.money < price) return false;
  game.money -= price;
  plot.bought = true;
  return true;
}

export function buildOn(game, index, type) {
  const plot = game.plots[index];
  if (!plot || !plot.bought || plot.building) return false;
  const spec = BUILDINGS[type];
  if (!spec || game.money < spec.cost) return false;
  game.money -= spec.cost;
  plot.building = { type, level: 1, stock: 0 };
  return true;
}

export function upgradeCostOf(building) {
  if (building.level >= 3) return 0;
  return Math.round(BUILDINGS[building.type].cost * UPGRADE_COST_MULT[building.level + 1]);
}

export function upgradeOn(game, index) {
  const plot = game.plots[index];
  if (!plot || !plot.building) return false;
  const cost = upgradeCostOf(plot.building);
  if (cost === 0 || game.money < cost) return false;
  game.money -= cost;
  plot.building.level += 1;
  return true;
}

// Fill one counter as far as the till allows; returns units bought.
export function restockOn(game, index) {
  const plot = game.plots[index];
  if (!plot || !plot.building) return 0;
  const spec = BUILDINGS[plot.building.type];
  if (spec.wholesale === 0) return 0;
  const room = shelfCapacity(plot.building) - plot.building.stock;
  const affordable = Math.floor(game.money / spec.wholesale);
  const units = Math.max(0, Math.min(room, affordable));
  if (units === 0) return 0;
  plot.building.stock += units;
  game.money -= units * spec.wholesale;
  game.dayRestock += units * spec.wholesale;
  return units;
}

export function restockAll(game) {
  let units = 0;
  for (let i = 0; i < game.plots.length; i++) units += restockOn(game, i);
  return units;
}

export function setTier(game, type, tierIndex) {
  if (!(type in BUILDINGS)) return;
  if (tierIndex < 0 || tierIndex >= PRICE_TIERS.length) return;
  game.tiers[type] = tierIndex;
}

export function hireHand(game) {
  if (game.staff >= STAFF_MAX) return false;
  if (game.money < STAFF_HIRE_FEE) return false;
  game.money -= STAFF_HIRE_FEE;
  game.staff += 1;
  return true;
}

// One sale at a counter, called by the crowd when a customer is served.
export function recordSale(game, building) {
  if (building.stock <= 0) return 0;
  building.stock -= 1;
  const price = unitPrice(game, building.type);
  game.money += price;
  game.daySales += price;
  game.served += 1;
  return price;
}

// ---- worth, stars and the night --------------------------------------

export function netWorth(game) {
  let worth = game.money;
  for (let i = 0; i < game.plots.length; i++) {
    const plot = game.plots[i];
    if (plot.bought) worth += PLOT_PRICES[i];
    if (plot.building) {
      worth += BUILDINGS[plot.building.type].cost;
      for (let lvl = 2; lvl <= plot.building.level; lvl++) {
        worth += Math.round(BUILDINGS[plot.building.type].cost * UPGRADE_COST_MULT[lvl]);
      }
    }
  }
  return worth;
}

export function starCount(game) {
  const worth = netWorth(game);
  return STAR_GOALS.filter((goal) => worth >= goal).length;
}

export function rentAmount(game) {
  return RENT_BASE + RENT_PER_BUILDING * buildingCount(game);
}

// Rent lands tonight, or tomorrow night (the day to stock up and save).
export function rentWarning(game) {
  if (game.day % RENT_EVERY === 0) return 'tonight';
  if ((game.day + 1) % RENT_EVERY === 0) return 'tomorrow';
  return null;
}

// Close the day: charge wages, upkeep and (on the seventh night) rent,
// fine an overdrawn till, then roll the weather and start the morning.
// The day's sales and restocking were already applied to the till as
// they happened; the report lines them all up for the profit screen.
export function settleNight(game) {
  const lines = [];
  lines.push({ label: 'Sales', amount: game.daySales });
  lines.push({ label: 'Restocking', amount: -game.dayRestock });

  const wages = game.staff * STAFF_WAGE;
  if (wages > 0) {
    game.money -= wages;
    lines.push({ label: `Wages (${game.staff} hand${game.staff > 1 ? 's' : ''})`, amount: -wages });
  }
  let upkeep = 0;
  for (const plot of game.plots) {
    if (plot.building) upkeep += UPKEEP_PER_LEVEL * plot.building.level;
  }
  if (upkeep > 0) {
    game.money -= upkeep;
    lines.push({ label: 'Upkeep', amount: -upkeep });
  }
  let rent = 0;
  if (game.day % RENT_EVERY === 0) {
    rent = rentAmount(game);
    game.money -= rent;
    lines.push({ label: 'Promenade rent', amount: -rent });
  }
  let fee = 0;
  if (game.money < 0) {
    fee = Math.ceil(-game.money * OVERDRAFT_RATE);
    game.money -= fee;
    lines.push({ label: 'Overdraft fee', amount: -fee });
  }

  const net = game.daySales - game.dayRestock - wages - upkeep - rent - fee;
  const report = {
    day: game.day,
    lines,
    net,
    served: game.served,
    missed: game.missed,
    balance: game.money,
    stars: starCount(game),
    worth: netWorth(game),
  };
  game.lastReport = report;

  game.day += 1;
  game.weather = game.forecast;
  game.forecast = drawWeather(game);
  game.daySales = 0;
  game.dayRestock = 0;
  game.served = 0;
  game.missed = 0;
  return report;
}
