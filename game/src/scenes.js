// scenes.js — the staged moments the screenshots are taken from.
// Each scene builds a real game state through economy.js's own moves
// (buying plots, building, upgrading, restocking, settling a night),
// so a screenshot can only ever show what the game itself can do.
// main.js picks a scene from the ?shot= query parameter; shots.json
// lists the four the entry ships.

import { buildOn, buyPlot, hireHand, restockOn, settleNight, upgradeOn } from './economy.js';
import { plotCentreX, QUEUE_Y, LANE_Y } from './crowd.js';

function folk(x, y, dir, want, mood, target, shirt) {
  return {
    x, y, dir, speed: 60, want, mood, target,
    slot: 0, wait: 0, serve: 0, shirt, bob: x * 0.7,
  };
}

const SHIRTS = ['#d1495b', '#30638e', '#f2a541', '#5da05d', '#7d5ba6', '#2aa8a0'];

// A plain morning: two stalls up, the rest of the strip still to come.
export function sceneTitle(game, crowd) {
  buildOn(game, 0, 'lemonade');
  buildOn(game, 1, 'icecream');
  restockOn(game, 0);
  restockOn(game, 1);
  game.money = 96;
  crowd.folk.push(
    folk(240, LANE_Y[0], 1, null, 'stroll', -1, SHIRTS[0]),
    folk(760, LANE_Y[1], -1, null, 'stroll', -1, SHIRTS[3]),
    folk(1050, LANE_Y[0], -1, 'icecream', 'seek', 1, SHIRTS[1]),
  );
}

// Day 6 in the sun: six stalls including the wheel, queues at the
// counters, a coin in the air — the strip at its busiest.
export function sceneCover(game, crowd) {
  game.money = 4000;
  buyPlot(game, 4);
  buyPlot(game, 5);
  buildOn(game, 0, 'lemonade');
  buildOn(game, 1, 'burger');
  buildOn(game, 2, 'icecream');
  buildOn(game, 3, 'gift');
  buildOn(game, 4, 'arcade');
  buildOn(game, 5, 'wheel');
  upgradeOn(game, 0);
  upgradeOn(game, 2);
  for (let i = 0; i <= 4; i++) restockOn(game, i);
  game.plots[1].building.stock = 6;
  game.plots[3].building.stock = 3;
  hireHand(game);
  hireHand(game);
  game.money = 486;
  game.day = 6;
  game.weather = 0; // sunny
  game.forecast = 5; // a cruise ship tomorrow
  const cx = plotCentreX;
  crowd.folk.push(
    folk(cx(0), QUEUE_Y, 1, 'lemonade', 'served', 0, SHIRTS[0]),
    folk(cx(0) - 22, QUEUE_Y, 1, 'lemonade', 'queue', 0, SHIRTS[4]),
    folk(cx(0) - 44, QUEUE_Y, 1, 'lemonade', 'queue', 0, SHIRTS[2]),
    folk(cx(2), QUEUE_Y, 1, 'icecream', 'queue', 2, SHIRTS[1]),
    folk(cx(2) - 22, QUEUE_Y, 1, 'icecream', 'queue', 2, SHIRTS[5]),
    folk(cx(4), QUEUE_Y, 1, 'arcade', 'queue', 4, SHIRTS[3]),
    folk(330, LANE_Y[0], 1, 'burger', 'seek', 1, SHIRTS[0]),
    folk(905, LANE_Y[1], -1, 'gift', 'seek', 3, SHIRTS[4]),
    folk(150, LANE_Y[1], 1, null, 'stroll', -1, SHIRTS[2]),
    folk(1120, LANE_Y[0], -1, null, 'stroll', -1, SHIRTS[1]),
  );
  crowd.popups.push({ x: cx(0) + 8, y: 330, text: '+$3', t: 0.25, kind: 'coin' });
}

// Day 2: the keeper has a lemonade stand and is choosing what plot 3
// becomes — the build menu is open with every kind and its cost.
export function sceneBuild(game, crowd) {
  buildOn(game, 0, 'lemonade');
  restockOn(game, 0);
  game.money = 300;
  game.day = 2;
  game.weather = 1; // bright
  game.forecast = 0;
  crowd.folk.push(
    folk(plotCentreX(0), QUEUE_Y, 1, 'lemonade', 'queue', 0, SHIRTS[5]),
    folk(520, LANE_Y[0], 1, null, 'stroll', -1, SHIRTS[0]),
    folk(980, LANE_Y[1], -1, null, 'stroll', -1, SHIRTS[3]),
  );
}

// The night of day 7, counted for real by settleNight: the ledger
// shows the rent line the keeper was warned about yesterday.
export function sceneProfit(game, crowd) {
  game.money = 900;
  buildOn(game, 0, 'lemonade');
  buildOn(game, 1, 'burger');
  buildOn(game, 2, 'icecream');
  buildOn(game, 3, 'gift');
  upgradeOn(game, 0);
  hireHand(game);
  hireHand(game);
  game.day = 7;
  game.daySales = 412;
  game.dayRestock = 96;
  game.served = 58;
  game.missed = 7;
  game.money = 268;
  settleNight(game);
}

export const SCENES = {
  title: { run: sceneTitle, screen: 'title', selected: -1 },
  cover: { run: sceneCover, screen: 'play', selected: -1 },
  build: { run: sceneBuild, screen: 'play', selected: 2 },
  profit: { run: sceneProfit, screen: 'profit', selected: -1 },
};
