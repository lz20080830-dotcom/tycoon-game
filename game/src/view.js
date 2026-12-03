// view.js — everything Sunnyshore Strip shows: the seaside scene, the
// stalls with their silhouettes, the crowds, the one clear strip at the
// top holding money, day, weather and stock, the bottom panel with the
// build menu and the shop controls, and the title and profit screens.
// It only reads the game (economy.js) and the crowd (crowd.js); every
// clickable thing registers a zone here for input.js to dispatch.

import {
  BUILDINGS, BUILDING_ORDER, PRICE_TIERS, PLOT_PRICES,
  STAFF_HIRE_FEE, STAFF_MAX, STAFF_WAGE, STAR_GOALS, STAR_NAMES,
} from './data.js';
import {
  shelfCapacity, unitPrice, upgradeCostOf, netWorth, starCount,
  totalStock, weatherNow, weatherNext, rentWarning, rentAmount,
  wheelAura,
} from './economy.js';
import {
  VIEW_W, VIEW_H, PLOT_X0, PLOT_W, PLOT_GAP, PLOT_BASE_Y, plotCentreX, queueLength,
} from './crowd.js';

export function createView() {
  return { zones: [] };
}

function zone(view, x, y, w, h, action, arg) {
  view.zones.push({ x, y, w, h, action, arg });
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'left', bold = false) {
  ctx.fillStyle = colour;
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function money(n) {
  return n < 0 ? `-$${-n}` : `$${n}`;
}

// A tiny glyph of what a stall sells, drawn in thought bubbles and on
// the build cards: a lemon, a burger, a cone, a gift, a star, a wheel.
export function drawKindIcon(ctx, type, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (type === 'lemonade') {
    ctx.fillStyle = '#f7d038';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.3); ctx.lineTo(s * 0.45, -s * 0.7); ctx.stroke();
  } else if (type === 'burger') {
    ctx.fillStyle = '#e8a34c';
    ctx.beginPath(); ctx.arc(0, -s * 0.12, s * 0.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#7fb069'; ctx.fillRect(-s * 0.5, -s * 0.05, s, s * 0.14);
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-s * 0.5, s * 0.14, s, s * 0.16);
    ctx.fillStyle = '#e8a34c'; ctx.fillRect(-s * 0.5, s * 0.3, s, s * 0.14);
  } else if (type === 'icecream') {
    ctx.fillStyle = '#e0aa6e';
    ctx.beginPath(); ctx.moveTo(-s * 0.32, 0); ctx.lineTo(s * 0.32, 0); ctx.lineTo(0, s * 0.62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ef8fb5';
    ctx.beginPath(); ctx.arc(0, -s * 0.18, s * 0.36, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'gift') {
    ctx.fillStyle = '#7fb069'; ctx.fillRect(-s * 0.42, -s * 0.2, s * 0.84, s * 0.62);
    ctx.fillStyle = '#d1495b';
    ctx.fillRect(-s * 0.07, -s * 0.2, s * 0.14, s * 0.62);
    ctx.fillRect(-s * 0.42, -s * 0.34, s * 0.84, s * 0.14);
    ctx.beginPath(); ctx.arc(-s * 0.16, -s * 0.44, s * 0.13, 0, Math.PI * 2); ctx.strokeStyle = '#d1495b'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.16, -s * 0.44, s * 0.13, 0, Math.PI * 2); ctx.stroke();
  } else if (type === 'arcade') {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const a2 = a + Math.PI / 5;
      ctx.lineTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
      ctx.lineTo(Math.cos(a2) * s * 0.24, Math.sin(a2) * s * 0.24);
    }
    ctx.closePath(); ctx.fill();
  } else if (type === 'wheel') {
    ctx.strokeStyle = '#bc4b51'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5);
      ctx.lineTo(-Math.cos(a) * s * 0.5, -Math.sin(a) * s * 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---- the scene -------------------------------------------------------

function drawSkyAndSea(ctx, game, t) {
  const weather = weatherNow(game);
  const sky = ctx.createLinearGradient(0, 60, 0, 300);
  if (weather.id === 'rainy') { sky.addColorStop(0, '#5d7186'); sky.addColorStop(1, '#93a7ba'); }
  else if (weather.id === 'cloudy') { sky.addColorStop(0, '#7fa6c9'); sky.addColorStop(1, '#c3d9ea'); }
  else { sky.addColorStop(0, '#3d8bc2'); sky.addColorStop(1, '#aee2f5'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 60, VIEW_W, 250);

  // Sun or clouds, by the weather.
  if (weather.id === 'sunny' || weather.id === 'heatwave' || weather.id === 'bright') {
    const sx = 1140, sy = 120;
    ctx.strokeStyle = 'rgba(255, 214, 64, 0.75)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + t * 0.15;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * 40, sy + Math.sin(a) * 40);
      ctx.lineTo(sx + Math.cos(a) * 54, sy + Math.sin(a) * 54);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd840';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  }
  if (weather.id === 'cloudy' || weather.id === 'rainy' || weather.id === 'bright') {
    ctx.fillStyle = weather.id === 'rainy' ? 'rgba(70, 84, 100, 0.9)' : 'rgba(255,255,255,0.88)';
    for (const [cx, cy, s] of [[210, 110, 1], [520, 84, 0.7], [880, 128, 0.85]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 30 * s, 0, Math.PI * 2);
      ctx.arc(cx + 34 * s, cy + 6 * s, 24 * s, 0, Math.PI * 2);
      ctx.arc(cx - 34 * s, cy + 8 * s, 22 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The sea, with slow waves; on a cruise day a ship drifts by.
  const sea = ctx.createLinearGradient(0, 300, 0, 400);
  sea.addColorStop(0, '#2e7fb8');
  sea.addColorStop(1, '#57b6d9');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 300, VIEW_W, 108);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    const y = 322 + row * 30;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + t * 1.4 + row * 2) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  if (weather.id === 'cruise') {
    const shipX = 180 + Math.sin(t * 0.05) * 30;
    ctx.fillStyle = '#e8e8ec';
    ctx.fillRect(shipX, 300, 150, 22);
    ctx.fillStyle = '#c33';
    ctx.fillRect(shipX + 22, 284, 16, 16);
    ctx.fillStyle = '#34506b';
    ctx.fillRect(shipX + 52, 290, 62, 10);
    ctx.fillStyle = '#20303f';
    ctx.beginPath();
    ctx.moveTo(shipX - 8, 322); ctx.lineTo(shipX + 158, 322); ctx.lineTo(shipX + 138, 336); ctx.lineTo(shipX + 10, 336);
    ctx.closePath(); ctx.fill();
  }

  // The boardwalk deck.
  ctx.fillStyle = '#b0814f';
  ctx.fillRect(0, 408, VIEW_W, 240);
  ctx.strokeStyle = 'rgba(90, 58, 28, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 436; y < 648; y += 28) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  for (let x = 20; x < VIEW_W; x += 92) {
    ctx.beginPath(); ctx.moveTo(x, 408); ctx.lineTo(x, 648); ctx.stroke();
  }
  // The sand at the very bottom, behind the panel.
  ctx.fillStyle = '#ecd9a0';
  ctx.fillRect(0, 648, VIEW_W, 152);

  if (weather.id === 'rainy') {
    ctx.strokeStyle = 'rgba(220, 235, 245, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 46; i++) {
      const x = ((i * 173 + Math.floor(t * 420)) % VIEW_W);
      const y = 70 + ((i * 97 + Math.floor(t * 640)) % 540);
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
  }
  if (weather.id === 'heatwave') {
    ctx.strokeStyle = 'rgba(255, 120, 40, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const x = 120 + i * 160;
      for (let y = 180; y < 230; y += 6) {
        const xx = x + Math.sin(y * 0.2 + t * 3 + i) * 4;
        if (y === 180) ctx.moveTo(xx, y); else ctx.lineTo(xx, y);
      }
    }
    ctx.stroke();
  }
}

// ---- the stalls ------------------------------------------------------

function drawAwning(ctx, x, y, w, colourA, colourB) {
  const stripes = 6;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? colourA : colourB;
    ctx.beginPath();
    ctx.moveTo(x + (w / stripes) * i, y);
    ctx.lineTo(x + (w / stripes) * (i + 1), y);
    ctx.lineTo(x + (w / stripes) * (i + 1) - 3, y + 13);
    ctx.lineTo(x + (w / stripes) * i + 3, y + 13);
    ctx.closePath(); ctx.fill();
  }
}

function drawBuilding(ctx, type, cx, t) {
  const base = PLOT_BASE_Y;
  const spec = BUILDINGS[type];
  if (type === 'wheel') {
    const cy = base - 118;
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 46, base); ctx.lineTo(cx, cy); ctx.lineTo(cx + 46, base);
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.25);
    ctx.strokeStyle = spec.hue;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 84, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 84, Math.sin(a) * 84);
      ctx.stroke();
      ctx.fillStyle = ['#f5c542', '#5b8e7d', '#ef8fb5', '#7fb069'][i % 4];
      ctx.fillRect(Math.cos(a) * 84 - 9, Math.sin(a) * 84 - 4, 18, 13);
    }
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
    return;
  }

  const w = type === 'arcade' ? 112 : 96;
  const x = cx - w / 2;
  const h = type === 'arcade' ? 128 : type === 'gift' ? 106 : 92;
  const top = base - 30 - h;
  // Body.
  ctx.fillStyle = spec.hue;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(x, top + 16, w, h - 16);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fdf6e3';
  ctx.fillRect(x + 4, top + 20, w - 8, h - 24);
  // Roof and sign, one silhouette per kind.
  if (type === 'lemonade') {
    drawAwning(ctx, x - 4, top + 12, w + 8, '#f5c542', '#ffffff');
    ctx.fillStyle = '#f7d038';
    ctx.beginPath(); ctx.arc(cx, top + 2, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + 3, top - 4); ctx.lineTo(cx + 12, top - 13); ctx.stroke();
  } else if (type === 'burger') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 4, top + 8, w + 8, 10);
    ctx.fillStyle = '#e8a34c';
    ctx.beginPath(); ctx.arc(cx, top + 2, 17, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#7fb069'; ctx.fillRect(cx - 17, top + 2, 34, 4);
    ctx.fillStyle = '#a34d28'; ctx.fillRect(cx - 17, top + 7, 34, 5);
  } else if (type === 'icecream') {
    ctx.fillStyle = '#ef8fb5';
    ctx.beginPath();
    ctx.moveTo(x - 4, top + 18); ctx.lineTo(cx, top - 6); ctx.lineTo(x + w + 4, top + 18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e0aa6e';
    ctx.beginPath(); ctx.moveTo(cx - 8, top - 8); ctx.lineTo(cx + 8, top - 8); ctx.lineTo(cx, top + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f06a9b';
    ctx.beginPath(); ctx.arc(cx, top - 13, 9, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'gift') {
    drawAwning(ctx, x - 4, top + 14, w + 8, '#7fb069', '#ffffff');
    ctx.fillStyle = '#7fb069';
    ctx.fillRect(cx - 13, top - 8, 26, 19);
    ctx.fillStyle = '#d1495b';
    ctx.fillRect(cx - 2.5, top - 8, 5, 19);
    ctx.strokeStyle = '#d1495b'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx - 6, top - 12, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 6, top - 12, 5, 0, Math.PI * 2); ctx.stroke();
  } else if (type === 'arcade') {
    ctx.fillStyle = '#34504f';
    ctx.fillRect(x - 4, top, w + 8, 20);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = Math.floor(t * 2 + i) % 2 ? '#ffd23f' : '#ff5964';
      ctx.beginPath(); ctx.arc(x + 10 + i * ((w - 12) / 6), top + 10, 4, 0, Math.PI * 2); ctx.fill();
    }
    drawKindIcon(ctx, 'arcade', cx, top - 10, 26);
  }
  // Windows.
  ctx.fillStyle = 'rgba(70, 130, 170, 0.5)';
  ctx.fillRect(x + 12, top + 34, 22, 24);
  ctx.fillRect(x + w - 34, top + 34, 22, 24);
  // The counter every stall shares.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - 2, base - 30, w + 4, 30);
  ctx.fillStyle = '#a5713d';
  ctx.fillRect(x - 2, base - 30, w + 4, 7);
}

