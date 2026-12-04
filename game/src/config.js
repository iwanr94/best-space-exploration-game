// config.js — every tunable number of Astra Drift in one place.
// Nothing here draws or moves; other modules read these values.
export const CONFIG = {
  // World size in world units (the camera shows a window of it).
  worldWidth: 3400,
  worldHeight: 2100,
  // Canvas the game was framed for; screenshots are taken at 1280x480.
  viewWidth: 1280,
  viewHeight: 480,
  // Ship flight.
  shipThrust: 260,
  shipTurn: 3.4,
  shipBrake: 0.92,
  shipDrag: 0.9985,
  shipMaxSpeed: 320,
  shipRadius: 14,
  // Fuel: 100 units at launch. Thrust burns it; docking refills it.
  fuelMax: 100,
  fuelBurnPerSecond: 3.2,
  fuelRefillPerSecond: 22,
  dockRadius: 90,
  // Mission clock, in seconds of play.
  missionSeconds: 480,
  // Scanning and surveying.
  scanRadius: 260,
  scanSeconds: 1.6,
  surveyRadius: 150,
  surveySeconds: 2.4,
  // Scoring.
  scorePerDiscovery: 250,
  scorePerSurvey: 150,
  cargoValue: { ore: 10, ice: 12, gas: 14, tech: 40, xeno: 60 },
  // Look.
  starCount: 260,
  asteroidCount: 46,
  particleCount: 90,
};

// The six survey targets of the Veridia Belt. Each one is a place worth
// reaching: a name, a kind, the resource it yields and where it sits.
export const SITES = [
  { id: 'thalos', name: 'Thalos', kind: 'ember world', resource: 'ore', amount: 6, x: 620, y: 480, radius: 64, color: '#e07840', ring: false },
  { id: 'veyra', name: 'Veyra', kind: 'ringed giant', resource: 'gas', amount: 6, x: 1650, y: 520, radius: 96, color: '#d8a860', ring: true },
  { id: 'ilex', name: 'Ilex', kind: 'ice moon', resource: 'ice', amount: 5, x: 2650, y: 520, radius: 52, color: '#9fd8e8', ring: false },
  { id: 'korrva', name: 'Korr-Va', kind: 'derelict station', resource: 'tech', amount: 4, x: 2900, y: 1560, radius: 46, color: '#b8b0c8', ring: false },
  { id: 'shimmer', name: 'The Shimmer', kind: 'anomaly', resource: 'xeno', amount: 4, x: 900, y: 1620, radius: 58, color: '#c080f0', ring: false },
  { id: 'nadir', name: 'Nadir Deep', kind: 'asteroid field', resource: 'ore', amount: 7, x: 2050, y: 1450, radius: 80, color: '#a89880', ring: false },
];

// Home base: the station the survey launches from and refuels at.
export const STATION = { name: 'Meridian Anchorage', x: 420, y: 1050, radius: 54 };

// Palette for the interface, kept in the fiction: amber instruments on deep space.
export const PALETTE = {
  panel: 'rgba(8, 14, 26, 0.82)',
  panelLine: 'rgba(120, 190, 255, 0.35)',
  text: '#dfeaf5',
  dim: '#8fa8c0',
  amber: '#ffb347',
  cyan: '#6fd3ff',
  green: '#7ce8a0',
  red: '#ff6b5e',
  violet: '#c080f0',
};
