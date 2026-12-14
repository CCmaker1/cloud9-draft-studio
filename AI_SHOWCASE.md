# Draft Studio · Fearless — Workflow & Engineering Case Study

> **Bonus Prize Entry (Best AI-Powered Workflow Story)**  
> Project: [Draft Studio · Fearless](https://github.com/CCmaker1/cloud9-draft-studio) | Live Demo: [https://ccmaker1.github.io/cloud9-draft-studio/](https://ccmaker1.github.io/cloud9-draft-studio/)

## 1. The Coaching Problem We Solved

In modern **Fearless Draft (Bo3 / Bo5)** League of Legends series, every champion picked in Game 1 is locked out for Games 2–5. A naive draft recommender can suggest a champion that looks strong individually while silently leaving the final player with **no legal role assignment** — especially when multi-role flex picks (e.g., Gragas, Poppy, Rumble, Aurora) are already on the board.

At the same time, coaches reviewing official **GRID** telemetry often receive multi-megabyte `.jsonl` or Zstandard-compressed `.zst` event archives and need fast, local-first scouting insights (side win rates, opening picks, objective shares, and early jungle routes) without uploading proprietary scrim data to third-party servers.

## 2. How We Structured the Engineering Workflow

We combined **JetBrains WebStorm 2026.3.1** (local TypeScript inspection, refactoring, and Vitest test execution) with a disciplined **dual-agent split** (Codex for pure deterministic engine & parser modules; Antigravity for the broadcast coaching desk UI, SVG visualizations, and CI/CD):

1. **Strict Interface-First Separation (`src/engine/` vs `src/App.tsx`)**:
   - The core domain logic (`pool.ts`, `index.ts`, `series.ts`, `grid.ts`, `scouting.ts`, `tempo.ts`) has zero React dependencies and runs deterministically in Node/Vitest.
   - The UI consumes only typed snapshots (`Draft`, `Analysis`, `Recommendation`, `Tempo`, `Match`), preventing UI state drift from corrupting draft legality.
2. **Real Defect Caught During Integration**:
   - **Flex-role deadlock prevention**: Backtracking role allocation (`assign()`) was tested with explicit regression cases forcing Gragas to flex to Mid when Ornn and Vi occupy Top and Jungle, ensuring illegal 5th picks are blocked before reaching the UI.
   - **Champion pool expansion mismatch**: When the champion pool expanded from **123 to 171 champions**, the search placeholder still displayed the stale count; we replaced the literal with dynamic `champions.length` and caught a duplicate `TempoPanel` import via `tsc --noEmit` before shipping.
   - **Honest analytical framing**: Rather than claiming an empirical win probability from heuristic priors, we explicitly framed the 0–100 score as a **Draft Advantage Index (DAI)** and clearly labeled all bundled scouting datasets as **Synthetic Pro Series Samples**.
3. **Zero-Backend GRID `.zst` Ingestion & Automated CI Gate**:
   - Built an in-browser streaming decompressor (`fzstd`) for `.json`, `.jsonl`, and `.zst` feeds with strict bounds checks (128 MiB file limit, 512 MiB decoded cap) and objective/jungle-path validation (`readMacro`).
   - Added a GitHub Actions workflow (`.github/workflows/deploy.yml`) that runs all **45 Vitest unit tests** (`engine.test.ts`: 27, `tempo.test.ts`: 14, `series.test.ts`: 4) plus `tsc --noEmit && vite build` before deploying to GitHub Pages.

## 3. Verification & Reproducibility

Verified locally in **JetBrains WebStorm 2026.3.1** and on GitHub Actions CI:

```bash
npm ci
npm test        # 3 test files, 45 passed (45)
npm run build   # tsc --noEmit && vite build — 0 errors
```

*(Note: AI coding assistants used were Google Antigravity and Codex; JetBrains WebStorm 2026.3.1 was used as the local IDE for inspection, verification, and test execution — we do not attribute other assistants' work to JetBrains AI.)*
