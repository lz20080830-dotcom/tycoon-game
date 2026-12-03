// render.js — every pixel of Sunnyshore Strip: the top strip with money,
// day and stock, the boardwalk scene, six buildings with their own
// silhouettes, the customers, the build menu and the profit screen.
// It also rebuilds the click zones input.js hit-tests, every frame.

import {
  BUILDINGS, BUILDING_ORDER, DAY_SECONDS, GROUND_Y, PANEL_Y, PLOT_COUNT,
  PLOT_DX, PLOT_TOP, PLOT_W, PLOT_X0, PRICE_LEVELS, STAGE_H, STAGE_W,
  STAR_THRESHOLDS, STRIP_H,
} from './config.js';
import { plotCx } from './crowd.js';
import {
  netWorth, rentDueOn, salePrice, starCount, stockCapOf, totalStock,
  unlockCost, upgradeCost, weatherOf,
} from './economy.js';

export const zones = [];

export function zoneAt(x, y) {
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
  }
  return null;
}

function zone(x, y, w, h, action, data) {
  zones.push({ x, y, w, h, action, data });
}

export function fmt(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Verdana, system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function button(ctx, x, y, w, h, label, action, data, opts = {}) {
  const fill = opts.fill || '#14532d';
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = opts.disabled ? '#5b6b62' : fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 14, opts.disabled ? '#cbd5d1' : '#ffffff', 'center');
  if (!opts.disabled) zone(x, y, w, h, action, data);
}

// ---------- the top strip: money, time and stock in one clear bar ----------