function drawPlots(ctx, view, game, ui) {
  for (let i = 0; i < game.plots.length; i++) {
    const plot = game.plots[i];
    const x = PLOT_X0 + i * (PLOT_W + PLOT_GAP);
    const cx = plotCentreX(i);
    // The plot's patch of deck.
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, 420, PLOT_W, 218);
    if (ui.screen === 'play') zone(view, x, 408, PLOT_W, 190, 'plot', i);

    if (!plot.bought) {
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = '#5d7186';
      ctx.fillRect(x + 14, PLOT_BASE_Y - 66, PLOT_W - 28, 40);
      ctx.restore();
      text(ctx, 'FOR SALE', cx, PLOT_BASE_Y - 46, 13, '#ffffff', 'center', true);
      text(ctx, money(PLOT_PRICES[i]), cx, PLOT_BASE_Y - 6, 15, '#20303f', 'center', true);
      continue;
    }
    if (!plot.building) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.strokeRect(x + 12, PLOT_BASE_Y - 92, PLOT_W - 24, 78);
      ctx.setLineDash([]);
      text(ctx, '+ BUILD', cx, PLOT_BASE_Y - 44, 16, '#ffffff', 'center', true);
      continue;
    }
    const b = plot.building;
    drawBuilding(ctx, b.type, cx, ui.time);
    // Name, level pips and the stock bar, under the counter.
    text(ctx, BUILDINGS[b.type].label, cx, PLOT_BASE_Y + 22, 12.5, '#20303f', 'center', true);
    for (let pip = 0; pip < b.level; pip++) {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(cx - 12 + pip * 12, PLOT_BASE_Y + 36, 4, 0, Math.PI * 2); ctx.fill();
    }
    if (b.type !== 'wheel') {
      const cap = shelfCapacity(b);
      const wbar = 74;
      ctx.fillStyle = 'rgba(20, 40, 55, 0.55)';
      rr(ctx, cx - wbar / 2, PLOT_BASE_Y + 44, wbar, 9, 4); ctx.fill();
      ctx.fillStyle = b.stock === 0 ? '#e5484d' : b.stock <= cap / 3 ? '#f2a541' : '#5da05d';
      if (b.stock > 0) { rr(ctx, cx - wbar / 2, PLOT_BASE_Y + 44, (wbar * b.stock) / cap, 9, 4); ctx.fill(); }
      text(ctx, `${b.stock}/${cap}`, cx + wbar / 2 + 6, PLOT_BASE_Y + 52, 11, '#20303f', 'left', true);
    } else {
      text(ctx, `footfall x${wheelAura(game).toFixed(1)}`, cx, PLOT_BASE_Y + 52, 11, '#20303f', 'center', true);
    }
    if (ui.selected === i) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 3, 414, PLOT_W - 6, 226);
    }
  }
}

