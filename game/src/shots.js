// shots.js — stages the game for its screenshots. A `?shot=<name>` query puts
// the Kestrel, the log and the clock into a fixed, lively state so each shot
// shows the game at its best, deterministically, without playing it by hand.
//
//   cover   — mid-flight by the ringed giant Veyra, three sites found
//   scan    — scanning the ice moon Ilex, scan ring at 62%
//   station — docked at Meridian Anchorage, refuelling, log full
//   survey  — surveying Nadir Deep with a rich cargo hold
//
// The staged states are real game states (the same objects updateGame uses),
// so the screenshots are renders of the game's own code, never mock-ups.
import { CONFIG } from './config.js';

function stageLog(game, lines) {
  game.log = lines.map((text) => ({ text, tone: 'good' }));
}

function placeShip(game, x, y, angle) {
  game.ship.x = x;
  game.ship.y = y;
  game.ship.angle = angle;
  game.ship.vx = 0;
  game.ship.vy = 0;
}

function markDiscovered(game, id) {
  const site = game.world.sites.find((s) => s.id === id);
  if (site) site.discovered = true;
  return site;
}

function markSurveyed(game, id) {
  const site = markDiscovered(game, id);
  if (site) {
    site.surveyed = true;
    game.surveyedCount += 1;
    game.cargo[site.resource] += site.amount;
  }
  return site;
}

const STAGES = {
  cover(game) {
    // Flying past Veyra's rings with the belt ahead: Thalos and Ilex already
    // charted, Veyra in scan range, the log telling the story.
    markSurveyed(game, 'thalos');
    markDiscovered(game, 'ilex');
    markDiscovered(game, 'veyra');
    game.cargo.ore = 6;
    game.score = 250 + 150 + 60 + 250;
    game.timeLeft = 402;
    game.ship.fuel = 78;
    placeShip(game, 1500, 600, -0.5);
    game.ship.vx = 90;
    game.ship.vy = -30;
    game.ship.thrusting = true;
    game.navTarget = game.world.sites.find((s) => s.id === 'veyra');
    stageLog(game, [
      '▸ Thalos charted — ember world, ORE.',
      '▸ Surveyed Thalos: +6 ORE.',
      '▸ Ilex charted — ice moon, ICE.',
      '▸ Veyra charted — ringed giant, GAS.',
      '▸ NAV set — Veyra.',
    ]);
  },
  scan(game) {
    // Mid-scan of the ice moon: the ring is part-way round, the ship holds
    // station in the moon's pale light.
    markDiscovered(game, 'thalos');
    markSurveyed(game, 'thalos');
    game.cargo.ore = 6;
    game.score = 250 + 150 + 60;
    game.timeLeft = 351;
    game.ship.fuel = 64;
    placeShip(game, 2520, 640, -1.2);
    game.ship.thrusting = true;
    const ilex = game.world.sites.find((s) => s.id === 'ilex');
    game.scan = { site: ilex, elapsed: CONFIG.scanSeconds * 0.62, duration: CONFIG.scanSeconds };
    game.nearSite = ilex;
    stageLog(game, [
      '▸ Thalos charted — ember world, ORE.',
      '▸ Surveyed Thalos: +6 ORE.',
      '▸ Ilex in scan range — scanning…',
    ]);
  },
  station(game) {
    // Docked at home: tanks refilling, four sites charted, the log full of
    // finds, the belt map showing the explored half.
    markSurveyed(game, 'thalos');
    markSurveyed(game, 'ilex');
    markDiscovered(game, 'veyra');
    markDiscovered(game, 'shimmer');
    game.cargo.ore = 6;
    game.cargo.ice = 5;
    game.score = 250 + 150 + 60 + 250 + 150 + 60 + 250 + 250;
    game.timeLeft = 288;
    game.ship.fuel = 41;
    placeShip(game, 420, 1180, Math.PI / 2);
    stageLog(game, [
      '▸ Surveyed Thalos: +6 ORE.',
      '▸ Surveyed Ilex: +5 ICE.',
      '▸ Veyra charted — ringed giant, GAS.',
      '▸ The Shimmer charted — anomaly, XENO.',
      '▸ Docked at Meridian — refuelling.',
    ]);
  },
  survey(game) {
    // Deep in the belt, surveying Nadir Deep: five sites charted, a full
    // cargo hold, the clock ticking — the survey nearly done.
    markSurveyed(game, 'thalos');
    markSurveyed(game, 'ilex');
    markSurveyed(game, 'veyra');
    markSurveyed(game, 'shimmer');
    markDiscovered(game, 'nadir');
    game.cargo.ore = 13;
    game.cargo.ice = 5;
    game.cargo.gas = 6;
    game.cargo.xeno = 4;
    game.score = 2190;
    game.timeLeft = 174;
    game.ship.fuel = 52;
    placeShip(game, 1980, 1330, 0.4);
    game.ship.vx = 24;
    game.ship.vy = 10;
    const nadir = game.world.sites.find((s) => s.id === 'nadir');
    game.survey = { site: nadir, elapsed: CONFIG.surveySeconds * 0.55, duration: CONFIG.surveySeconds };
    game.nearSite = nadir;
    stageLog(game, [
      '▸ Surveyed Veyra: +6 GAS.',
      '▸ The Shimmer charted — anomaly, XENO.',
      '▸ Surveyed The Shimmer: +4 XENO.',
      '▸ Nadir Deep charted — asteroid field, ORE.',
      '▸ Surveying Nadir Deep — hold position…',
    ]);
  },
};

// Apply a named stage, if the page was opened with ?shot=<name>.
export function applyShot(game, params) {
  const name = params.get('shot');
  if (!name || !STAGES[name]) return false;
  game.phase = 'playing';
  STAGES[name](game);
  return true;
}