function drawStrip(ctx, state) {
  ctx.fillStyle = '#0f2e3d';
  ctx.fillRect(0, 0, STAGE_W, STRIP_H);
  ctx.fillStyle = '#f2b134';
  ctx.fillRect(0, STRIP_H - 3, STAGE_W, 3);
  text(ctx, 'SUNNYSHORE STRIP', 16, STRIP_H / 2, 17, '#ffd166');
  text(ctx, fmt(state.money), 218, STRIP_H / 2, 24, state.money < 0 ? '#ff8fa3' : '#ffffff');
  // Day and its progress: a sun travelling a little track.
  const dx = 372;
  text(ctx, `Day ${state.day}`, dx, 20, 15, '#ffffff');
  const p = 1 - state.timeLeft / DAY_SECONDS;
  ctx.fillStyle = '#274b5c';
  rr(ctx, dx, 36, 130, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(dx + 6 + p * 118, 40, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `Stock ${totalStock(state)}`, 548, STRIP_H / 2, 16, '#cfe8ef');
  const stars = starCount(state);
  text(ctx, '★★★★★'.slice(0, stars) + '☆☆☆☆☆'.slice(0, 5 - stars), 668, STRIP_H / 2, 17, '#ffd166');
  const w = weatherOf(state);
  drawWeatherIcon(ctx, 792, 18, w.id);
  text(ctx, w.name, 812, STRIP_H / 2, 15, '#ffffff');
  const tw = ['Sunny', 'Bright', 'Cloudy', 'Rainy', 'Heatwave', 'Cruise Day'][state.weatherTomorrow];
  text(ctx, `tomorrow: ${tw}`, 916, STRIP_H / 2, 12.5, '#9fc3d1', 'left', 400);
  button(ctx, 1052, 12, 62, 34, state.paused ? '▶' : '❚❚', 'pause', null, { fill: '#274b5c', size: 13 });
  button(ctx, 1120, 12, 62, 34, state.speed > 1 ? '» ×1' : '» ×3', 'speed', null, { fill: '#274b5c', size: 13 });
  button(ctx, 1188, 12, 62, 34, state.muted ? '♪̸' : '♪', 'mute', null, { fill: '#274b5c', size: 15 });
}

function drawWeatherIcon(ctx, x, y, id) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'sunny' || id === 'heat') {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7);
      ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.stroke();
    }
    ctx.fillStyle = id === 'heat' ? '#ff8c42' : '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'rain' || id === 'cloudy') {
    ctx.fillStyle = '#b8c7ce';
    ctx.beginPath();
    ctx.arc(-3, 1, 5, 0, Math.PI * 2);
    ctx.arc(3, 1, 6, 0, Math.PI * 2);
    ctx.arc(0, -2, 5, 0, Math.PI * 2);
    ctx.fill();
    if (id === 'rain') {
      ctx.strokeStyle = '#7fc8e8';
      ctx.lineWidth = 1.6;
      for (const ox of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.moveTo(ox, 7);
        ctx.lineTo(ox - 2, 12);
        ctx.stroke();
      }
    }
  } else if (id === 'cruise') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-8, 2, 16, 4);
    ctx.fillRect(-4, -3, 8, 5);
    ctx.fillStyle = '#e4572e';
    ctx.fillRect(-8, 5, 16, 2);
  } else {
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8c7ce';
    ctx.beginPath();
    ctx.arc(4, 3, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- the scene: sky, sea, deck ----------

const SKY = {
  sunny: ['#7ec8e3', '#dff4fb'], bright: ['#8fd0e8', '#e8f6fb'], cloudy: ['#93a7b4', '#d7dee2'],
  rain: ['#5d7484', '#aebfc9'], heat: ['#f4a259', '#fdeeda'], cruise: ['#6fc3df', '#e2f5fc'],
};

function drawScene(ctx, state, now) {
  const w = weatherOf(state);
  const [top, bot] = SKY[w.id];
  const g = ctx.createLinearGradient(0, STRIP_H, 0, 470);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, STRIP_H, STAGE_W, 470 - STRIP_H);
  // Sun or moon of clouds, drifting slowly.
  if (w.id === 'sunny' || w.id === 'heat' || w.id === 'bright') {
    ctx.fillStyle = w.id === 'heat' ? '#ff9e4f' : '#ffd166';
    ctx.beginPath();
    ctx.arc(1150, 118, w.id === 'heat' ? 40 : 30, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + now * (w.id === 'rain' ? 26 : 7)) % 1420) - 70;
    const cy = 92 + (i % 3) * 34;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.arc(cx + 18, cy + 3, 12, 0, Math.PI * 2);
    ctx.arc(cx - 18, cy + 4, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  // The sea, a bright band behind the plots.
  ctx.fillStyle = '#2e86ab';
  ctx.fillRect(0, 396, STAGE_W, 52);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const sx = (i * 173 + Math.floor(now * 2) * 13) % STAGE_W;
    ctx.fillRect(sx, 404 + (i % 4) * 10, 18, 2);
  }
  if (w.id === 'cruise') {
    ctx.fillStyle = '#f4f6f7';
    ctx.fillRect(120, 388, 92, 12);
    ctx.fillRect(138, 376, 54, 12);
    ctx.fillStyle = '#e4572e';
    ctx.fillRect(120, 398, 92, 4);
  }
  if (w.id === 'rain') {
    ctx.strokeStyle = 'rgba(220,240,250,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const rx = (i * 89 + now * 340) % STAGE_W;
      const ry = (i * 67 + now * 520) % 560;
      ctx.moveTo(rx, STRIP_H + ry * 0.6);
      ctx.lineTo(rx - 5, STRIP_H + ry * 0.6 + 15);
    }
    ctx.stroke();
  }
  // The promenade deck.
  ctx.fillStyle = '#b08954';
  ctx.fillRect(0, 448, STAGE_W, PANEL_Y - 448 + 3);
  ctx.fillStyle = 'rgba(90,60,25,0.35)';
  for (let y = 470; y < 700; y += 26) ctx.fillRect(0, y, STAGE_W, 2);
  for (let x = 0; x < STAGE_W; x += 64) ctx.fillRect(x, 448, 2, 250);
}

// ---------- the plots and their buildings ----------

