// world.js — builds the Veridia Belt: the starfield, the drifting asteroids,
// the six survey sites and the home station, all from one fixed seed.
import { CONFIG, SITES, STATION } from './config.js';
import { mulberry32, rangeRandom } from './random.js';

export function createWorld(seed = 20261204) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < CONFIG.starCount; i++) {
    stars.push({
      x: rand() * CONFIG.worldWidth,
      y: rand() * CONFIG.worldHeight,
      size: rangeRandom(rand, 0.6, 2.2),
      twinkle: rangeRandom(rand, 0, Math.PI * 2),
      warm: rand() < 0.22,
    });
  }
  const asteroids = [];
  for (let i = 0; i < CONFIG.asteroidCount; i++) {
    asteroids.push({
      x: rand() * CONFIG.worldWidth,
      y: rand() * CONFIG.worldHeight,
      radius: rangeRandom(rand, 8, 26),
      angle: rand() * Math.PI * 2,
      spin: rangeRandom(rand, -0.3, 0.3),
      vx: rangeRandom(rand, -6, 6),
      vy: rangeRandom(rand, -6, 6),
      shade: rangeRandom(rand, 0.35, 0.7),
    });
  }
  // Sites start undiscovered and unsurveyed; the game flips these flags.
  const sites = SITES.map((site) => ({ ...site, discovered: false, surveyed: false }));
  return { stars, asteroids, sites, station: { ...STATION } };
}

// Drift the asteroids a small step; called once per frame.
export function updateAsteroids(world, dt) {
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < 0) rock.x += CONFIG.worldWidth;
    if (rock.x > CONFIG.worldWidth) rock.x -= CONFIG.worldWidth;
    if (rock.y < 0) rock.y += CONFIG.worldHeight;
    if (rock.y > CONFIG.worldHeight) rock.y -= CONFIG.worldHeight;
  }
}

// The nearest undiscovered site inside scan range of a point, or null.
export function nearestScannableSite(world, x, y) {
  let best = null;
  let bestDist = CONFIG.scanRadius;
  for (const site of world.sites) {
    if (site.discovered) continue;
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}

// The nearest discovered-but-unsurveyed site inside survey range, or null.
export function nearestSurveyableSite(world, x, y) {
  let best = null;
  let bestDist = CONFIG.surveyRadius;
  for (const site of world.sites) {
    if (!site.discovered || site.surveyed) continue;
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}

// Distance from a point to the home station's edge.
export function distanceToStation(world, x, y) {
  return Math.hypot(world.station.x - x, world.station.y - y) - world.station.radius;
}
