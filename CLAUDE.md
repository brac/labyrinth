# Labyrinth

Seasonal multiplayer maze game. Deterministic maze, rising tide on a shared clock, ghosts of past runs. Cloudflare-first, Phaser frontend, no real-time netcode.

> **Vision and architectural reasoning:** [`docs/DESIGN.md`](docs/DESIGN.md) — read this first if you're new to the project.
> **Current state and what's next:** [`docs/STATUS.md`](docs/STATUS.md)

## Quick start

```bash
pnpm install
pnpm dev        # open http://localhost:5173
```

Requires Node 20+. Uses pnpm 9 via corepack — `corepack enable && corepack prepare pnpm@9.15.5 --activate` if missing.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Run the game via Vite dev server |
| `pnpm build` | Production build of every package |
| `pnpm test` | Run all tests (Vitest, shared package only — game has no unit tests in v0.1) |
| `pnpm typecheck` | Strict TypeScript check across the workspace |
| `pnpm maze:print [seed] [size]` | ASCII-print a maze to verify gen by eye |

## Workspace

```
labyrinth/
├── apps/game/             Phaser 3 frontend (Vite)
├── packages/shared/       Pure TS: maze gen, tide curve, recording codec, seeded RNG
└── docs/                  DESIGN.md (vision), STATUS.md (current milestone)
```

`packages/shared` is **side-effect-free and platform-agnostic** — no DOM, no Phaser, no Cloudflare globals, no node-only APIs in committed source (test setup polyfills `CompressionStream` for Node).

## Conventions

- **TypeScript strict.** `noUncheckedIndexedAccess` is on; index access returns `T | undefined` and must be narrowed.
- **No `any`** without a `// reason:` comment.
- **Immutable shapes** — `readonly`, spread for updates, never mutate inputs.
- **Files:** kebab-case for filenames, `PascalCase` for classes/types, `camelCase` for functions and variables.
- **Determinism is load-bearing.** Anything in `packages/shared` must be deterministic from inputs alone. The maze, the tide level, the low point — given the same season seed and time, every player sees the same state. No `Math.random()`, no `Date.now()` outside the entrypoints.
- **Path imports:** `@labyrinth/shared` (and subpaths). No relative `../../` chains across packages.
- **Side effects live in `apps/`, never in `packages/shared`.**
- **Tests live next to the file** they test: `foo.ts` + `foo.test.ts`.

## Architecture pointers

- Maze grid is odd-dimensioned (51×51 in v0.1). Floor cells at odd coords, walls between. Entrance at top edge, low point near the bottom.
- Tide is a function of `(seasonId, elapsedSec)` and floods upward from the low point via BFS over reachable floor cells below the surface.
- Recordings are 10 Hz tick streams of `(x, y, facing, action)`, JSON + gzip via the native `CompressionStream`. A 3-minute run packs to ~1 KB.
- v0.1 has no backend. Ghost storage is `localStorage` keyed by season; the recording codec is the same one v0.2 will ship over the wire to a Cloudflare Worker — that's the point of building it locally first.

## Verifying changes

After any change in `packages/shared`:

```bash
pnpm test            # all shared tests must pass
pnpm typecheck       # strict check
pnpm maze:print      # visually sanity-check maze generation
```

After any change in `apps/game`:

```bash
pnpm dev             # browser at localhost:5173
                     # WASD/arrows move; survive the tide; reload to see your ghost
```

## What this is NOT

Read `docs/DESIGN.md` § *What This Project Is NOT*. Briefly: no real-time netcode, no combat, no party play, no D&D mechanics, no roguelike-per-run, no infinite mode.
