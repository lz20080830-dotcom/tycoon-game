// config.js — every number that balances Sunnyshore Strip lives here:
// building types, price levels, weather, wages, rent and star goals.
// No rules and no drawing in this file, only data other files read.

// The canvas is one fixed stage; render.js scales it to the window.
export const STAGE_W = 1280;
export const STAGE_H = 800;

// Layout shared by the simulation (crowd.js) and the drawing (render.js).
export const STRIP_H = 58; // the top strip holding money, day, stock
export const PLOT_COUNT = 8;
export const PLOT_X0 = 54; // left edge of plot 0
export const PLOT_DX = 148; // distance between plot left edges
export const PLOT_W = 136;
export const PLOT_TOP = 448; // deck rectangle the buildings stand on
export const GROUND_Y = 566; // where a building's feet stand
export const QUEUE_Y = 578; // first queue row, in front of the buildings
export const WALK_LANES = [618, 642, 666]; // boardwalk lanes customers stroll
export const PANEL_Y = 694; // the bottom panel: build menu / building info

export const DAY_SECONDS = 48;
export const START_MONEY = 220;
export const START_UNLOCKED = 4;
export const PLOT_UNLOCK_COSTS = [120, 180, 260, 360]; // plots 4, 5, 6, 7

// Six building types. price is what one sale pays before the price level;
// stockCost is what one unit of stock costs you; appeal pulls customers;
// service is the seconds one sale takes at the counter.
export const BUILDINGS = {
  lemonade: {
    name: 'Lemonade Stand', cost: 40, price: 3, stockCost: 1, stockCap: 20,
    appeal: 3, service: 1.6, desire: 5, upkeep: 2,
    blurb: 'Cheap, quick, always thirsty work.',
    affinity: { heat: 1.5, rain: 0.7 },
  },
  burger: {
    name: 'Burger Shack', cost: 90, price: 6, stockCost: 2.5, stockCap: 18,
    appeal: 4, service: 2.2, desire: 4, upkeep: 3,
    blurb: 'The lunch rush lives here.',
    affinity: {},
  },
  icecream: {
    name: 'Ice Cream Parlour', cost: 120, price: 5, stockCost: 2, stockCap: 22,
    appeal: 4, service: 1.8, desire: 4, upkeep: 3,
    blurb: 'Melts in the rain, flies in a heatwave.',
    affinity: { heat: 1.9, rain: 0.4 },
  },
  gifts: {
    name: 'Gift Shop', cost: 160, price: 9, stockCost: 4, stockCap: 14,
    appeal: 3, service: 2.6, desire: 3, upkeep: 4,
    blurb: 'Slow counter, fat margins.',
    affinity: { cruise: 1.6 },
  },
  arcade: {
    name: 'Arcade Hall', cost: 260, price: 7, stockCost: 3, stockCap: 26,
    appeal: 6, service: 2.0, desire: 3, upkeep: 5,
    blurb: 'Rain or shine, the tokens flow.',
    affinity: { rain: 1.5, cloudy: 1.2 },
  },
  wheel: {
    name: 'Ferris Wheel', cost: 500, price: 0, stockCost: 0, stockCap: 0,
    appeal: 5, service: 0, desire: 0, upkeep: 6,
    blurb: 'A landmark: every other stall sells more.',
    affinity: {},
  },
};
export const BUILDING_ORDER = ['lemonade', 'burger', 'icecream', 'gifts', 'arcade', 'wheel'];
export const WHEEL_AURA = 1.2; // a wheel multiplies all footfall by this

// Upgrades: level 2 and 3 raise appeal and shelf room, never the price.
export const LEVEL_APPEAL = [0, 1, 1.5, 2.2];
export const LEVEL_CAP = [0, 1, 1.5, 2];
export const UPGRADE_COST = [0, 0, 0.9, 1.6]; // × the build cost, by new level

// One price level per building type, set by the player, shared by its stalls.
export const PRICE_LEVELS = [
  { id: 'budget', name: 'Budget', priceMult: 0.75, desireMult: 1.3 },
  { id: 'fair', name: 'Fair', priceMult: 1, desireMult: 1 },
  { id: 'premium', name: 'Premium', priceMult: 1.35, desireMult: 0.72 },
];

// The day's weather scales everyone's appetite; some stalls love or hate it.
export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', mult: 1.1, weight: 26 },
  { id: 'bright', name: 'Bright', mult: 1.0, weight: 26 },
  { id: 'cloudy', name: 'Cloudy', mult: 0.9, weight: 20 },
  { id: 'rain', name: 'Rainy', mult: 0.55, weight: 12 },
  { id: 'heat', name: 'Heatwave', mult: 1.15, weight: 10 },
  { id: 'cruise', name: 'Cruise Day', mult: 1.7, weight: 6 },
];

export const STAFF_WAGE = 12; // per hand, per day
export const STAFF_MAX = 4;
export const STAFF_SERVICE_CUT = 0.1; // each hand makes counters 10% faster

export const RENT_EVERY = 7; // rent is charged when a day divisible by 7 ends
export const RENT_BASE = 40;
export const RENT_PER_BUILDING = 10;

export const STAR_THRESHOLDS = [400, 1000, 2200, 4500, 9000]; // net worth goals