function drawPlots(ctx, state, now) {
  for (let i = 0; i < PLOT_COUNT; i++) {
    const plot = state.plots[i];
    const x = PLOT_X0 + i * PLOT_DX;
    const cx = plotCx(i);
    // deck pad
    rr(ctx, x, PLOT_TOP, PLOT_W, GROUND_Y - PLOT_TOP + 14, 8);
    ctx.fillStyle = plot.unlocked ? '#c49a63' : '#8a6f47';
    ctx.fill();
    ctx.strokeStyle = state.selected === i ? '#ffd166' : 'rgba(70,45,15,0.5)';
    ctx.lineWidth = state.selected === i ? 3.5 : 1.5;
    ctx.stroke();
    zone(x, PLOT_TOP, PLOT_W, GROUND_Y - PLOT_TOP + 14, 'plot', i);
    if (!plot.unlocked) {
      // rope barrier and a price tag
      ctx.strokeStyle = '#7a2e2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 14, GROUND_Y - 44);
      ctx.quadraticCurveTo(cx, GROUND_Y - 18, x + PLOT_W - 14, GROUND_Y - 44);
      ctx.stroke();
      ctx.fillStyle = '#5d4326';
      ctx.fillRect(x + 10, GROUND_Y - 52, 7, 52);
      ctx.fillRect(x + PLOT_W - 17, GROUND_Y - 52, 7, 52);
      rr(ctx, cx - 34, GROUND_Y - 96, 68, 30, 6);
      ctx.fillStyle = '#fdf6e3';
      ctx.fill();
      text(ctx, fmt(unlockCost(i)), cx, GROUND_Y - 80, 15, '#7a2e2e', 'center');
      text(ctx, 'FOR SALE', cx, GROUND_Y - 112, 11, '#fdf6e3', 'center');
      continue;
    }
    if (!plot.building) {
      ctx.setLineDash([7, 6]);
      rr(ctx, x + 14, GROUND_Y - 96, PLOT_W - 28, 88, 8);
      ctx.strokeStyle = 'rgba(255,246,227,0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'BUILD', cx, GROUND_Y - 62, 15, '#fdf6e3', 'center');
      text(ctx, 'empty plot', cx, GROUND_Y - 40, 11.5, '#fdf6e3', 'center', 400);
      continue;
    }
    drawBuilding(ctx, state, i, now);
    const b = plot.building;
    // level stars and the sold-out tag
    if (b.level > 1) text(ctx, '★'.repeat(b.level - 1), cx, GROUND_Y - 178, 14, '#ffd166', 'center');
    if (BUILDINGS[b.type].stockCap > 0 && b.stock === 0) {
      rr(ctx, cx - 42, GROUND_Y - 132, 84, 22, 5);
      ctx.fillStyle = '#c0392b';
      ctx.fill();
      text(ctx, 'SOLD OUT', cx, GROUND_Y - 120, 12, '#ffffff', 'center');
    }
  }
}

