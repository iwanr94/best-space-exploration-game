// render.js — draws the world on the canvas: nebula, stars, planets, station,
// asteroids, the ship and its thrust, scan rings and the nav line. The HUD
// (panels, log, minimap, overlays) lives in hud.js.
import { CONFIG, PALETTE } from './config.js';

// A radial gradient cached per planet colour so the frame stays cheap.
const planetGradients = new Map();
function planetGradient(ctx, site) {
  const key = site.color + site.radius;
  if (!planetGradients.has(key)) {
    const g = ctx.createRadialGradient(
      -site.radius * 0.35, -site.radius * 0.35, site.radius * 0.1,
      0, 0, site.radius,
    );
    g.addColorStop(0, lighten(site.color));
    g.addColorStop(0.55, site.color);
    g.addColorStop(1, darken(site.color));
    planetGradients.set(key, g);
  }
  return planetGradients.get(key);
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lighten(hex) {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)})`;
}

function darken(hex) {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${Math.floor(r * 0.35)}, ${Math.floor(g * 0.35)}, ${Math.floor(b * 0.35)})`;
}

// Camera: the ship stays centred; the view never leaves the belt.
export function cameraFor(ship, viewW, viewH) {
  const x = Math.max(viewW / 2, Math.min(CONFIG.worldWidth - viewW / 2, ship.x));
  const y = Math.max(viewH / 2, Math.min(CONFIG.worldHeight - viewH / 2, ship.y));
  return { x: x - viewW / 2, y: y - viewH / 2 };
}

