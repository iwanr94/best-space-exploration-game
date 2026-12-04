// hud.js — everything the pilot reads: the top instrument bar (fuel, cargo,
// mission clock, score), the discovery log, the minimap, and the title /
// complete / failed overlays. All drawn on the same canvas, so the screenshots
// show the whole game at a glance.
import { CONFIG, PALETTE } from './config.js';
import { shipSpeed } from './ship.js';

export function drawHud(ctx, game) {
  const viewW = ctx.canvas.width;
  const viewH = ctx.canvas.height;
  drawTopBar(ctx, game, viewW);
  drawDiscoveryLog(ctx, game, viewW);
  drawMinimap(ctx, game, viewW, viewH);
  drawHints(ctx, game, viewW, viewH);
  if (game.phase === 'title') drawTitle(ctx, game, viewW, viewH);
  if (game.phase === 'paused') drawPaused(ctx, viewW, viewH);
  if (game.phase === 'complete') drawComplete(ctx, game, viewW, viewH);
  if (game.phase === 'failed') drawFailed(ctx, game, viewW, viewH);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawTopBar(ctx, game, viewW) {
  const { ship, cargo, score, timeLeft } = game;
  const barH = 44;
  panel(ctx, 0, 0, viewW, barH);
  ctx.textBaseline = 'middle';

  // Title block.
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('ASTRA DRIFT', 12, 15);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '11px monospace';
  ctx.fillText('VERIDIA BELT SURVEY', 12, 32);

  // Fuel gauge.
  const fuelX = 210;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('FUEL', fuelX, 14);
  const gaugeW = 150;
  ctx.fillStyle = '#1a2a3a';
  ctx.fillRect(fuelX, 24, gaugeW, 10);
  const fuelFrac = Math.max(0, ship.fuel / CONFIG.fuelMax);
  ctx.fillStyle = fuelFrac > 0.25 ? PALETTE.green : PALETTE.red;
  ctx.fillRect(fuelX, 24, gaugeW * fuelFrac, 10);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '11px monospace';
  ctx.fillText(`${Math.ceil(ship.fuel)}%`, fuelX + gaugeW + 8, 29);

  // Cargo counts.
  const cargoX = 470;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('CARGO', cargoX, 14);
  ctx.font = '12px monospace';
  const cargoText = `ORE ${cargo.ore}   ICE ${cargo.ice}   GAS ${cargo.gas}   TECH ${cargo.tech}   XENO ${cargo.xeno}`;
  ctx.fillText(cargoText, cargoX, 31);

  // Mission clock.
  const clockX = viewW - 300;
  const mm = Math.floor(Math.max(0, timeLeft) / 60);
  const ss = Math.floor(Math.max(0, timeLeft) % 60);
  ctx.fillStyle = timeLeft < 60 ? PALETTE.red : PALETTE.text;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('MISSION CLOCK', clockX, 14);
  ctx.font = 'bold 16px monospace';
  ctx.fillText(`T-${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, clockX, 31);

  // Score and survey progress.
  const scoreX = viewW - 130;
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('SCORE', scoreX, 14);
  ctx.font = 'bold 16px monospace';
  ctx.fillText(String(score), scoreX, 31);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '11px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${game.surveyedCount}/6 SURVEYED`, viewW - 12, 31);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawDiscoveryLog(ctx, game, viewW) {
  const logW = 300;
  const logH = 148;
  const x = viewW - logW - 10;
  const y = 54;
  panel(ctx, x, y, logW, logH);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 10, y + 18);
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 26);
  ctx.lineTo(x + logW - 10, y + 26);
  ctx.stroke();
  ctx.font = '11px monospace';
  const entries = game.log.slice(-5);
  if (entries.length === 0) {
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('No discoveries yet.', x + 10, y + 48);
    ctx.fillText('Fly to a ? site and press E to scan.', x + 10, y + 66);
  } else {
    entries.forEach((entry, i) => {
      const ey = y + 46 + i * 20;
      ctx.fillStyle = entry.tone === 'good' ? PALETTE.green : PALETTE.text;
      ctx.fillText(truncateLine(ctx, entry.text, logW - 20), x + 10, ey);
    });
  }
  // Current objective line at the bottom of the panel.
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 11px monospace';
  ctx.fillText(`▸ ${currentObjective(game)}`, x + 10, y + logH - 10);
}

function currentObjective(game) {
  if (game.phase === 'complete') return 'Survey complete — fine flying, pilot.';
  const next = game.world.sites.find((s) => !s.discovered);
  if (next) return `Next: find ${next.name}.`;
  const pending = game.world.sites.find((s) => !s.surveyed);
  if (pending) return `Next: survey ${pending.name}.`;
  return 'All sites surveyed.';
}

