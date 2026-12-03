// input.js — turns the player's mouse and keys into game actions.
// view.js registers a fresh list of clickable zones on every frame;
// a click is matched against the topmost zone under the pointer, and
// the zone's action is handed to the controller main.js gave us.

import { VIEW_W, VIEW_H } from './crowd.js';

// Map a pointer event on the canvas to the game's 1280x800 stage.
export function toStage(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
  const shownW = VIEW_W * scale;
  const shownH = VIEW_H * scale;
  const x = (event.clientX - rect.left - (rect.width - shownW) / 2) / scale;
  const y = (event.clientY - rect.top - (rect.height - shownH) / 2) / scale;
  return { x, y };
}

export function attachInput(canvas, view, onAction, onKey) {
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toStage(canvas, event);
    // Later zones were drawn later, so they sit on top: scan backwards.
    for (let i = view.zones.length - 1; i >= 0; i--) {
      const z = view.zones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
        onAction(z.action, z.arg);
        return;
      }
    }
    onAction('background', null);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    onKey(event.key);
  });
}