// ---- people ------------------------------------------------------------

function drawPerson(ctx, x, y, shirt, opts = {}) {
  const bobY = opts.bob ? Math.sin(opts.bob) * 1.6 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x, y + 2, 11, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#33404d';
  ctx.lineWidth = 3;
  const step = opts.bob ? Math.sin(opts.bob) * 4 : 0;
  ctx.beginPath();
  ctx.moveTo(x, y - 14); ctx.lineTo(x - 4 - step * 0.4, y);
  ctx.moveTo(x, y - 14); ctx.lineTo(x + 4 + step * 0.4, y);
  ctx.stroke();
  ctx.fillStyle = shirt;
  rr(ctx, x - 7, y - 30 + bobY, 14, 17, 5); ctx.fill();
  if (opts.apron) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 5, y - 24 + bobY, 10, 12);
    ctx.fillStyle = '#c33';
    ctx.fillRect(x - 7, y - 34 + bobY, 14, 5);
  }
  ctx.fillStyle = opts.skin || '#e8b98a';
  ctx.beginPath(); ctx.arc(x, y - 36 + bobY, 6.5, 0, Math.PI * 2); ctx.fill();
}

function drawCrowd(ctx, game, crowd) {
  // Hired hands first, standing at the first counters (the staff view).
  let placed = 0;
  for (let i = 0; i < game.plots.length && placed < game.staff; i++) {
    if (!game.plots[i].building) continue;
    drawPerson(ctx, plotCentreX(i) + 26, PLOT_BASE_Y - 6, '#30638e', { apron: true, skin: '#c98d5e' });
    placed++;
  }
  const sorted = [...crowd.folk].sort((a, b) => a.y - b.y);
  for (const c of sorted) {
    drawPerson(ctx, c.x, c.y, c.shirt, { bob: c.bob });
    if (c.want && (c.mood === 'seek' || c.mood === 'queue' || c.mood === 'served')) {
      const bx = c.x + 16, by = c.y - 70;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      rr(ctx, bx - 13, by - 13, 26, 26, 8); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx - 4, by + 12); ctx.lineTo(bx + 2, by + 20); ctx.lineTo(bx + 6, by + 12);
      ctx.closePath(); ctx.fill();
      drawKindIcon(ctx, c.want, bx, by, 17);
    }
  }
  for (const p of crowd.popups) {
    const alpha = Math.max(0, 1 - p.t / 1.15);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'coin') {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(p.x - 16, p.y - 4, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x - 16, p.y - 4, 6, 0, Math.PI * 2); ctx.stroke();
      text(ctx, p.text, p.x - 6, p.y, 16, '#7a5200', 'left', true);
    } else {
      text(ctx, p.text, p.x, p.y, 15, '#5d7186', 'center', true);
    }
    ctx.restore();
  }
}

