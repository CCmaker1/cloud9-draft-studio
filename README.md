# Draft Studio · Fearless

**Category 2 Submission — League of Legends: Macro Scouting & Draft Management System**  
*Built for Cloud9 x JetBrains: Sky's The Limit Hackathon 2026*

## Overview

**Draft Studio · Fearless** is a deterministic, zero-backend League of Legends coaching desk purpose-built for **Fearless Draft (Bo3 / Bo5)** series preparation and **GRID esports telemetry** review. Coaches and analysts can simulate full multi-game Fearless series, track shrinking champion pools across games, evaluate composition coverage with a transparent **Draft Advantage Index (DAI)**, and import supported GRID-style `.json`, `.jsonl`, or Zstandard-compressed `.zst` feeds directly in the browser.

## Key Features

- **Full Fearless Draft Bo3 / Bo5 State Machine (`src/engine/series.ts`, `src/engine/index.ts`)**:
  - Enforces standard 20-step competitive ban/pick order (`BRBRBR | BRRBBR | RBRB | RBBR`).
  - Automatically locks all 10 picked champions from completed games into the **Fearless Locked** pool for subsequent games in the series.
  - Supports multi-game tab switching (`G1`–`G5`), Undo (`Ctrl+Z`), Redo (`Ctrl+Y`), and safe history-forking when editing earlier games.
- **Flex-Role Backtracking & 171-Champion Tactical Pool (`src/engine/pool.ts`)**:
  - Automatically resolves multi-role flex picks (e.g., Poppy, Gragas, Pantheon, Aurora, Rumble) via backtracking so legal draft options stay accurate until all 5 roles are filled.
- **Deterministic Draft Advantage Index & 6-Axis Radar (`src/engine/index.ts`)**:
  - Scores compositions across **Engage, Frontline, Burst, Scaling, Range, and Peel**, plus curated synergy pairs and counter matchups.
  - Displays a 20-step **Draft Advantage Index (0–100, neutral = 50)** trajectory curve and concrete coaching insights. *(Explicitly framed as a heuristic composition index, not an empirical win probability.)*
- **Macro Scouting & In-Browser GRID Telemetry Importer (`src/engine/grid.ts`, `src/engine/scouting.ts`)**:
  - Tested with synthetic **GRID-style Series State JSON**, **JSONL event streams**, and **`.zst` (Zstandard)** compressed feeds locally in-browser via `fzstd` — zero server upload required.
  - Aggregates Blue/Red side win rates, opening pick priorities, and per-role champion pool depth.
  - Includes labeled **Synthetic Pro Series Samples** (`Northstar` vs `Ember`) so judges can evaluate every workflow immediately without external credentials.

## Quick Start

```bash
npm install
npm test        # Runs 45 Vitest unit tests across engine, Fearless series & GRID parser
npm run dev     # Launches local Vite dev server
npm run build   # Type-checks (tsc --noEmit) and builds production bundle
```

## Project Structure

```text
src/
  engine/
    types.ts      # Core TypeScript domain types
    pool.ts       # 171-champion tactical priors & flex roles
    index.ts      # Draft rules, backtracking role solver, DAI & recommender
    series.ts     # Fearless Bo3/Bo5 series state machine (undo/redo/game switch)
    grid.ts       # GRID JSON / JSONL / .zst streaming parser & validator
    scouting.ts   # Team scouting aggregation & labeled Synthetic samples
  components/
    RadarChart.tsx      # 6-axis Blue vs Red SVG tactical radar
    AdvantageCurve.tsx  # 20-step Draft Advantage Index SVG trajectory
  App.tsx         # Esports broadcast-style coaching desk UI
  styles.css      # Responsive dark broadcast theme
tests/
  engine.test.ts  # 27 engine & GRID parser unit tests
  series.test.ts  # 4 Fearless Bo3/Bo5 series state tests
  tempo.test.ts   # 14 macro, filtering and input validation tests
```

## License

Released under the [MIT License](./LICENSE).