// Shorten a line with an ellipsis so it never runs past the log panel.
function truncateLine(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 4 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

function drawMinimap(ctx, game, viewW, viewH) {
  const mapW = 190;
  const mapH = 118;
  const x = 10;
  const y = viewH - mapH - 10;
  panel(ctx, x, y, mapW, mapH);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('BELT MAP', x + 8, y + 15);
  const sx = (wx) => x + 8 + (wx / CONFIG.worldWidth) * (mapW - 16);
  const sy = (wy) => y + 20 + (wy / CONFIG.worldHeight) * (mapH - 28);
  // Station.
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.arc(sx(game.world.station.x), sy(game.world.station.y), 3, 0, Math.PI * 2);
  ctx.fill();
  // Sites: amber when pending, green when surveyed.
  for (const site of game.world.sites) {
    ctx.fillStyle = site.surveyed ? PALETTE.green : site.discovered ? PALETTE.amber : '#5a7288';
    ctx.beginPath();
    ctx.arc(sx(site.x), sy(site.y), site.surveyed ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // The ship, blinking.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(game.ship.x), sy(game.ship.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Viewport rectangle.
  if (game.camera) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeRect(
      sx(game.camera.x), sy(game.camera.y),
      (ctx.canvas.width / CONFIG.worldWidth) * (mapW - 16),
      (ctx.canvas.height / CONFIG.worldHeight) * (mapH - 28),
    );
  }
}

function drawHints(ctx, game, viewW, viewH) {
  if (game.phase !== 'playing') return;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  const speed = Math.round(shipSpeed(game.ship));
  ctx.fillText(`SPD ${speed}  •  W/↑ thrust   A/D steer   S brake   E scan   Click a site to set NAV   P pause   M mute`, 12, viewH - 14);
  const near = game.nearSite;
  if (game.scan) {
    const pct = Math.floor((game.scan.elapsed / game.scan.duration) * 100);
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`◉ Scanning ${game.scan.site.name} — ${pct}%`, viewW / 2, viewH - 52);
  } else if (near && !near.discovered) {
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`◉ ${near.name} in scan range — press E to SCAN`, viewW / 2, viewH - 52);
  } else if (near && near.discovered && !near.surveyed) {
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`◉ Surveying ${near.name} — hold position…`, viewW / 2, viewH - 52);
  } else if (game.ship.fuel < 25 && game.ship.fuel > 0) {
    ctx.fillStyle = PALETTE.red;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ LOW FUEL — dock at Meridian Anchorage to refuel', viewW / 2, viewH - 52);
  }
  ctx.textAlign = 'left';
}

function overlay(ctx, viewW, viewH) {
  ctx.fillStyle = 'rgba(4, 8, 16, 0.72)';
  ctx.fillRect(0, 0, viewW, viewH);
}

function drawTitle(ctx, game, viewW, viewH) {
  overlay(ctx, viewW, viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 44px monospace';
  ctx.fillText('ASTRA DRIFT', viewW / 2, viewH / 2 - 92);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 16px monospace';
  ctx.fillText('SURVEY OF THE VERIDIA BELT', viewW / 2, viewH / 2 - 62);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '14px monospace';
  ctx.fillText('Pilot the survey skiff SV Kestrel. Scan all six sites, survey their', viewW / 2, viewH / 2 - 22);
  ctx.fillText('resources, and mind your fuel — the clock runs for 8 minutes.', viewW / 2, viewH / 2 + 2);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '13px monospace';
  ctx.fillText('W / ↑ thrust    A / D steer    S brake    E scan    Click a site for NAV', viewW / 2, viewH / 2 + 34);
  ctx.fillText('Dock at Meridian Anchorage to refuel.  R restarts,  P pauses,  M mutes.', viewW / 2, viewH / 2 + 56);
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 16px monospace';
  ctx.fillText('— PRESS ENTER TO LAUNCH —', viewW / 2, viewH / 2 + 96);
  ctx.textAlign = 'left';
}

function drawPaused(ctx, viewW, viewH) {
  overlay(ctx, viewW, viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 28px monospace';
  ctx.fillText('PAUSED', viewW / 2, viewH / 2);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '14px monospace';
  ctx.fillText('Press P to resume', viewW / 2, viewH / 2 + 30);
  ctx.textAlign = 'left';
}

function drawComplete(ctx, game, viewW, viewH) {
  overlay(ctx, viewW, viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 34px monospace';
  ctx.fillText('SURVEY COMPLETE', viewW / 2, viewH / 2 - 58);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '15px monospace';
  ctx.fillText(`All six sites of the Veridia Belt charted. Final score ${game.score}.`, viewW / 2, viewH / 2 - 22);
  ctx.fillText(`Cargo: ORE ${game.cargo.ore}  ICE ${game.cargo.ice}  GAS ${game.cargo.gas}  TECH ${game.cargo.tech}  XENO ${game.cargo.xeno}`, viewW / 2, viewH / 2 + 6);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '13px monospace';
  ctx.fillText('Press R to fly the survey again', viewW / 2, viewH / 2 + 40);
  ctx.textAlign = 'left';
}

function drawFailed(ctx, game, viewW, viewH) {
  overlay(ctx, viewW, viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.red;
  ctx.font = 'bold 34px monospace';
  ctx.fillText(game.failReason === 'fuel' ? 'OUT OF FUEL' : 'TIME EXPIRED', viewW / 2, viewH / 2 - 58);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '15px monospace';
  ctx.fillText(
    game.failReason === 'fuel'
      ? 'The Kestrel drifts dark, far from Meridian Anchorage.'
      : 'The survey window closed with sites still uncharted.',
    viewW / 2, viewH / 2 - 22,
  );
  ctx.fillText(`Sites surveyed ${game.surveyedCount}/6 — score ${game.score}.`, viewW / 2, viewH / 2 + 6);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '13px monospace';
  ctx.fillText('Press R to try the survey again', viewW / 2, viewH / 2 + 40);
  ctx.textAlign = 'left';
}
