// game.js — the state machine of Astra Drift: title, playing, paused, complete
// and failed; scanning, surveying, docking, the discovery log, particles and
// the mission clock. It owns the rules; render.js and hud.js only draw them.
import { CONFIG, STATION } from './config.js';
import { createWorld, nearestScannableSite, nearestSurveyableSite, distanceToStation, updateAsteroids } from './world.js';
import { createShip, updateShip, aimShipAt } from './ship.js';
import { drainPressed, drainClick } from './input.js';
import { playScan, playDiscovery, playSurvey, playLowFuel, ensureAudio, toggleMute } from './audio.js';

export function createGame() {
  const world = createWorld();
  return {
    phase: 'title', // title | playing | paused | complete | failed
    world,
    ship: createShip(STATION.x, STATION.y + 130),
    cargo: { ore: 0, ice: 0, gas: 0, tech: 0, xeno: 0 },
    score: 0,
    timeLeft: CONFIG.missionSeconds,
    log: [],
    particles: [],
    scan: null, // { site, elapsed, duration }
    survey: null, // { site, elapsed, duration }
    navTarget: null,
    nearSite: null,
    surveyedCount: 0,
    failReason: null,
    camera: null,
    lowFuelWarned: false,
    elapsed: 0,
  };
}

// Put a fresh survey back on the table.
export function resetGame(game) {
  const fresh = createGame();
  Object.assign(game, fresh);
  game.phase = 'playing';
}

export function addLog(game, text, tone = 'info') {
  game.log.push({ text, tone });
  if (game.log.length > 40) game.log.shift();
}

function burstParticles(game, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 90;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 0.7, maxLife: 0.7,
      color,
    });
  }
  if (game.particles.length > CONFIG.particleCount) {
    game.particles.splice(0, game.particles.length - CONFIG.particleCount);
  }
}

