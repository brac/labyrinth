# Labyrinth

A seasonal multiplayer maze game. Every player runs the same maze against the same rising tide on the same clock. You're surrounded by the ghosts of everyone who came before — recorded runs played back in real time. Read the dead. Find the center. Get out.

## Core Concept

- **Same maze for everyone in a season.** Deterministic generation from a season seed.
- **Same tide on the same clock.** The tide rises over real time, identical for all players in a season. Tide level at minute N is the same for every player.
- **Ghosts are recordings, not live players.** No real-time netcode. Your run is recorded; finished runs feed the ghost pool for future players.
- **No combat.** The threats are spatial: the tide, the maze itself, a minotaur (or multiple) somewhere inside, environmental hazards.
- **Push-your-luck loot.** Treasure deeper in. Getting out is the real game.
- **No map.** Visibility is limited. Memory and ghost-reading are your navigation tools.

The ghosts are the soul of the game. A rush of ghosts running past you carries information you couldn't encode in a corpse — that's the design beat we're protecting at every layer.

## Stack

### Frontend
- **Phaser 3** for the game itself (tilemap, sprites, camera, input)
- **TypeScript** strict mode
- **Vite** as build tool
- **No UI framework** — single HTML page wrapping the Phaser canvas, menus in plain HTML/CSS or Phaser scenes
- Deployed to **Cloudflare Pages**

### Backend
- **Cloudflare Workers** running **Hono**
- **TypeScript** strict mode
- **Cloudflare D1** (SQLite) for relational data: seasons, mazes, players, run metadata
- **Cloudflare R2** for ghost recording blobs once they outgrow D1 rows (start in D1, migrate when needed)
- **Cloudflare KV** if we need fast lookup caches for hot data
- No external auth provider. Anonymous accounts keyed by a browser-generated token, optional display name.

### Monorepo
- **Nx** workspace
- `apps/game` — Phaser frontend
- `apps/api` — Hono Worker
- `packages/shared` — types, maze generation, recording schema, anything used by both sides

### Assets
- **Kenney.nl CC0 packs** only, at least to start. No custom art.
- Pick one cohesive tile pack early and constrain the visual design to what's in it. Top-down 1-bit, top-down RPG, or dungeon — pick one and commit.
- Asset choice is locked before maze gen is written, because tile size affects everything downstream.

## Architectural Decisions

### Why recordings, not real-time multiplayer
The game feels multiplayer but the infrastructure is read-heavy CRUD. No websockets, no game server, no state sync, no netcode. Massive scope reduction. The ghosts are async writes from past players and async reads by current players. Everything caches.

### Why Cloudflare end-to-end
- Edge-deployed reads of ghost data — players near each other geographically hit the same cached responses.
- D1 is enough database for this workload. Don't reach for Postgres.
- R2 has no egress fees, which matters because recordings are the bulk of the data being served.
- One platform, one deploy pipeline, one bill.

### Why deterministic generation
The maze for season N is generated from `hash(season_id)`. Both client and server can generate it from the seed. The client doesn't need the server to tell it what the maze looks like — it builds it locally. The server only validates runs and stores recordings.

This means: no maze data sent over the wire, ever. Just a season ID. The maze is the *code*.

### Why ghosts are sampled, not exhaustive
We don't render every ghost ever. We send the client a curated batch per session: maybe 20-50 ghosts, weighted toward interesting runs (got far, found the center, died spectacularly, etc.). The client interpolates positions client-side from compressed recordings.

## Data Model (initial sketch)

```
seasons
  id (text, e.g. "2026-W21")
  seed (text)
  started_at (timestamp)
  ends_at (timestamp)
  tide_curve (json) -- parameters for the tide function

players
  id (uuid)
  token (text, browser-generated, unique)
  display_name (text, nullable)
  created_at (timestamp)

runs
  id (uuid)
  player_id (uuid)
  season_id (text)
  started_at (timestamp)
  ended_at (timestamp, nullable)
  outcome (text: 'escaped' | 'drowned' | 'killed' | 'quit')
  depth_reached (int) -- furthest grid distance from entrance
  loot_value (int)
  recording_ref (text) -- D1 row ID or R2 object key
  is_visible (bool) -- whether this run can appear as a ghost

recordings
  run_id (uuid)
  data (blob) -- compressed position/action stream
```

