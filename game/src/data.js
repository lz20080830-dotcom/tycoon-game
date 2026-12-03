// data.js — every balance number of Sunnyshore Strip in one place:
// what a plot costs, what each stall sells, how the weather bends the
// crowds, and where the net-worth star goals sit. No logic lives here;
// economy.js and crowd.js read these tables and do the work.

export const DAY_SECONDS = 48;          // one in-game day, at normal speed
export const START_MONEY = 150;
export const PLOT_COUNT = 8;
export const FREE_PLOTS = 4;            // the first four plots are yours
export const PLOT_PRICES = [0, 0, 0, 0, 120, 180, 260, 360];

// The six things you can build. `shelf` is how much stock the counter
// holds at level 1, `wholesale` what one unit costs you, `price` the
// fair asking price. The Ferris wheel sells nothing: its `aura` is the
// extra footfall every wheel lends the whole strip.
export const BUILDINGS = {
  lemonade: { label: 'Lemonade Stand', cost: 40, shelf: 12, wholesale: 1, price: 3, hue: '#f5c542' },
  burger:   { label: 'Burger Shack',   cost: 90, shelf: 10, wholesale: 3, price: 7, hue: '#e07b39' },
  icecream: { label: 'Ice Cream Parlour', cost: 120, shelf: 12, wholesale: 2, price: 5, hue: '#ef8fb5' },
  gift:     { label: 'Gift Shop',      cost: 160, shelf: 8,  wholesale: 4, price: 10, hue: '#7fb069' },
  arcade:   { label: 'Arcade Hall',    cost: 260, shelf: 14, wholesale: 2, price: 6, hue: '#5b8e7d' },
  wheel:    { label: 'Ferris Wheel',   cost: 500, shelf: 0,  wholesale: 0, price: 0, hue: '#bc4b51' },
};
export const BUILDING_ORDER = ['lemonade', 'burger', 'icecream', 'gift', 'arcade', 'wheel'];

// Upgrading: level 2 costs 60% of the build price, level 3 costs 110%.
// Each level adds shelf room and makes the stall pull harder.
export const UPGRADE_COST_MULT = [0, 0, 0.6, 1.1];
export const SHELF_PER_LEVEL = 5;
export const PULL_PER_LEVEL = 0.3;

// One price setting per kind of stall, not per stall: cheap and keen,
// fair, or dear and slow. `take` multiplies what a customer pays,
// `want` multiplies how much the crowds fancy that kind today.
export const PRICE_TIERS = [
  { id: 'budget', label: 'Budget', take: 0.8, want: 1.15 },
  { id: 'fair', label: 'Fair', take: 1.0, want: 1.0 },
  { id: 'premium', label: 'Premium', take: 1.35, want: 0.78 },
];

// Hired hands: a one-off hiring fee, then wages every night. Each hand
// makes every counter serve faster (crowd.js applies SERVE_PER_HAND).
export const STAFF_MAX = 4;
export const STAFF_HIRE_FEE = 30;
export const STAFF_WAGE = 25;
export const SERVE_PER_HAND = 0.82;

// The weather deck. `footfall` scales how many visitors stroll in at
// all; `demand` bends what they fancy, kind by kind. Tomorrow's weather
// is always forecast in the top strip, so a good keeper stocks ahead.
export const WEATHERS = [
  { id: 'sunny', label: 'Sunny', footfall: 1.2, demand: { lemonade: 1.3, burger: 1.0, icecream: 1.5, gift: 0.9, arcade: 0.75 } },
  { id: 'bright', label: 'Bright', footfall: 1.05, demand: { lemonade: 1.1, burger: 1.05, icecream: 1.15, gift: 1.0, arcade: 0.9 } },
  { id: 'cloudy', label: 'Cloudy', footfall: 0.9, demand: { lemonade: 0.9, burger: 1.1, icecream: 0.8, gift: 1.1, arcade: 1.05 } },
  { id: 'rainy', label: 'Rainy', footfall: 0.62, demand: { lemonade: 0.6, burger: 1.15, icecream: 0.5, gift: 1.0, arcade: 1.5 } },
  { id: 'heatwave', label: 'Heatwave', footfall: 1.1, demand: { lemonade: 1.6, burger: 0.85, icecream: 1.8, gift: 0.8, arcade: 0.85 } },
  { id: 'cruise', label: 'Cruise Day', footfall: 1.45, demand: { lemonade: 1.1, burger: 1.1, icecream: 1.2, gift: 1.6, arcade: 1.0 } },
];
export const WEATHER_WEIGHTS = { sunny: 22, bright: 24, cloudy: 20, rainy: 12, heatwave: 10, cruise: 12 };

// Night charges. Rent lands every seventh night and is warned about
// the day before; upkeep is charged per building level. If the till is
// under water after the night charges, an overdraft fee takes a tenth
// of what you are under — the bad month you could have avoided.
export const RENT_EVERY = 7;
export const RENT_BASE = 60;
export const RENT_PER_BUILDING = 20;
export const UPKEEP_PER_LEVEL = 2;
export const OVERDRAFT_RATE = 0.1;

// Net-worth goals: money plus everything you have built and bought.
export const STAR_GOALS = [400, 1000, 2000, 4000, 9000];
export const STAR_NAMES = ['Seaside Starter', 'Promenade Keeper', 'Strip Favourite', 'Boardwalk Baron', 'Strip Legend'];