function updateParticles(game, dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

function startScan(game, site) {
  game.scan = { site, elapsed: 0, duration: CONFIG.scanSeconds };
  playScan();
}

function finishScan(game) {
  const site = game.scan.site;
  site.discovered = true;
  game.scan = null;
  game.score += CONFIG.scorePerDiscovery;
  addLog(game, `▸ ${site.name} charted — ${site.kind}, ${site.resource.toUpperCase()}.`, 'good');
  burstParticles(game, site.x, site.y, '#6fd3ff', 18);
  playDiscovery();
}

function finishSurvey(game) {
  const site = game.survey.site;
  site.surveyed = true;
  game.survey = null;
  game.surveyedCount += 1;
  game.cargo[site.resource] += site.amount;
  game.score += CONFIG.scorePerSurvey + CONFIG.cargoValue[site.resource] * site.amount;
  addLog(game, `▸ Surveyed ${site.name}: +${site.amount} ${site.resource.toUpperCase()}.`, 'good');
  burstParticles(game, game.ship.x, game.ship.y, '#ffb347', 16);
  playSurvey();
  if (game.surveyedCount === game.world.sites.length) {
    game.phase = 'complete';
    addLog(game, '▸ Survey complete — all sites charted.', 'good');
  }
}

function updatePlaying(game, input, dt) {
  const { ship, world } = game;
  game.elapsed += dt;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.phase = 'failed';
    game.failReason = 'time';
    addLog(game, '▸ Mission clock expired.', 'info');
    return;
  }

  // Steering and thrust.
  updateShip(ship, input.keys, dt);
  updateAsteroids(world, dt);
  updateParticles(game, dt);

  // Thrust exhaust behind the ship.
  if (ship.thrusting && Math.random() < 0.6) {
    const back = ship.angle + Math.PI;
    game.particles.push({
      x: ship.x + Math.cos(back) * 14,
      y: ship.y + Math.sin(back) * 14,
      vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 20,
      vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 20,
      life: 0.4, maxLife: 0.4,
      color: '#ffb347',
    });
  }

  // Docking: slow and close to the station refuels the Kestrel.
  const dockDist = distanceToStation(world, ship.x, ship.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (dockDist < CONFIG.dockRadius && speed < 60 && ship.fuel < CONFIG.fuelMax) {
    ship.fuel = Math.min(CONFIG.fuelMax, ship.fuel + CONFIG.fuelRefillPerSecond * dt);
    if (!game.dockingLogged) {
      game.dockingLogged = true;
      addLog(game, '▸ Docked at Meridian — refuelling.', 'info');
    }
  } else {
    game.dockingLogged = false;
  }

  // Low-fuel warning, once per dip below 25.
  if (ship.fuel < 25 && !game.lowFuelWarned) {
    game.lowFuelWarned = true;
    playLowFuel();
    addLog(game, '▸ LOW FUEL — return to Meridian.', 'info');
  } else if (ship.fuel > 40) {
    game.lowFuelWarned = false;
  }

  // What site is the ship near, for hints and for scan / survey?
  const scannable = nearestScannableSite(world, ship.x, ship.y);
  const surveyable = nearestSurveyableSite(world, ship.x, ship.y);
  game.nearSite = surveyable ?? scannable;

  // Scanning: E (or Space) starts it; it runs while the ship stays in range.
  if (game.scan) {
    const site = game.scan.site;
    const stillNear = Math.hypot(site.x - ship.x, site.y - ship.y) - site.radius < CONFIG.scanRadius;
    if (!stillNear) {
      game.scan = null;
      addLog(game, `▸ Scan of ${site.name} lost.`, 'info');
    } else {
      game.scan.elapsed += dt;
      if (game.scan.elapsed >= game.scan.duration) finishScan(game);
    }
  }
  // Surveying: automatic while the ship holds still near a discovered site.
  if (!game.scan && surveyable) {
    if (!game.survey || game.survey.site !== surveyable) {
      game.survey = { site: surveyable, elapsed: 0, duration: CONFIG.surveySeconds };
    }
    game.survey.elapsed += dt;
    if (game.survey.elapsed >= game.survey.duration) finishSurvey(game);
  } else {
    game.survey = null;
  }

  // Stranded: no fuel and drifting away from the station ends the survey.
  if (ship.stranded && dockDist > CONFIG.dockRadius + 40 && speed < 5) {
    game.phase = 'failed';
    game.failReason = 'fuel';
    addLog(game, '▸ Out of fuel — drifting dark.', 'info');
  }

  // Mouse: click a site to set a NAV target and aim the nose at it.
  const click = drainClick(input);
  if (click && game.camera) {
    const wx = click.x + game.camera.x;
    const wy = click.y + game.camera.y;
    const clicked = world.sites.find((s) => Math.hypot(s.x - wx, s.y - wy) < s.radius + 24);
    if (clicked) {
      game.navTarget = clicked;
      aimShipAt(ship, clicked.x, clicked.y);
      addLog(game, `▸ NAV set — ${clicked.name}.`, 'info');
    } else if (Math.hypot(world.station.x - wx, world.station.y - wy) < world.station.radius + 24) {
      game.navTarget = world.station;
      aimShipAt(ship, world.station.x, world.station.y);
      addLog(game, '▸ NAV set — Meridian Anchorage.', 'info');
    } else {
      game.navTarget = null;
    }
  }
  // Reaching a NAV target clears it.
  if (game.navTarget && Math.hypot(game.navTarget.x - ship.x, game.navTarget.y - ship.y) < 120) {
    game.navTarget = null;
  }
}

// One frame of the game. `pressed` are the one-shot actions queued this frame.
export function updateGame(game, input, dt) {
  const pressed = drainPressed(input);
  for (const action of pressed) {
    if (action === 'mute') {
      ensureAudio();
      toggleMute();
    }
    if (action === 'launch' && game.phase === 'title') {
      ensureAudio();
      game.phase = 'playing';
      addLog(game, '▸ Kestrel away — survey the belt.', 'info');
    }
    if (action === 'restart' && (game.phase === 'complete' || game.phase === 'failed')) {
      resetGame(game);
    }
    if (action === 'pause' && (game.phase === 'playing' || game.phase === 'paused')) {
      game.phase = game.phase === 'playing' ? 'paused' : 'playing';
    }
    if (action === 'scan' && game.phase === 'playing' && !game.scan) {
      const site = nearestScannableSite(game.world, game.ship.x, game.ship.y);
      if (site) startScan(game, site);
    }
  }
  if (game.phase === 'playing') updatePlaying(game, input, dt);
}
