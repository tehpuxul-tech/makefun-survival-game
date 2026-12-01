// Pulau Bertahan — keyboard and mouse. The canvas is a fixed 1280x720
// logical area scaled to the window, so clicks are mapped back through the
// canvas bounding box. Actions are queued and taken once per frame.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BUILD_FIRE = 4;
export const ACTION_BUILD_SHELTER = 8;
export const ACTION_EAT = 16;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;

  function logicalPoint(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * FIELD.width,
      y: ((clientY - r.top) / r.height) * FIELD.height,
    };
  }

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    if (e.key === ' ' || e.key === 'Enter') actions |= ACTION_CONFIRM;
    if (e.key === 'p' || e.key === 'P') actions |= ACTION_PAUSE;
    if (e.key === '1') actions |= ACTION_BUILD_FIRE;
    if (e.key === '2') actions |= ACTION_BUILD_SHELTER;
    if (e.key === 'e' || e.key === 'E') actions |= ACTION_EAT;
  }

  function onKeyUp(e) {
    keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  }

  function onMouseDown(e) {
    const p = logicalPoint(e.clientX, e.clientY);
    click = { x: p.x, y: p.y, pressed: true };
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  function direction() {
    let dx = 0;
    let dy = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) dx -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) dx += 1;
    if (keys.has('w') || keys.has('ArrowUp')) dy -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) dy += 1;
    return { dx, dy };
  }

  function takeActions() {
    const a = actions;
    actions = 0;
    return a;
  }

  function takeClick() {
    const c = click;
    click = null;
    return c;
  }

  return { direction, takeActions, takeClick };
}
