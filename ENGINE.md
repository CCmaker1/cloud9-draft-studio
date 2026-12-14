# Draft model and validation

This is a pre-match planning aid for exploring alternate drafts. There is no live client, telemetry collection or network inference. Built-in matches and player profiles are fictional.

## Reading the scores

The radar uses the per-axis mean of manually assigned 10–90 ratings for engage, frontline, burst, scaling, range and peel. Each team gets 55% of its mean capped-axis coverage (each axis capped at 65), 18% of its weakest axis, up to 4 points for damage diversity, 2 each for early/late and frontline/range balance, 4 per listed pairing and 3 per net directional counter. The damage heuristic excludes primary supports and assigns half a point to each type for hybrid kits. All priors are editable in src/engine/pool.ts and index.ts. These values are subjective and patch-independent.

The blue index starts at 50. The difference between team scores is multiplied by the smaller pick count divided by five, then added to 50, rounded and clamped to 0–100. Red uses the complement. No historical calibration or win prediction is implied. Bans change availability without awarding points. Recommendations score hypothetical team improvements and role flexibility. On bans the evaluated team is the opponent. Only one action is considered at a time.

## Series and scouting

Role feasibility uses backtracking. In a series, both sides lose all previous picks. Standard bans expire. In the series module editing a past game clears later drafts. The UI may expose only a subset of library operations. Role-based scouting infers one feasible assignment and cannot identify a player from picks alone. Missing outcomes do not count as losses.

## File contract

Use one JSON object with actions, an array of matches, or JSON Lines, optionally compressed as .jsonl.zst. An action has side (blue or red), type (ban or pick) and id (lowercase name, letters and digits). The adapter also reads seriesState.games[].draftActions and common team-picked-character / team-banned-character events with a named target. Inferred sides, incomplete drafts and incompatible siblings produce warnings. Unknown names, invalid order and duplicates fail closed for that draft. No conversion of opaque numeric character IDs is attempted. Snapshots are preferred over individual events. Maximum file size 128 MiB, decoded JSONL 512 MiB. Import only files you are authorized to process.

## Verification

Run npm ci, npm test and npm run build with Node 24. The synthetic fixtures exercise draft order, flex reassignment, five games of carryover, seeded trials, undo/redo, scout summaries, JSON, JSONL and Zstandard. Official event feeds have not been validated. Do not redistribute licensed data or claim verified production-feed compatibility.

## Macro scouting

Try public/synthetic-grid.json in the scouting tab. Synthetic Coast took three of four observed dragons. Switch to Synthetic Ridge to see the complementary 25%. Imported games replace the example set. Restore Synthetic Samples returns to the separate 20-game fictional profiles and the three playable drafts.

The numerator counts captures. The denominator counts captures on both sides across games with complete pairs. First tower requires explicit attribution. No observations is displayed as a dash. Opening route is an explicit tag, not inferred from a draft. For single-game control use macro.control.dragon = { "blue": 3, "red": 1 } with the same pair format for grubs, herald, baron and firstTower. macro.routes.blue and macro.routes.red accept top, bot or invade. The adapter also accepts per-team objectives as count maps or type/count arrays, and earlyJunglePath as a route tag. Use final game snapshots for totals. It does not reconstruct paths from raw positions.

The 171-entry pool covers 44 of the 45 most contested champions in the [Worlds 2026 presence table](https://ggez.gg/worlds/champions) checked on 14 December 2026. Locke is missing. Presence checks only verify name coverage. Ratings and roles are handcrafted.

See ENGINE_API.md for generated TypeScript declarations.