function awning(ctx, x, y, w, c1, c2) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 ? c1 : c2;
    ctx.beginPath();
    ctx.moveTo(x + (w / n) * i, y);
    ctx.lineTo(x + (w / n) * (i + 1), y);
    ctx.lineTo(x + (w / n) * (i + 1) - 3, y + 13);
    ctx.lineTo(x + (w / n) * i + 3, y + 13);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBuilding(ctx, state, i, now) {
  const b = state.plots[i].building;
  const cx = plotCx(i);
  const base = GROUND_Y;
  ctx.save();
  ctx.translate(cx, base);
  if (b.type === 'lemonade') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-40, -52, 80, 52);
    ctx.fillStyle = '#a9713a';
    ctx.fillRect(-44, -58, 88, 9);
    awning(ctx, -46, -88, 92, '#ffd23f', '#ffffff');
    ctx.fillStyle = '#6e451d';
    ctx.fillRect(-46, -88, 4, 30);
    ctx.fillRect(42, -88, 4, 30);
    // the lemon sign
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.ellipse(0, -104, 13, 9, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fb069';
    ctx.beginPath();
    ctx.ellipse(8, -113, 6, 3.4, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe66d';
    ctx.fillRect(-34, -44, 20, 14);
  } else if (b.type === 'burger') {
    ctx.fillStyle = '#d9c7a7';
    ctx.fillRect(-46, -78, 92, 78);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.moveTo(-54, -78);
    ctx.lineTo(0, -104);
    ctx.lineTo(54, -78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6e451d';
    ctx.fillRect(24, -116, 10, 22);
    awning(ctx, -46, -58, 92, '#e4572e', '#ffffff');
    // the burger sign
    ctx.fillStyle = '#f2b134';
    ctx.beginPath();
    ctx.arc(0, -126, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#7fb069';
    ctx.fillRect(-15, -126, 30, 4);
    ctx.fillStyle = '#7a3b1e';
    ctx.fillRect(-15, -121, 30, 5);
    ctx.fillStyle = '#f2b134';
    ctx.fillRect(-15, -116, 30, 4);
    ctx.fillStyle = '#3d2b1f';
    ctx.fillRect(-12, -36, 24, 36);
  } else if (b.type === 'icecream') {
    ctx.fillStyle = '#fdf1f4';
    ctx.fillRect(-42, -92, 84, 92);
    ctx.fillStyle = '#ef476f';
    ctx.fillRect(-42, -92, 84, 8);
    awning(ctx, -44, -66, 88, '#ef476f', '#ffffff');
    // the cone sign
    ctx.fillStyle = '#d99a4e';
    ctx.beginPath();
    ctx.moveTo(-9, -108);
    ctx.lineTo(9, -108);
    ctx.lineTo(0, -84);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -116, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef476f';
    ctx.beginPath();
    ctx.arc(0, -124, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8ecae6';
    ctx.fillRect(-26, -46, 20, 26);
    ctx.fillRect(8, -46, 20, 26);
  } else if (b.type === 'gifts') {
    ctx.fillStyle = '#cdeac0';
    ctx.fillRect(-46, -84, 92, 84);
    ctx.fillStyle = '#386641';
    ctx.beginPath();
    ctx.moveTo(-52, -84);
    ctx.lineTo(0, -108);
    ctx.lineTo(52, -84);
    ctx.closePath();
    ctx.fill();
    // the gift sign
    ctx.fillStyle = '#e4572e';
    ctx.fillRect(-13, -136, 26, 22);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-3, -136, 6, 22);
    ctx.fillRect(-13, -127, 26, 5);
    ctx.beginPath();
    ctx.arc(-6, -140, 5, 0, Math.PI * 2);
    ctx.arc(6, -140, 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    awning(ctx, -46, -62, 92, '#386641', '#ffffff');
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(-30, -44, 24, 24);
    ctx.fillRect(8, -44, 24, 24);
  } else if (b.type === 'arcade') {
    ctx.fillStyle = '#3d348b';
    ctx.fillRect(-52, -96, 104, 96);
    rr(ctx, -52, -122, 104, 28, 8);
    ctx.fillStyle = '#191716';
    ctx.fill();
    for (let k = 0; k < 7; k++) {
      ctx.fillStyle = Math.floor(now * 2 + k) % 2 ? '#ffd166' : '#ef476f';
      ctx.beginPath();
      ctx.arc(-39 + k * 13, -117, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, 'ARCADE', 0, -101, 12, '#7bf1a8', 'center');
    ctx.fillStyle = '#7bf1a8';
    ctx.fillRect(-34, -70, 26, 40);
    ctx.fillStyle = '#f2b134';
    ctx.fillRect(10, -70, 26, 40);
    ctx.fillStyle = '#0f2e3d';
    ctx.fillRect(-15, -52, 30, 52);
  } else if (b.type === 'wheel') {
    const cy = -148;
    ctx.strokeStyle = '#5d4326';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(0, cy);
    ctx.lineTo(34, 0);
    ctx.stroke();
    const R = 96;
    const rot = now * 0.12;
    ctx.strokeStyle = '#e4572e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = rot + (k / 8) * Math.PI * 2;
      const px = Math.cos(a) * R;
      const py = cy + Math.sin(a) * R;
      ctx.strokeStyle = 'rgba(228,87,46,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = ['#ffd166', '#7fb069', '#7fc8e8', '#ef476f'][k % 4];
      rr(ctx, px - 8, py - 2, 16, 13, 4);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, cy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-24, -26, 48, 26);
    text(ctx, 'RIDES', 0, -12, 10, '#ffe9a8', 'center');
  }
  ctx.restore();
}

// ---------- customers and effects ----------

const SKINS = ['#f6c89f', '#e8a97e', '#c97e4f', '#8d5524'];

function drawDesireIcon(ctx, type, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (type === 'lemonade') {
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(-4, -5, 8, 10);
    ctx.strokeStyle = '#e4572e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(1, -5);
    ctx.lineTo(4, -10);
    ctx.stroke();
  } else if (type === 'burger') {
    ctx.fillStyle = '#f2b134';
    ctx.beginPath();
    ctx.arc(0, -2, 6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#7a3b1e';
    ctx.fillRect(-6, -1, 12, 3);
    ctx.fillStyle = '#f2b134';
    ctx.fillRect(-6, 2, 12, 3);
  } else if (type === 'icecream') {
    ctx.fillStyle = '#d99a4e';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef476f';
    ctx.beginPath();
    ctx.arc(0, -3, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'gifts') {
    ctx.fillStyle = '#e4572e';
    ctx.fillRect(-5, -4, 10, 9);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-1, -4, 2, 9);
    ctx.fillRect(-5, -1, 10, 2);
  } else {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '¢', 0, 0.5, 8, '#7a5b12', 'center');
  }
  ctx.restore();
}

function drawCustomers(ctx, state) {
  const sorted = [...state.customers].sort((a, b) => a.y - b.y);
  for (const c of sorted) {
    const bobY = Math.sin(c.bob) * 1.6;
    ctx.fillStyle = 'rgba(60,40,10,0.25)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 3, 10, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, c.x - 7, c.y - 20 + bobY, 14, 18, 5);
    ctx.fillStyle = c.coat;
    ctx.fill();
    ctx.fillStyle = SKINS[Math.abs(Math.floor(c.speed)) % SKINS.length];
    ctx.beginPath();
    ctx.arc(c.x, c.y - 27 + bobY, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#263238';
    ctx.beginPath();
    ctx.arc(c.x - 2.2, c.y - 28 + bobY, 1, 0, Math.PI * 2);
    ctx.arc(c.x + 2.2, c.y - 28 + bobY, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (c.mood === 'happy') ctx.arc(c.x, c.y - 26 + bobY, 3.4, 0.25, Math.PI - 0.25);
    else if (c.mood === 'sad') ctx.arc(c.x, c.y - 21.5 + bobY, 3.2, Math.PI + 0.4, Math.PI * 2 - 0.4);
    else ctx.arc(c.x, c.y - 25 + bobY, 2.6, 0.3, Math.PI - 0.3);
    ctx.stroke();
    if (c.phase === 'seek' || c.phase === 'queue' || c.phase === 'wander') {
      rr(ctx, c.x - 11, c.y - 52 + bobY, 22, 19, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fill();
      drawDesireIcon(ctx, c.desire, c.x, c.y - 42 + bobY);
    }
  }
  // Staff hands stand at the busiest counters, aprons on.
  if (state.staff > 0) {
    const busy = state.plots
      .map((p, i) => ({ i, q: p.building ? p.building.queue.length : -1 }))
      .filter((e) => e.q >= 0)
      .sort((a, b) => b.q - a.q)
      .slice(0, state.staff);
    for (const e of busy) {
      const x = plotCx(e.i) + 44;
      const y = GROUND_Y - 6;
      rr(ctx, x - 6, y - 18, 12, 16, 4);
      ctx.fillStyle = '#fdf6e3';
      ctx.fill();
      ctx.fillStyle = SKINS[1];
      ctx.beginPath();
      ctx.arc(x, y - 24, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#14532d';
      ctx.fillRect(x - 6, y - 26, 12, 4);
    }
  }
}

function drawEffects(ctx, state) {
  for (const e of state.effects) {
    if (e.kind !== 'coin') continue;
    const rise = e.t * 40;
    const alpha = 1 - e.t / e.ttl;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(e.x - 16, e.y - rise, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9930a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    text(ctx, '$', e.x - 16, e.y - rise + 0.5, 10, '#7a5b12', 'center');
    text(ctx, e.text, e.x + 14, e.y - rise, 16, '#14532d', 'center');
    ctx.globalAlpha = 1;
  }
}

// ---------- the bottom panel ----------

function panelBase(ctx) {
  ctx.fillStyle = '#24382e';
  ctx.fillRect(0, PANEL_Y, STAGE_W, STAGE_H - PANEL_Y);
  ctx.fillStyle = '#f2b134';
  ctx.fillRect(0, PANEL_Y, STAGE_W, 3);
}

function drawPanel(ctx, state) {
  panelBase(ctx);
  const y = PANEL_Y + 12;
  if (state.selected < 0) {
    text(ctx, `Today so far — sales ${fmt(state.today.revenue)} · served ${state.today.served} · turned away ${state.today.turnedAway}`, 20, y + 12, 16, '#ffffff');
    const rentNote = rentDueOn(state.day)
      ? 'Rent is charged tonight — keep cash back!'
      : `Rent in ${7 - (state.day % 7)} day(s) · upkeep and wages come out tonight`;
    text(ctx, rentNote, 20, y + 40, 13.5, '#ffd166', 'left', 400);
    const stars = starCount(state);
    const next = STAR_THRESHOLDS[stars];
    const worth = netWorth(state);
    text(ctx, next ? `Net worth ${fmt(worth)} — next star at ${fmt(next)}` : `Net worth ${fmt(worth)} — a five-star strip!`, 20, y + 66, 13.5, '#cfe8ef', 'left', 400);
    button(ctx, 880, y + 8, 176, 40, `Restock all (${fmt(restockQuote(state))})`, 'restockAll', null, { fill: '#1d6fb8' });
    button(ctx, 1070, y + 8, 190, 40, state.staff >= 4 ? 'Staff full (4)' : `Hire a hand · $${12}/day`, 'hire', null, { fill: '#7a4fa3', disabled: state.staff >= 4 });
    if (state.staff > 0) button(ctx, 1070, y + 54, 190, 30, `Let a hand go (${state.staff} hired)`, 'fire', null, { fill: '#5b6b62', size: 12 });
    return;
  }
  const i = state.selected;
  const plot = state.plots[i];
  button(ctx, 1196, y + 2, 64, 30, 'Close', 'deselect', null, { fill: '#5b6b62', size: 12.5 });
  if (!plot.unlocked) {
    text(ctx, `Plot ${i + 1} is roped off. Buy it to grow the strip.`, 20, y + 20, 17, '#ffffff');
    button(ctx, 20, y + 48, 220, 38, `Buy the plot — ${fmt(unlockCost(i))}`, 'unlock', i, { fill: '#14532d', disabled: state.money < unlockCost(i) });
    return;
  }
  if (!plot.building) {
    text(ctx, `Build on plot ${i + 1} — pick a stall:`, 20, y + 8, 15.5, '#ffffff');
    BUILDING_ORDER.forEach((type, k) => {
      const def = BUILDINGS[type];
      const x = 20 + k * 206;
      const afford = state.money >= def.cost;
      rr(ctx, x, y + 30, 194, 58, 8);
      ctx.fillStyle = afford ? '#31473a' : '#2a332e';
      ctx.fill();
      ctx.strokeStyle = afford ? '#f2b134' : '#55645c';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawMiniIcon(ctx, type, x + 22, y + 53);
      text(ctx, def.name, x + 42, y + 45, 13.5, '#ffffff');
      const stats = type === 'wheel' ? 'draws crowds to all stalls' : `$${def.price} a sale · appeal ${def.appeal}`;
      text(ctx, stats, x + 42, y + 62, 11.5, '#cfe8ef', 'left', 400);
      text(ctx, fmt(def.cost), x + 42, y + 79, 14, afford ? '#ffd166' : '#8fa39a');
      if (afford) zone(x, y + 30, 194, 58, 'build', type);
    });
    return;
  }
  // One building, up close: stock, price, upgrades.
  const b = plot.building;
  const def = BUILDINGS[b.type];
  text(ctx, `${def.name} · level ${b.level}`, 20, y + 10, 17, '#ffffff');
  text(ctx, def.blurb, 20, y + 32, 12.5, '#9fc3d1', 'left', 400);
  if (def.stockCap > 0) {
    const cap = stockCapOf(state, i);
    text(ctx, `Stock ${b.stock}/${cap}`, 20, y + 58, 14, '#ffffff');
    rr(ctx, 108, y + 50, 170, 14, 7);
    ctx.fillStyle = '#42564b';
    ctx.fill();
    rr(ctx, 108, y + 50, Math.max(8, 170 * (b.stock / cap)), 14, 7);
    ctx.fillStyle = b.stock === 0 ? '#e4572e' : '#7fb069';
    ctx.fill();
    const fillCost = Math.ceil((cap - b.stock) * def.stockCost);
    button(ctx, 292, y + 44, 168, 32, b.stock >= cap ? 'Shelves full' : `Restock — ${fmt(fillCost)}`, 'restock', i, { fill: '#1d6fb8', size: 13, disabled: b.stock >= cap || state.money < def.stockCost });
    text(ctx, 'Price:', 486, y + 58, 14, '#ffffff');
    PRICE_LEVELS.forEach((lvl, k) => {
      const active = state.priceLevel[b.type] === k;
      button(ctx, 548 + k * 118, y + 44, 108, 32, `${lvl.name} $${Math.max(1, Math.round(def.price * lvl.priceMult))}`, 'price', { type: b.type, level: k }, { fill: active ? '#c9930a' : '#42564b', size: 12.5 });
    });
  } else {
    text(ctx, 'The wheel sells nothing itself — it makes every neighbour busier.', 20, y + 58, 14, '#ffffff');
  }
  const upCost = upgradeCost(state, i);
  if (b.level < 3) button(ctx, 920, y + 44, 150, 32, `Upgrade — ${fmt(upCost)}`, 'upgrade', i, { fill: '#14532d', size: 13, disabled: state.money < upCost });
  else text(ctx, 'Fully upgraded ★★★', 920, y + 58, 13.5, '#ffd166');
  button(ctx, 1082, y + 44, 108, 32, 'Demolish', 'demolish', i, { fill: '#8a3030', size: 13 });
  text(ctx, `Today: ${b.served} served · ${fmt(b.earned)} taken`, 920, y + 12, 13, '#cfe8ef', 'left', 400);
}

function restockQuote(state) {
  let total = 0;
  for (let i = 0; i < PLOT_COUNT; i++) {
    const b = state.plots[i].building;
    if (b) total += (stockCapOf(state, i) - b.stock) * BUILDINGS[b.type].stockCost;
  }
  return Math.ceil(total);
}

function drawMiniIcon(ctx, type, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.85, 0.85);
  if (type === 'wheel') {
    ctx.strokeStyle = '#e4572e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    drawDesireIcon(ctx, type === 'arcade' ? 'arcade' : type, 0, 0);
    if (type === 'arcade') { /* coin icon stands in for the arcade */ }
  }
  ctx.restore();
}

// ---------- title and profit screens ----------

function drawTitle(ctx, state, now) {
  ctx.fillStyle = '#7ec8e3';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  drawScene(ctx, state, now);
  ctx.fillStyle = 'rgba(15,35,48,0.45)';
  ctx.fillRect(0, STRIP_H, STAGE_W, STAGE_H - STRIP_H);
  text(ctx, 'SUNNYSHORE', 640, 218, 74, '#ffd166', 'center', 800);
  text(ctx, 'S T R I P', 640, 282, 40, '#ffffff', 'center', 800);
  text(ctx, 'a boardwalk tycoon — buy plots, raise stalls, feed the crowds, mind the rent', 640, 330, 19, '#eaf6fa', 'center', 400);
  button(ctx, 520, 386, 240, 58, 'Open the strip', 'start', null, { fill: '#e4572e', size: 20 });
  const lines = [
    'Click a plot to build one of six stalls — lemonade to a Ferris wheel.',
    'Customers want what they want: watch their thought bubbles, keep shelves stocked.',
    'Set prices per stall, upgrade the winners, hire hands for the rush.',
    'Every night the books close: wages, upkeep and rent every 7th day.',
    'Grow your net worth to five stars and become a Strip Legend.',
  ];
  lines.forEach((s, k) => text(ctx, s, 640, 486 + k * 27, 15.5, '#d9edf3', 'center', 400));
}

function drawProfit(ctx, state) {
  ctx.fillStyle = 'rgba(10,22,30,0.62)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const x = 300;
  const y = 108;
  const w = 680;
  const h = 560;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = '#fdf6e3';
  ctx.fill();
  ctx.strokeStyle = '#c9930a';
  ctx.lineWidth = 3;
  ctx.stroke();
  const L = state.ledger;
  text(ctx, `Day ${L.day} — the takings`, x + w / 2, y + 44, 27, '#0f2e3d', 'center', 800);
  text(ctx, `${L.served} customers served · ${L.turnedAway} turned away`, x + w / 2, y + 78, 14.5, '#5b6b62', 'center', 400);
  let ly = y + 122;
  for (const line of L.lines) {
    text(ctx, line.label, x + 48, ly, 17, '#263238');
    text(ctx, (line.amount < 0 ? '−' : '+') + fmt(Math.abs(line.amount)).slice(0), x + w - 48, ly, 17, line.amount < 0 ? '#c0392b' : '#14532d', 'right');
    ly += 34;
  }
  ctx.strokeStyle = '#c9b98a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 40, ly - 12);
  ctx.lineTo(x + w - 40, ly - 12);
  ctx.stroke();
  text(ctx, 'Net for the day', x + 48, ly + 14, 20, '#0f2e3d');
  text(ctx, (L.net < 0 ? '−' : '+') + fmt(Math.abs(L.net)), x + w - 48, ly + 14, 22, L.net < 0 ? '#c0392b' : '#14532d', 'right', 800);
  const stars = starCount(state);
  const worth = netWorth(state);
  const next = STAR_THRESHOLDS[stars];
  text(ctx, `Cash ${fmt(state.money)} · net worth ${fmt(worth)} · ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}${next ? ` · next star at ${fmt(next)}` : ' — Strip Legend!'}`, x + w / 2, ly + 56, 14.5, '#5b6b62', 'center', 400);
  const wName = weatherOf(state).name;
  text(ctx, `Tomorrow's weather: ${wName}${L.rentTomorrow ? ' · RENT IS DUE TOMORROW NIGHT' : ''}`, x + w / 2, ly + 84, 14.5, L.rentTomorrow ? '#c0392b' : '#5b6b62', 'center', L.rentTomorrow ? 700 : 400);
  button(ctx, x + w / 2 - 110, y + h - 74, 220, 48, `Start day ${L.day + 1}`, 'continue', null, { fill: '#e4572e', size: 17 });
}

// ---------- the frame ----------

export function drawGame(ctx, state, now) {
  zones.length = 0;
  if (state.screen === 'title') {
    drawTitle(ctx, state, now);
    return;
  }
  drawScene(ctx, state, now);
  drawPlots(ctx, state, now);
  drawCustomers(ctx, state);
  drawEffects(ctx, state);
  drawStrip(ctx, state);
  drawPanel(ctx, state);
  if (state.bannerT > 0 && state.banner) {
    rr(ctx, 390, 74, 500, 34, 8);
    ctx.fillStyle = 'rgba(15,46,61,0.88)';
    ctx.fill();
    text(ctx, state.banner, 640, 92, 14.5, '#ffd166', 'center');
  }
  if (state.screen === 'profit') drawProfit(ctx, state);
}