// ---- the top strip: money, time and stock in one line -------------------

function drawStrip(ctx, view, game, ui) {
  ctx.fillStyle = 'rgba(13, 32, 46, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 60);
  text(ctx, money(game.money), 22, 40, 27, game.money < 0 ? '#ff8a8a' : '#ffd23f', 'left', true);
  text(ctx, `Day ${game.day}`, 168, 40, 21, '#ffffff', 'left', true);
  // The day's clock: a bar that fills as the day runs down.
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  rr(ctx, 262, 26, 120, 12, 6); ctx.fill();
  ctx.fillStyle = '#7fd4f7';
  rr(ctx, 262, 26, Math.max(6, 120 * ui.dayT), 12, 6); ctx.fill();

  const today = weatherNow(game);
  const next = weatherNext(game);
  text(ctx, `Today: ${today.label}`, 420, 40, 17, '#ffffff', 'left', true);
  text(ctx, `Tomorrow: ${next.label}`, 580, 40, 15, '#bcd8e8', 'left');
  text(ctx, `Stock: ${totalStock(game)}`, 768, 40, 17, '#ffffff', 'left', true);
  text(ctx, `Hands: ${game.staff}/${STAFF_MAX}`, 892, 40, 17, '#ffffff', 'left', true);

  const stars = starCount(game);
  text(ctx, '★'.repeat(stars) + '☆'.repeat(STAR_GOALS.length - stars), 1046, 40, 18, '#ffd23f', 'left');

  // Speed controls at the strip's right end.
  const labels = [[ui.paused ? '▶' : '❚❚', 'pause'], ['x1', 'speed1'], ['x3', 'speed3']];
  labels.forEach(([label, action], k) => {
    const x = 1152 + k * 42;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(ctx, x, 14, 36, 32, 7); ctx.fill();
    text(ctx, label, x + 18, 37, 14, '#ffffff', 'center', true);
    if (ui.screen === 'play') zone(view, x, 14, 36, 32, action);
  });

  const warn = rentWarning(game);
  if (warn) {
    ctx.fillStyle = 'rgba(179, 38, 30, 0.88)';
    rr(ctx, 420, 66, 330, 24, 6); ctx.fill();
    text(ctx, `Rent of ${money(rentAmount(game))} is due ${warn === 'tonight' ? 'TONIGHT' : 'tomorrow night'}`, 434, 83, 13.5, '#ffffff', 'left', true);
  }
}

