import type { Rng } from "../rng/mulberry32.js";
import { mulberry32 } from "../rng/mulberry32.js";
import { fnv1aHash } from "../rng/hash.js";
import { Cell, type Coord, type Maze, type Morsel, cellAt } from "./types.js";

export interface GenerateMazeOptions {
  readonly width: number;
  readonly height: number;
  readonly seed: string | number;
  readonly loopFraction?: number;
  readonly chestMinDepthFraction?: number;
  readonly originMinSeparation?: number;
  readonly morselCount?: number;
  readonly morselMinDepth?: number;
  readonly torchCount?: number;
  readonly torchMinSeparation?: number;
}

const DEFAULT_LOOP_FRACTION = 0.12;
const DEFAULT_CHEST_MIN_DEPTH_FRACTION = 0.5;
const DEFAULT_ORIGIN_MIN_SEPARATION = 12;
const DEFAULT_MORSEL_COUNT = 12;
const DEFAULT_MORSEL_MIN_DEPTH = 5;
const DEFAULT_TORCH_COUNT = 20;
const DEFAULT_TORCH_MIN_SEPARATION = 6;
const CHEST_VALUE = 25;

export const generateMaze = (options: GenerateMazeOptions): Maze => {
  const { width, height } = options;
  if (width < 5 || height < 5) {
    throw new Error(`Maze must be at least 5x5; got ${width}x${height}`);
  }
  if (width % 2 === 0 || height % 2 === 0) {
    throw new Error(`Maze dimensions must be odd; got ${width}x${height}`);
  }

  const seedStr = typeof options.seed === "string" ? options.seed : String(options.seed);
  const seedNum =
    typeof options.seed === "number" ? options.seed >>> 0 : fnv1aHash(options.seed);
  const rng = mulberry32(seedNum);

  const cells = new Array<Cell>(width * height).fill(Cell.Wall);
  const idx = (x: number, y: number): number => y * width + x;
  const set = (x: number, y: number, c: Cell): void => {
    cells[idx(x, y)] = c;
  };

  carvePassages(width, height, cells, idx, set, rng);
  carveLoops(width, height, cells, idx, rng, options.loopFraction ?? DEFAULT_LOOP_FRACTION);

  set(1, 0, Cell.Floor);

  const partial: Maze = {
    width,
    height,
    cells,
    entrance: { x: 1, y: 0 },
    chest: { x: 1, y: 0 },
    chestValue: CHEST_VALUE,
    origin: { x: 1, y: 0 },
    morsels: [],
    torches: [],
  };

  const fromEntrance = bfsDistances(partial, partial.entrance);
  const chest = pickChest(
    fromEntrance,
    width,
    mulberry32(fnv1aHash(`chest:${seedStr}`)),
    options.chestMinDepthFraction ?? DEFAULT_CHEST_MIN_DEPTH_FRACTION,
  );

  const fromChest = bfsDistances({ ...partial, chest }, chest);
  const origin = pickOrigin(
    fromEntrance,
    fromChest,
    width,
    mulberry32(fnv1aHash(`origin:${seedStr}`)),
    options.chestMinDepthFraction ?? DEFAULT_CHEST_MIN_DEPTH_FRACTION,
    options.originMinSeparation ?? DEFAULT_ORIGIN_MIN_SEPARATION,
    chest.y * width + chest.x,
  );

  const morsels = pickMorsels(
    fromEntrance,
    width,
    mulberry32(fnv1aHash(`morsels:${seedStr}`)),
    options.morselCount ?? DEFAULT_MORSEL_COUNT,
    options.morselMinDepth ?? DEFAULT_MORSEL_MIN_DEPTH,
    {
      chestIdx: chest.y * width + chest.x,
      originIdx: origin.y * width + origin.x,
      entranceIdx: partial.entrance.y * width + partial.entrance.x,
    },
  );

  const morselIdxs = new Set(morsels.map((m) => m.coord.y * width + m.coord.x));
  const torches = pickTorches(
    { ...partial, morsels },
    fromEntrance,
    mulberry32(fnv1aHash(`torches:${seedStr}`)),
    options.torchCount ?? DEFAULT_TORCH_COUNT,
    options.torchMinSeparation ?? DEFAULT_TORCH_MIN_SEPARATION,
    {
      chestIdx: chest.y * width + chest.x,
      originIdx: origin.y * width + origin.x,
      entranceIdx: partial.entrance.y * width + partial.entrance.x,
      morselIdxs,
    },
  );

  return {
    width,
    height,
    cells,
    entrance: partial.entrance,
    chest,
    chestValue: CHEST_VALUE,
    origin,
    morsels,
    torches,
  };
};

