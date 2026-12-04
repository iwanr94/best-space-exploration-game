// main.js — boots Astra Drift: sizes the canvas, wires input, runs the frame
// loop and draws the world and the HUD. The game itself lives in game.js.
import { createGame, updateGame } from './game.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { createInput, attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = createGame();
const input = createInput();
attachInput(input, canvas);

// The canvas always fills the window; the game draws in window pixels.
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// A screenshot stage (?shot=cover etc.) puts the game into a fixed lively
// state before the first frame; without it the title screen shows. A staged
// game is frozen: it draws (twinkle, rings, flame) but never updates, so the
// screenshot always shows the staged moment, not a later one.
const params = new URLSearchParams(window.location.search);
const staged = applyShot(game, params);

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!staged) updateGame(game, input, dt);
  drawWorld(ctx, game, now);
  drawHud(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