// ---- the bottom panel ----------------------------------------------------

const PANEL_Y = 648;

function panelButton(ctx, view, x, y, w, label, action, arg, enabled = true) {
  ctx.fillStyle = enabled ? '#30638e' : 'rgba(93, 113, 134, 0.5)';
  rr(ctx, x, y, w, 34, 8); ctx.fill();
  text(ctx, label, x + w / 2, y + 22, 14.5, '#ffffff', 'center', true);
  if (enabled) zone(view, x, y, w, 34, action, arg);
}

function drawPanel(ctx, view, game, ui) {
  ctx.fillStyle = '#f4ead2';
  ctx.fillRect(0, PANEL_Y, VIEW_W, VIEW_H - PANEL_Y);
  ctx.fillStyle = '#20303f';
  ctx.fillRect(0, PANEL_Y, VIEW_W, 3);
  const y = PANEL_Y;

  if (ui.selected === -1) {
    text(ctx, 'Click a plot to build, buy or manage a stall.', 26, y + 40, 17, '#20303f', 'left', true);
    const worth = netWorth(game);
    const stars = starCount(game);
    const nextGoal = STAR_GOALS[stars];
    text(ctx, nextGoal
      ? `Net worth ${money(worth)} — next star (${STAR_NAMES[stars]}) at ${money(nextGoal)}`
      : `Net worth ${money(worth)} — ${STAR_NAMES[STAR_NAMES.length - 1]}: every star earned`, 26, y + 68, 15, '#5d7186');
    text(ctx, `Hands cost ${money(STAFF_HIRE_FEE)} to hire and ${money(STAFF_WAGE)} a night each; every hand speeds every counter.`, 26, y + 94, 14, '#5d7186');
    panelButton(ctx, view, 880, y + 26, 168, 'Restock all', 'restockAll', null, game.money > 0);
    panelButton(ctx, view, 1062, y + 26, 190, `Hire a hand (${money(STAFF_HIRE_FEE)})`, 'hire', null,
      game.staff < STAFF_MAX && game.money >= STAFF_HIRE_FEE);
    panelButton(ctx, view, 880, y + 72, 372, 'End the day now', 'endDay');
    return;
  }

  const i = ui.selected;
  const plot = game.plots[i];

  if (!plot.bought) {
    text(ctx, `Plot ${i + 1} is still the promenade's.`, 26, y + 44, 19, '#20303f', 'left', true);
    text(ctx, 'A bigger strip pulls bigger crowds — and pays bigger rent.', 26, y + 74, 15, '#5d7186');
    panelButton(ctx, view, 880, y + 30, 240, `Buy the plot (${money(PLOT_PRICES[i])})`, 'buyPlot', i, game.money >= PLOT_PRICES[i]);
    panelButton(ctx, view, 1136, y + 30, 116, 'Close', 'deselect');
    return;
  }

  if (!plot.building) {
    text(ctx, `Plot ${i + 1} — pick a stall. Costs are one-off; stock is bought at the counter.`, 26, y + 34, 17, '#20303f', 'left', true);
    BUILDING_ORDER.forEach((type, k) => {
      const spec = BUILDINGS[type];
      const x = 26 + k * 200;
      const afford = game.money >= spec.cost;
      ctx.fillStyle = afford ? '#ffffff' : 'rgba(255,255,255,0.45)';
      rr(ctx, x, y + 48, 190, 88, 9); ctx.fill();
      ctx.strokeStyle = '#c9b98f'; ctx.lineWidth = 1.5;
      rr(ctx, x, y + 48, 190, 88, 9); ctx.stroke();
      ctx.fillStyle = spec.hue;
      ctx.fillRect(x, y + 48, 190, 10);
      drawKindIcon(ctx, type, x + 27, y + 84, 30);
      text(ctx, spec.label, x + 54, y + 78, 14, '#20303f', 'left', true);
      text(ctx, type === 'wheel' ? 'draws the crowds in' : `sells at ${money(spec.price)}`, x + 54, y + 99, 12.5, '#5d7186');
      text(ctx, money(spec.cost), x + 54, y + 122, 16, afford ? '#30638e' : '#9aa5ad', 'left', true);
      if (afford) zone(view, x, y + 48, 190, 88, 'build', type);
    });
    return;
  }

  // A built stall: its numbers and its levers.
  const b = plot.building;
  const spec = BUILDINGS[b.type];
  text(ctx, `${spec.label} — level ${b.level}`, 26, y + 38, 19, '#20303f', 'left', true);
  if (b.type === 'wheel') {
    text(ctx, `The wheel sells nothing; it lifts the whole strip's footfall to x${wheelAura(game).toFixed(1)}.`, 26, y + 68, 15, '#5d7186');
  } else {
    const cap = shelfCapacity(b);
    text(ctx, `Stock ${b.stock} of ${cap} on the shelf — bought at ${money(spec.wholesale)}, sold at ${money(unitPrice(game, b.type))}.`, 26, y + 66, 15, '#5d7186');
    text(ctx, 'Price for this kind of stall:', 26, y + 100, 14.5, '#20303f', 'left', true);
    PRICE_TIERS.forEach((tier, k) => {
      const x = 232 + k * 128;
      const active = game.tiers[b.type] === k;
      ctx.fillStyle = active ? '#30638e' : '#ffffff';
      rr(ctx, x, y + 80, 118, 32, 8); ctx.fill();
      const price = Math.max(1, Math.round(spec.price * tier.take));
      text(ctx, `${tier.label} ${money(price)}`, x + 59, y + 101, 14, active ? '#ffffff' : '#20303f', 'center', true);
      zone(view, x, y + 80, 118, 32, 'tier', k);
    });
  }
  const fillCost = b.type === 'wheel' ? 0 : (shelfCapacity(b) - b.stock) * spec.wholesale;
  panelButton(ctx, view, 700, y + 26, 196, b.type === 'wheel' ? 'No stock to fill' : `Restock (${money(fillCost)})`, 'restock', i,
    b.type !== 'wheel' && fillCost > 0 && game.money >= spec.wholesale);
  const upCost = upgradeCostOf(b);
  panelButton(ctx, view, 910, y + 26, 196, upCost ? `Upgrade (${money(upCost)})` : 'Fully upgraded', 'upgrade', i,
    upCost > 0 && game.money >= upCost);
  panelButton(ctx, view, 1120, y + 26, 132, 'Close', 'deselect');
  if (queueLength({ folk: ui.crowdFolk }, i) > 0) {
    text(ctx, 'There is a queue at this counter right now.', 700, y + 88, 14, '#5d7186');
  }
}