Recording format: think keyframes every N ticks, with deltas in between. Aim for <50KB per run.

## Recording Format (sketch — refine in implementation)

Per tick (10–20 Hz):
- player position (x, y) — quantized to grid or sub-grid
- facing direction
- action flag (interact, drop, pick up, etc.)
- optional: held-item ID

Stored as a delta-encoded binary stream. Keyframe every ~5 seconds for seek support. Compress with gzip before storage; modern browsers decompress natively.

## Tide System

- Tide level is a deterministic function of `(season_id, elapsed_seconds_since_season_start)`.
- Curve is non-linear — slow at first, accelerating. Specifics tunable per season.
- Tide floods the maze from a fixed direction (lowest point on the map). When water reaches your tile, you drown.
- Ghosts experience the *same* tide their original run experienced — so when you play and see a ghost from yesterday, you see them reacting to the tide level *at that point in their run*, which matches the tide level at the same point in yours. This is automatic from the deterministic-clock design.

## Maze Generation

- Deterministic from `(season_seed, maze_params)`.
- Big — multiple zones, the player should never see the whole thing in one run.
- Centerpiece: a treasure room (the "labyrinth's heart") with a minotaur guarding it.
- Mid-maze hazards: pit traps, collapsing floors, one-way doors.
- Items scattered throughout, weighted by depth.
- The generation algorithm is open — recursive backtracker, Wilson's, or hand-tuned dungeon BSP. Try a few; pick what produces the right *feel*. Mazes that are pure single-corridor are boring; we want loops, dead ends, rooms, varied path lengths.

## Project Structure

```
labyrinth/
├── apps/
│   ├── game/                 # Phaser frontend
│   │   ├── src/
│   │   │   ├── scenes/       # Phaser scenes: boot, menu, maze, end
│   │   │   ├── systems/      # tide, recording, ghost playback, input
│   │   │   ├── entities/     # player, ghost, minotaur, items
│   │   │   └── main.ts
│   │   ├── index.html
│   │   └── vite.config.ts
│   └── api/                  # Hono Worker
│       ├── src/
│       │   ├── routes/       # seasons, runs, recordings, ghosts
│       │   ├── db/           # D1 queries, migrations
│       │   ├── storage/      # R2 helpers
│       │   └── index.ts
│       └── wrangler.toml
├── packages/
│   └── shared/
│       ├── src/
│       │   ├── maze/         # deterministic maze gen
│       │   ├── tide/         # tide curve fn
│       │   ├── recording/    # encode/decode
│       │   └── types.ts
│       └── package.json
├── nx.json
├── package.json
└── CLAUDE.md
```

## API Surface (initial)

```
GET  /seasons/current              → current season metadata
GET  /seasons/:id                  → season metadata by ID
POST /players                      → create anon player, return token
POST /runs                         → start a run; returns run_id
PATCH /runs/:id                    → update run (heartbeat, end)
POST /runs/:id/recording           → upload final recording blob
GET  /seasons/:id/ghosts           → sampled batch of ghost recordings
                                     query params: count, weighting, region
```

Auth: bearer token in `Authorization` header, generated on player creation and stored client-side in localStorage.

## Conventions

- **TypeScript strict everywhere.** No `any` without a comment explaining why.
- **Shared types live in `packages/shared`.** If the client and server both need to know the shape, it goes there. No duplication.
- **No runtime type validation at trust boundaries.** Use Zod or Valibot in `packages/shared` and run validators at the API edge.
- **Pure functions in `packages/shared`.** Maze gen, tide calc, recording codecs — all pure, all testable, all deterministic. No DOM, no Cloudflare globals, no Phaser.
- **Side effects live in apps, never in shared.**
- **Naming:** kebab-case for files, PascalCase for types and classes, camelCase for functions and variables.
- **Imports:** absolute imports via Nx path aliases; no `../../../` chains.

