// ship.js — the survey ship SV Kestrel: position, heading, velocity, fuel and
// the thrust / brake / drift flight model. No drawing here; render.js draws it.
import { CONFIG } from './config.js';

export function createShip(x, y) {
  return {
    x,
    y,
    angle: -Math.PI / 2, // nose up at launch
    vx: 0,
    vy: 0,
    fuel: CONFIG.fuelMax,
    thrusting: false,
    braking: false,
    stranded: false,
  };
}

// One physics step. `keys` carries the held inputs; returns the fuel burned.
export function updateShip(ship, keys, dt) {
  ship.thrusting = false;
  ship.braking = false;
  let burned = 0;
  if (ship.fuel <= 0) {
    ship.stranded = true;
  } else if (keys.thrust) {
    const ax = Math.cos(ship.angle) * CONFIG.shipThrust;
    const ay = Math.sin(ship.angle) * CONFIG.shipThrust;
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    burned = CONFIG.fuelBurnPerSecond * dt;
    ship.thrusting = true;
  }
  if (keys.left) ship.angle -= CONFIG.shipTurn * dt;
  if (keys.right) ship.angle += CONFIG.shipTurn * dt;
  if (keys.brake) {
    ship.vx *= Math.pow(CONFIG.shipBrake, dt * 60);
    ship.vy *= Math.pow(CONFIG.shipBrake, dt * 60);
    ship.braking = true;
  }
  // Drag and the speed cap keep the drift readable, never endless.
  ship.vx *= Math.pow(CONFIG.shipDrag, dt * 60);
  ship.vy *= Math.pow(CONFIG.shipDrag, dt * 60);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.shipMaxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.shipMaxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.shipMaxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The belt has edges: bounce softly instead of leaving the map.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > CONFIG.worldWidth - 20) { ship.x = CONFIG.worldWidth - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > CONFIG.worldHeight - 20) { ship.y = CONFIG.worldHeight - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }
  ship.fuel = Math.max(0, ship.fuel - burned);
  if (ship.fuel <= 0) ship.stranded = true;
  return burned;
}

// Speed in world units per second, for the HUD.
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Point the nose at a world point (used by mouse click-to-aim).
export function aimShipAt(ship, x, y) {
  ship.angle = Math.atan2(y - ship.y, x - ship.x);
}