// ---- title and profit screens ---------------------------------------------

function drawTitle(ctx, view, game, ui) {
  ctx.fillStyle = 'rgba(10, 26, 38, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, 290, 128, 700, 470, 18); ctx.fill();
  text(ctx, 'SUNNYSHORE STRIP', 640, 216, 46, '#bc4b51', 'center', true);
  text(ctx, 'a boardwalk tycoon', 640, 252, 20, '#30638e', 'center');
  text(ctx, 'Buy plots along the promenade and raise lemonade stands, burger', 640, 306, 16.5, '#20303f', 'center');
  text(ctx, 'shacks, arcades and a Ferris wheel. Set each kind of stall a price,', 640, 332, 16.5, '#20303f', 'center');
  text(ctx, 'keep the shelves stocked, hire hands, and mind the weather —', 640, 358, 16.5, '#20303f', 'center');
  text(ctx, 'ice cream flies in a heatwave and the arcade loves the rain.', 640, 384, 16.5, '#20303f', 'center');
  text(ctx, 'Rent lands every seventh night. Grow your net worth:', 640, 424, 16.5, '#20303f', 'center');
  text(ctx, STAR_GOALS.slice(0, 3).map((g, k) => `★ ${STAR_NAMES[k]} ${money(g)}`).join('    '), 640, 450, 13.5, '#5d7186', 'center');
  text(ctx, STAR_GOALS.slice(3).map((g, k) => `★ ${STAR_NAMES[k + 3]} ${money(g)}`).join('    '), 640, 472, 13.5, '#5d7186', 'center');
  ctx.fillStyle = '#30638e';
  rr(ctx, 490, 486, 300, 56, 12); ctx.fill();
  text(ctx, 'Open the strip', 640, 522, 21, '#ffffff', 'center', true);
  zone(view, 490, 486, 300, 56, 'start');
  text(ctx, 'Mouse to build and manage. Space pauses, F speeds up.', 640, 576, 13.5, '#5d7186', 'center');
}