## Development Workflow

- `nx serve game` — run frontend with Vite dev server
- `nx serve api` — run worker locally via Wrangler
- `nx test shared` — run tests on shared logic
- `nx build` — build everything for deploy
- D1 migrations live in `apps/api/src/db/migrations/` and run via Wrangler.

Local dev uses Wrangler's local D1 + R2 emulation. No remote calls during dev unless explicitly testing deployment.

## Testing Strategy

- **`packages/shared` is the priority for tests.** Maze gen, tide curve, recording codec — these must be deterministic and correct. Vitest, full unit coverage.
- **API routes get integration tests** via Wrangler's test harness.
- **Frontend gets minimal tests** — Phaser is hard to test and not the point. Smoke tests for menu flows are enough.
- **Deterministic seeds in all tests.** No `Math.random()` outside tests for randomness; use seeded RNG in `packages/shared`.

## Build Order (suggested)

This is the order things should come online — each step is a working demo:

1. **Nx workspace + shared package skeleton.** Just types and an empty maze gen function. Build passes.
2. **Maze generation in `shared`.** Produces a 2D grid. Render it with a debug HTML page that draws to canvas. Tune until it feels right.
3. **Phaser scene that renders the maze** using one Kenney tile pack. Player can walk around. No tide, no ghosts, no items.
4. **Tide system.** Tide rises over a fast accelerated clock for testing. Player can drown.
5. **Recording + playback.** Record your own run, play it back as a ghost in the same session. Pure client-side.
6. **Cloudflare Worker scaffolding.** D1 schema, season endpoint, player creation. Frontend talks to API.
7. **Run lifecycle.** Start a run, upload recording on completion, list runs.
8. **Ghost fetching and rendering.** Client requests ghosts for the current season, renders them.
9. **Items, treasure, the minotaur.** The "game" part. Iterate on feel.
10. **Visibility/lighting system.** The "no map, easy to get lost" feel.
11. **Polish: tide visuals, ghost rendering style, sound, menus, run summary screen.**
12. **Deploy.** Cloudflare Pages + Workers + D1 + R2.

Resist the urge to do these out of order. Each step de-risks the next.

## Open Design Questions

These need decisions before they bite us:

- **How big is the maze?** Affects asset count, perf, run length. Start small (50x50?), tune up.
- **How long is a season?** A week feels right. Affects how many ghosts accumulate.
- **Ghosts visible through walls?** Default: no, but audio cues pass through.
- **Are *your* ghosts visible to *you* on subsequent runs?** Probably yes — you see your past attempts.
- **What does a ghost look like when its recording ends in death?** Crumple? Fade? Freeze and let the tide take them? Tone-defining detail.
- **How many ghosts on screen at once?** Performance ceiling. Start at 20, see how it feels.
- **Minotaur behavior.** Deterministic pathfinding from the seed? Reacts to player position? Just sits in the center? Lean simple first.
- **Loot/scoring.** What does "winning" look like — escape with anything, escape with the most valuable item, escape from the deepest point? Probably some combination scored.

## What This Project Is NOT

- Not a Crawlers clone. No combat. No D&D mechanics. No party play. No real-time multiplayer.
- Not a roguelike in the procedural-per-run sense. The maze is shared.
- Not a Phaser showcase. The interesting part is the architecture and the design idea.
- Not infinite. Seasons end. Mazes change.
- Not voice-chat or social. Ghosts communicate only through movement.

## Portfolio Pitch

> A seasonal multiplayer maze game where every player runs the same labyrinth against the same rising tide, surrounded by the ghosts of everyone who came before. Built on Cloudflare's edge with Phaser, Hono, D1, and R2 — multiplayer feel, zero netcode, scales to thousands of players for pennies a month.