export function drawWorld(ctx, game, time) {
  const { world, ship } = game;
  const viewW = ctx.canvas.width;
  const viewH = ctx.canvas.height;
  const cam = cameraFor(ship, viewW, viewH);
  game.camera = cam;

  // Deep space.
  const sky = ctx.createLinearGradient(0, 0, 0, viewH);
  sky.addColorStop(0, '#050914');
  sky.addColorStop(0.6, '#0a1024');
  sky.addColorStop(1, '#120a24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, viewW, viewH);

  // Nebula wash: three soft blobs fixed in world space.
  drawNebula(ctx, cam, 700, 500, 520, 'rgba(90, 60, 160, 0.16)');
  drawNebula(ctx, cam, 2400, 1500, 620, 'rgba(30, 110, 140, 0.14)');
  drawNebula(ctx, cam, 1700, 300, 420, 'rgba(170, 80, 60, 0.10)');

  // Stars, twinkling slowly.
  for (const star of world.stars) {
    const sx = star.x - cam.x;
    const sy = star.y - cam.y;
    if (sx < -4 || sx > viewW + 4 || sy < -4 || sy > viewH + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 0.001 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffe6b8' : '#cfe4ff';
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // Home station.
  drawStation(ctx, world.station, cam, time);
  // Planets, moons, the anomaly and the derelict.
  for (const site of world.sites) drawSite(ctx, site, cam, time);
  // Drifting rocks.
  for (const rock of world.asteroids) drawAsteroid(ctx, rock, cam);
  // Exhaust particles, then the ship itself.
  drawParticles(ctx, game, cam);
  drawShip(ctx, ship, cam, time);
  // Scan ring and nav line sit above the world.
  if (game.scan) drawScanRing(ctx, game, cam);
  if (game.navTarget) drawNavLine(ctx, ship, game.navTarget, cam, time);
}

function drawNebula(ctx, cam, x, y, radius, color) {
  const sx = x - cam.x;
  const sy = y - cam.y;
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
}

function drawStation(ctx, station, cam, time) {
  const sx = station.x - cam.x;
  const sy = station.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(time * 0.0004) * 0.05);
  // Ring.
  ctx.strokeStyle = '#7fb8d8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, station.radius, 0, Math.PI * 2);
  ctx.stroke();
  // Spokes and hub.
  ctx.strokeStyle = '#4a7ea0';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.lineTo(Math.cos(a) * station.radius, Math.sin(a) * station.radius);
    ctx.stroke();
  }
  ctx.fillStyle = '#cfe4ff';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  // Blinking dock light.
  ctx.fillStyle = Math.sin(time * 0.006) > 0 ? '#7ce8a0' : '#2a5a40';
  ctx.beginPath();
  ctx.arc(station.radius, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The station's name sits below it: above it is the instrument bar.
  drawLabel(ctx, sx, sy + station.radius + 20, station.name, PALETTE.cyan);
}

function drawSite(ctx, site, cam, time) {
  const sx = site.x - cam.x;
  const sy = site.y - cam.y;
  const r = site.radius;
  ctx.save();
  ctx.translate(sx, sy);
  if (site.kind === 'anomaly') {
    // The Shimmer: a pulsing violet swirl, not a solid world.
    const pulse = 1 + 0.08 * Math.sin(time * 0.003);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * pulse);
    g.addColorStop(0, 'rgba(220, 160, 255, 0.85)');
    g.addColorStop(0.5, 'rgba(150, 80, 230, 0.45)');
    g.addColorStop(1, 'rgba(90, 30, 160, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 170, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, time * 0.001, time * 0.001 + Math.PI * 1.4);
    ctx.stroke();
  } else if (site.kind === 'asteroid field') {
    // Nadir Deep: a cluster of rocks with a faint dust ring.
    ctx.strokeStyle = 'rgba(180, 160, 130, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#8a7a62';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      const d = r * (0.35 + ((i * 37) % 10) / 22);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 7 + ((i * 13) % 9), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === 'derelict station') {
    // Korr-Va: a broken ring, dark hull, one amber window still lit.
    ctx.strokeStyle = '#8a8296';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, 0.3, Math.PI * 1.7);
    ctx.stroke();
    ctx.fillStyle = '#5a5468';
    ctx.fillRect(-r * 0.5, -8, r, 16);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(-r * 0.2, -3, 10, 6);
  } else {
    // Solid worlds: shaded sphere, surface bands, craters for the ice moon.
    ctx.fillStyle = planetGradient(ctx, site);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r, -r * 0.25, r * 2, r * 0.28);
    ctx.fillRect(-r, r * 0.35, r * 2, r * 0.2);
    if (site.kind === 'ice moon') {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#0a2438';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(-r * 0.5 + i * r * 0.28, r * 0.1 + ((i % 2) ? 8 : -10), 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  if (site.ring) {
    ctx.strokeStyle = 'rgba(230, 200, 140, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // Undiscovered sites show as a faint "?" ping; discovered ones get a name.
  // Labels sit above the world, or below it when the top bar would cover them.
  const labelBelow = sy - r - 30 < 56;
  const nameY = labelBelow ? sy + r + 18 : sy - r - 14;
  const pendingY = labelBelow ? sy + r + 32 : sy - r - 28;
  if (site.discovered) {
    drawLabel(ctx, sx, nameY, `${site.name} — ${site.kind}`, PALETTE.text);
    if (!site.surveyed) {
      ctx.fillStyle = PALETTE.amber;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SURVEY PENDING', sx, pendingY);
    }
  } else {
    const pulse = 0.6 + 0.4 * Math.sin(time * 0.004);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, r + 10 + 4 * Math.sin(time * 0.004), 0, Math.PI * 2);
    ctx.stroke();
    // A dark badge behind the "?" so it reads on pale worlds too.
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(6, 24, 40, 0.85)';
    ctx.beginPath();
    ctx.arc(sx, sy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('?', sx, sy + 6);
    ctx.globalAlpha = 1;
  }
}

function drawAsteroid(ctx, rock, cam) {
  const sx = rock.x - cam.x;
  const sy = rock.y - cam.y;
  if (sx < -40 || sx > ctx.canvas.width + 40 || sy < -40 || sy > ctx.canvas.height + 40) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rock.angle);
  ctx.fillStyle = `rgb(${Math.floor(120 * rock.shade)}, ${Math.floor(108 * rock.shade)}, ${Math.floor(92 * rock.shade)})`;
  ctx.beginPath();
  ctx.moveTo(-rock.radius, -rock.radius * 0.4);
  ctx.lineTo(-rock.radius * 0.3, -rock.radius);
  ctx.lineTo(rock.radius * 0.8, -rock.radius * 0.5);
  ctx.lineTo(rock.radius, rock.radius * 0.4);
  ctx.lineTo(rock.radius * 0.2, rock.radius);
  ctx.lineTo(-rock.radius * 0.7, rock.radius * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, ship, cam, time) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Thrust flame, flickering.
  if (ship.thrusting) {
    const flick = 16 + 6 * Math.sin(time * 0.05) + 3 * Math.sin(time * 0.13);
    const flame = ctx.createLinearGradient(0, 10, 0, 10 + flick);
    flame.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flick);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept survey skiff, amber nose, pale belly.
  ctx.fillStyle = '#e8eef5';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 12);
  ctx.lineTo(4, 8);
  ctx.lineTo(-4, 8);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(5, -4);
  ctx.lineTo(-5, -4);
  ctx.closePath();
  ctx.fill();
  // Cockpit glass.
  ctx.fillStyle = '#6fd3ff';
  ctx.beginPath();
  ctx.arc(0, -2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Soft engine glow on the world, behind the HUD.
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = '#6fd3ff';
  ctx.beginPath();
  ctx.arc(sx, sy, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, game, cam) {
  for (const p of game.particles) {
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
  }
  ctx.globalAlpha = 1;
}

function drawScanRing(ctx, game, cam) {
  const site = game.scan.site;
  const sx = site.x - cam.x;
  const sy = site.y - cam.y;
  const progress = game.scan.elapsed / game.scan.duration;
  ctx.save();
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, site.radius + 16, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(111, 211, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sx, sy, site.radius + 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  // Below the world: above it the instrument bar would cover the text.
  ctx.fillText(`SCANNING ${Math.floor(progress * 100)}%`, sx, sy + site.radius + 26);
  ctx.restore();
}

function drawNavLine(ctx, ship, target, cam, time) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  const tx = target.x - cam.x;
  const ty = target.y - cam.y;
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.lineDashOffset = -time * 0.02;
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  // Midway along the line: on the target it would sit on the planet itself.
  ctx.fillText(`NAV → ${target.name}`, (sx + tx) / 2, (sy + ty) / 2 - 10);
  ctx.restore();
}

function drawLabel(ctx, x, y, text, color) {
  ctx.fillStyle = color;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}
