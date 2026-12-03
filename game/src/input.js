// input.js — mouse and keyboard for Sunnyshore Strip. Clicks are tested
// against the zones render.js registered while drawing the last frame;
// keys cover pause, fast-forward, mute and closing panels. Everything is
// forwarded to the dispatch function main.js gives us.

import { zoneAt } from './render.js';

// Convert a mouse event to stage coordinates (the canvas is letterboxed).
export function toStage(canvas, evt) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / 1280, rect.height / 800);
  const w = 1280 * scale;
  const h = 800 * scale;
  const ox = rect.left + (rect.width - w) / 2;
  const oy = rect.top + (rect.height - h) / 2;
  return { x: (evt.clientX - ox) / scale, y: (evt.clientY - oy) / scale };
}

export function bindInput(canvas, dispatch) {
  canvas.addEventListener('click', (evt) => {
    const { x, y } = toStage(canvas, evt);
    const z = zoneAt(x, y);
    if (z) dispatch(z.action, z.data);
  });
  canvas.addEventListener('mousemove', (evt) => {
    const { x, y } = toStage(canvas, evt);
    canvas.style.cursor = zoneAt(x, y) ? 'pointer' : 'default';
  });
  window.addEventListener('keydown', (evt) => {
    if (evt.key === ' ') { evt.preventDefault(); dispatch('pause', null); }
    else if (evt.key === 'f' || evt.key === 'F') dispatch('speed', null);
    else if (evt.key === 'm' || evt.key === 'M') dispatch('mute', null);
    else if (evt.key === 'Escape') dispatch('deselect', null);
    else if (evt.key === 'Enter') dispatch('enter', null);
  });
}
