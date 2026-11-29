// input.js — keyboard and mouse state for the whole game.
// Raw KeyboardEvent.code values are kept in a held set; each frame main.js
// asks for a per-player "pad" snapshot (directions + attack buttons, with
// edge-triggered `pressed` flags so one key tap starts exactly one attack).
// Mouse clicks are queued with their canvas coordinates for menu buttons.

import { CONTROLS } from './config.js';

const held = new Set();
const pressedThisFrame = new Set();
const clickQueue = [];
let mouseX = 0;
let mouseY = 0;

export function attachInput(canvas) {
  window.addEventListener('keydown', (ev) => {
    // Keep the page from scrolling on arrows / space while we play.
    if (ev.code.startsWith('Arrow') || ev.code === 'Space') ev.preventDefault();
    if (!ev.repeat) pressedThisFrame.add(ev.code);
    held.add(ev.code);
  });
  window.addEventListener('keyup', (ev) => {
    held.delete(ev.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
  canvas.addEventListener('pointermove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    mouseY = ((ev.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    mouseX = x;
    mouseY = y;
    clickQueue.push({ x, y });
  });
}

// Called once at the end of every frame: the edge-trigger set is per-frame.
export function endFrame() {
  pressedThisFrame.clear();
}

export function wasPressed(code) {
  return pressedThisFrame.has(code);
}

export function isHeld(code) {
  return held.has(code);
}

export function mousePosition() {
  return { x: mouseX, y: mouseY };
}

// Drain the queued clicks (menu code consumes each click exactly once).
export function takeClicks() {
  const out = clickQueue.slice();
  clickQueue.length = 0;
  return out;
}

// Build one player's pad from their binding table. `toward` is +1 when the
// opponent stands to the right, -1 otherwise; "forward" follows the fighter.
function padFor(binding, facing) {
  const left = held.has(binding.left);
  const right = held.has(binding.right);
  let move = 0;
  if (left && !right) move = -1;
  if (right && !left) move = 1;
  return {
    move,
    forward: move === facing,
    back: move === -facing && move !== 0,
    jump: pressedThisFrame.has(binding.jump),
    jumpHeld: held.has(binding.jump),
    crouch: held.has(binding.crouch),
    block: held.has(binding.crouch),
    light: pressedThisFrame.has(binding.light),
    heavy: pressedThisFrame.has(binding.heavy),
    special: pressedThisFrame.has(binding.special),
    anyAttack: pressedThisFrame.has(binding.light)
      || pressedThisFrame.has(binding.heavy)
      || pressedThisFrame.has(binding.special),
  };
}

export function padP1(facing) {
  return padFor(CONTROLS.p1, facing);
}

export function padP2(facing) {
  // Player 2's special is listed as Semicolon; many layouts report the same
  // physical key as Quote, so accept either code for that one button.
  const binding = { ...CONTROLS.p2 };
  const pad = padFor(binding, facing);
  if (pressedThisFrame.has('Quote')) {
    pad.special = true;
    pad.anyAttack = true;
  }
  return pad;
}

// A neutral pad, used for frozen screenshot scenes and for a fighter whose
// side is driven by the AI module instead of the keyboard.
export function emptyPad() {
  return {
    move: 0, forward: false, back: false,
    jump: false, jumpHeld: false, crouch: false, block: false,
    light: false, heavy: false, special: false, anyAttack: false,
  };
}