const pickTorches = (
  maze: Maze,
  fromEntrance: ReadonlyMap<number, number>,
  rng: Rng,
  count: number,
  minSeparation: number,
  exclude: {
    chestIdx: number;
    originIdx: number;
    entranceIdx: number;
    morselIdxs: ReadonlySet<number>;
  },
): Coord[] => {
  const excludeSet = new Set<number>([
    exclude.chestIdx,
    exclude.originIdx,
    exclude.entranceIdx,
    ...exclude.morselIdxs,
  ]);

  const candidates: number[] = [];
  for (const idx of fromEntrance.keys()) {
    if (excludeSet.has(idx)) continue;
    candidates.push(idx);
  }

  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = candidates[i]!;
    candidates[i] = candidates[j]!;
    candidates[j] = tmp;
  }

  const placed: Coord[] = [];
  const placedIdxs = new Set<number>();

  for (const idx of candidates) {
    if (placed.length >= count) break;
    if (!farFromAll(maze, idx, placedIdxs, minSeparation)) continue;
    const coord = { x: idx % maze.width, y: Math.floor(idx / maze.width) };
    placed.push(coord);
    placedIdxs.add(idx);
  }

  if (placed.length < count) {
    for (const idx of candidates) {
      if (placed.length >= count) break;
      if (placedIdxs.has(idx)) continue;
      const coord = { x: idx % maze.width, y: Math.floor(idx / maze.width) };
      placed.push(coord);
      placedIdxs.add(idx);
    }
  }

  return placed;
};

const farFromAll = (
  maze: Maze,
  candidate: number,
  others: ReadonlySet<number>,
  minSeparation: number,
): boolean => {
  if (others.size === 0) return true;
  const cx = candidate % maze.width;
  const cy = Math.floor(candidate / maze.width);
  for (const other of others) {
    const ox = other % maze.width;
    const oy = Math.floor(other / maze.width);
    const manhattan = Math.abs(cx - ox) + Math.abs(cy - oy);
    if (manhattan < minSeparation) return false;
  }
  return true;
};

const pickMorsels = (
  fromEntrance: ReadonlyMap<number, number>,
  width: number,
  rng: Rng,
  count: number,
  minDepth: number,
  exclude: { chestIdx: number; originIdx: number; entranceIdx: number },
): Morsel[] => {
  let maxDepth = 0;
  for (const d of fromEntrance.values()) if (d > maxDepth) maxDepth = d;

  const excludeSet = new Set([exclude.chestIdx, exclude.originIdx, exclude.entranceIdx]);
  const candidates: Array<{ idx: number; depth: number }> = [];
  for (const [idx, depth] of fromEntrance) {
    if (excludeSet.has(idx)) continue;
    if (depth < minDepth) continue;
    candidates.push({ idx, depth });
  }

  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = candidates[i]!;
    candidates[i] = candidates[j]!;
    candidates[j] = tmp;
  }

  const picked = candidates.slice(0, Math.min(count, candidates.length));
  return picked.map(({ idx, depth }) => {
    const frac = maxDepth > 0 ? depth / maxDepth : 0;
    const value = frac >= 0.8 ? 5 : frac >= 0.6 ? 3 : frac >= 0.4 ? 2 : 1;
    return {
      coord: { x: idx % width, y: Math.floor(idx / width) },
      value,
    };
  });
};

const bfsDistances = (maze: Maze, start: Coord): Map<number, number> => {
  const result = new Map<number, number>();
  if (cellAt(maze, start.x, start.y) !== Cell.Floor) return result;
  const startIdx = start.y * maze.width + start.x;
  result.set(startIdx, 0);
  const queue: number[] = [startIdx];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const d = result.get(cur)!;
    const x = cur % maze.width;
    const y = Math.floor(cur / maze.width);
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ] as ReadonlyArray<readonly [number, number]>) {
      if (cellAt(maze, nx, ny) !== Cell.Floor) continue;
      const nIdx = ny * maze.width + nx;
      if (result.has(nIdx)) continue;
      result.set(nIdx, d + 1);
      queue.push(nIdx);
    }
  }
  return result;
};

const pickChest = (
  fromEntrance: ReadonlyMap<number, number>,
  width: number,
  rng: Rng,
  minDepthFraction: number,
): Coord => {
  let maxDepth = 0;
  for (const d of fromEntrance.values()) if (d > maxDepth) maxDepth = d;
  const threshold = maxDepth * minDepthFraction;
  const pool: number[] = [];
  for (const [i, d] of fromEntrance) if (d >= threshold) pool.push(i);
  if (pool.length === 0) throw new Error("no candidates for chest placement");
  const pick = pool[Math.floor(rng() * pool.length)]!;
  return { x: pick % width, y: Math.floor(pick / width) };
};

