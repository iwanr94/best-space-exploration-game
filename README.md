# Astra Drift — Survey of the Veridia Belt

[![Last commit](https://img.shields.io/github/last-commit/iwanr94/best-space-exploration-game)](https://github.com/iwanr94/best-space-exploration-game)
[![Repo size](https://img.shields.io/github/repo-size/iwanr94/best-space-exploration-game)](https://github.com/iwanr94/best-space-exploration-game)
[![License: MIT](https://img.shields.io/github/license/iwanr94/best-space-exploration-game)](https://github.com/iwanr94/best-space-exploration-game/blob/main/LICENSE)

A complete, original 2D space exploration game for the [make.fun bounty "Make the best space exploration game"](https://make.fun/bounty/best-space-exploration-game-20261204-1200). Pilot the survey skiff **SV Kestrel** through the Veridia Belt: scan six sites, survey their resources, watch your fuel, and beat the 8-minute mission clock.

## How to play

- **W / ↑** thrust, **A / D** steer, **S** brake — the ship drifts, so every burn is a decision.
- **E / Space** scans a site in range; hold position near a charted site to survey it.
- **Click a site** to set a NAV target; **P** pauses, **R** restarts, **M** mutes.
- **Dock at Meridian Anchorage** (the ringed station) to refuel — thrusting far from home is a gamble.
- Survey all six sites before the clock runs out: Thalos (ore), Veyra (gas), Ilex (ice), Korr-Va (tech salvage), The Shimmer (xenocrystals), Nadir Deep (ore).

## Files

- `game/` — the playable game, plain static files, no network requests. Open `game/index.html` in desktop Chrome.
- `game/src/` — one job per file: `config.js` (tunables), `world.js` (belt generation), `ship.js` (flight model), `input.js` (keyboard + mouse), `render.js` (world drawing), `hud.js` (instruments, log, minimap), `game.js` (rules), `audio.js` (synth bleeps), `shots.js` (screenshot stages), `main.js` (bootstrap).
- `screenshots/` — four real renders of the game's own code in a browser.
- `main.ts` — the hand-in program (Node 22): copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Run it locally

```sh
node serve.ts          # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in
```

Screenshots are staged with `?shot=cover|scan|station|survey` — each one freezes the game in a fixed, lively state so the shot is reproducible.

## License

MIT — see [LICENSE](LICENSE).
