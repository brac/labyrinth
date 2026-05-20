import type { Rng } from "../rng/mulberry32.js";
import { mulberry32 } from "../rng/mulberry32.js";
import { fnv1aHash } from "../rng/hash.js";
import { Cell, type Maze, cellAt } from "./types.js";

export interface GenerateMazeOptions {
  readonly width: number;
  readonly height: number;
  readonly seed: string | number;
  readonly loopFraction?: number;
}

const DEFAULT_LOOP_FRACTION = 0.12;

export const generateMaze = (options: GenerateMazeOptions): Maze => {
  const { width, height } = options;
  if (width < 5 || height < 5) {
    throw new Error(`Maze must be at least 5x5; got ${width}x${height}`);
  }
  if (width % 2 === 0 || height % 2 === 0) {
    throw new Error(`Maze dimensions must be odd; got ${width}x${height}`);
  }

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

  return {
    width,
    height,
    cells,
    entrance: { x: 1, y: 0 },
  };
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
