# Status

## Current version: **v0.1** (in active development)

v0.1 is the **full single-player loop**, all client-side. It de-risks the hardest design beat — *does the ghost mechanic carry feeling?* — before any backend work.

### What ships in v0.1

| Milestone | Status |
|---|---|
| M1. pnpm + Nx + TS-strict workspace, Phaser canvas boots | ✅ |
| M2. Deterministic maze (recursive backtracker + 12% loop carving), seeded from season id | ✅ |
| M3. Phaser scene renders maze + WASD/arrow player movement with wall collision | ✅ |
| M4. Tide system: non-linear curve + BFS flood from low point, player drowns | ✅ |
| M5. Recording (10 Hz, gzipped JSON) + self-ghost playback via `localStorage` | ✅ |
| M6. Docs: CLAUDE.md slim, DESIGN.md preserved, STATUS.md | ✅ |

### Out of scope for v0.1

- Any backend (Hono, Wrangler, D1, R2, KV)
- Multiplayer / remote ghosts
- Items, treasure, the minotaur
- Visibility / lighting system
- Audio
- Polished menus (functional only)
- CI / deploy / Cloudflare Pages
- Scoring, leaderboards
- Multiple seasons

### End-to-end verification (run this before tagging v0.1)

1. `pnpm install`
2. `pnpm test` — all shared tests green
3. `pnpm build` — clean production build of both packages
4. `pnpm dev` and open http://localhost:5173
5. Maze appears (51×51). Reload → same maze.
6. WASD/arrows move the player; walls block.
7. Wait long enough — tide reaches you → "you drowned" screen.
8. Press space to restart. **A translucent ghost** retraces your previous run.
9. DevTools → `localStorage` shows `labyrinth:lastRun:2026-W21` ≤ 50 KB.

If all 9 pass, v0.1 ships.

## Next: v0.2 — backend + remote ghosts

When v0.1 verification passes, the following come online (steps 6–8 of the [original build order](DESIGN.md#build-order-suggested)):

1. **Cloudflare Worker scaffolding.** Hono routes, Wrangler local, D1 schema + migrations.
2. **Run lifecycle endpoints.** `POST /players`, `POST /runs`, `PATCH /runs/:id`, `POST /runs/:id/recording`, `GET /seasons/current`.
3. **Ghost fetching and rendering.** `GET /seasons/:id/ghosts` returns a curated batch; client renders N ghosts in parallel using the same `recording/` module from v0.1.

The shared `recording/` codec ships unchanged between v0.1 and v0.2 — that's the architectural win of building local-first.

## Open design questions (still unresolved)

Carried from [`docs/DESIGN.md` § *Open Design Questions*](DESIGN.md#open-design-questions). The ones most likely to matter for v0.2 sequencing:

- **How big is the maze?** v0.1 ships 51×51. Tune up if it feels too small once ghosts are remote.
- **Ghost visibility through walls?** Currently no (line-of-sight not implemented either way). Decide before v0.3 visibility/lighting.
- **How many ghosts on screen at once?** v0.2 starts at 20 — tune from there.
- **What does a ghost look like when its recording ends in death?** v0.1 fades out over 1.2s. Worth experimenting with: crumple, freeze, get-taken-by-tide.