function drawProfit(ctx, view, game, ui) {
  const report = game.lastReport;
  ctx.fillStyle = 'rgba(10, 26, 38, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, 370, 96, 540, 560, 16); ctx.fill();
  text(ctx, `Day ${report.day} — the till is counted`, 640, 148, 24, '#20303f', 'center', true);
  let y = 196;
  for (const line of report.lines) {
    text(ctx, line.label, 420, y, 17, '#20303f');
    text(ctx, money(line.amount), 860, y, 17, line.amount < 0 ? '#b3261e' : '#2e7d32', 'right', true);
    y += 32;
  }
  ctx.strokeStyle = '#c9b98f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(420, y - 16); ctx.lineTo(860, y - 16); ctx.stroke();
  text(ctx, 'Net for the day', 420, y + 16, 18, '#20303f', 'left', true);
  text(ctx, money(report.net), 860, y + 16, 18, report.net < 0 ? '#b3261e' : '#2e7d32', 'right', true);
  y += 58;
  text(ctx, `Served ${report.served} visitors, turned away ${report.missed}.`, 640, y, 15.5, '#5d7186', 'center');
  y += 30;
  text(ctx, `The till now holds ${money(report.balance)}; net worth ${money(report.worth)}.`, 640, y, 15.5, '#5d7186', 'center');
  y += 30;
  text(ctx, '★'.repeat(report.stars) + (report.stars ? ` ${STAR_NAMES[report.stars - 1]}` : 'No stars yet — the first is at $400 of worth'), 640, y, 16, '#b8860b', 'center', true);
  ctx.fillStyle = '#30638e';
  rr(ctx, 490, 566, 300, 52, 12); ctx.fill();
  text(ctx, `Open day ${report.day + 1}`, 640, 600, 19, '#ffffff', 'center', true);
  zone(view, 490, 566, 300, 52, 'continue');
}

// ---- the whole frame --------------------------------------------------------

export function draw(ctx, view, game, crowd, ui) {
  view.zones = [];
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSkyAndSea(ctx, game, ui.time);
  drawPlots(ctx, view, game, ui);
  drawCrowd(ctx, game, crowd);
  drawStrip(ctx, view, game, ui);
  if (ui.screen === 'play') drawPanel(ctx, view, game, { ...ui, crowdFolk: crowd.folk });
  if (ui.screen === 'title') drawTitle(ctx, view, game, ui);
  if (ui.screen === 'profit') drawProfit(ctx, view, game, ui);
}