const pickOrigin = (
  fromEntrance: ReadonlyMap<number, number>,
  fromChest: ReadonlyMap<number, number>,
  width: number,
  rng: Rng,
  minDepthFraction: number,
  minSeparation: number,
  chestIdx: number,
): Coord => {
  let maxDepth = 0;
  for (const d of fromEntrance.values()) if (d > maxDepth) maxDepth = d;
  const threshold = maxDepth * minDepthFraction;

  const eligible: number[] = [];
  for (const [i, d] of fromEntrance) {
    if (i === chestIdx) continue;
    if (d < threshold) continue;
    const distFromChest = fromChest.get(i) ?? 0;
    if (distFromChest < minSeparation) continue;
    eligible.push(i);
  }
  const pool = eligible.length > 0 ? eligible : fallbackPool(fromEntrance, chestIdx);
  if (pool.length === 0) throw new Error("no candidates for origin placement");
  const pick = pool[Math.floor(rng() * pool.length)]!;
  return { x: pick % width, y: Math.floor(pick / width) };
};

const fallbackPool = (
  fromEntrance: ReadonlyMap<number, number>,
  chestIdx: number,
): number[] => {
  const all: number[] = [];
  for (const [i] of fromEntrance) if (i !== chestIdx) all.push(i);
  return all;
};

const carvePassages = (
  width: number,
  height: number,
  cells: Cell[],
  idx: (x: number, y: number) => number,
  set: (x: number, y: number, c: Cell) => void,
  rng: Rng,
): void => {
  set(1, 1, Cell.Floor);
  const stack: Array<readonly [number, number]> = [[1, 1]];

  while (stack.length > 0) {
    const top = stack[stack.length - 1]!;
    const [x, y] = top;
    const candidates: Array<readonly [number, number]> = [];
    if (x + 2 < width - 1 && cells[idx(x + 2, y)] === Cell.Wall) candidates.push([x + 2, y]);
    if (x - 2 > 0 && cells[idx(x - 2, y)] === Cell.Wall) candidates.push([x - 2, y]);
    if (y + 2 < height - 1 && cells[idx(x, y + 2)] === Cell.Wall) candidates.push([x, y + 2]);
    if (y - 2 > 0 && cells[idx(x, y - 2)] === Cell.Wall) candidates.push([x, y - 2]);

    if (candidates.length === 0) {
      stack.pop();
      continue;
    }
    const pick = candidates[Math.floor(rng() * candidates.length)]!;
    const [nx, ny] = pick;
    set((x + nx) / 2, (y + ny) / 2, Cell.Floor);
    set(nx, ny, Cell.Floor);
    stack.push([nx, ny]);
  }
};

const carveLoops = (
  width: number,
  height: number,
  cells: Cell[],
  idx: (x: number, y: number) => number,
  rng: Rng,
  fraction: number,
): void => {
  if (fraction <= 0) return;

  const removable: Array<readonly [number, number]> = [];
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      if (cells[idx(x, y)] !== Cell.Wall) continue;
      const horizontal =
        x % 2 === 0 && y % 2 === 1 &&
        cells[idx(x - 1, y)] === Cell.Floor &&
        cells[idx(x + 1, y)] === Cell.Floor;
      const vertical =
        x % 2 === 1 && y % 2 === 0 &&
        cells[idx(x, y - 1)] === Cell.Floor &&
        cells[idx(x, y + 1)] === Cell.Floor;
      if (horizontal || vertical) removable.push([x, y]);
    }
  }

  for (let i = removable.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = removable[i]!;
    removable[i] = removable[j]!;
    removable[j] = tmp;
  }

  const toCarve = Math.floor(removable.length * fraction);
  for (let i = 0; i < toCarve; i += 1) {
    const [x, y] = removable[i]!;
    cells[idx(x, y)] = Cell.Floor;
  }
};

export const reachableFloorCells = (maze: Maze): Set<number> => {
  const start = maze.entrance.y * maze.width + maze.entrance.x;
  const visited = new Set<number>([start]);
  const queue: number[] = [start];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const x = cur % maze.width;
    const y = Math.floor(cur / maze.width);
    const neighbors: Array<[number, number]> = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (cellAt(maze, nx, ny) !== Cell.Floor) continue;
      const nIdx = ny * maze.width + nx;
      if (visited.has(nIdx)) continue;
      visited.add(nIdx);
      queue.push(nIdx);
    }
  }
  return visited;
};
