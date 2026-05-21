import { Cell, type Maze, cellAt } from "../maze/types.js";

export interface SpreadData {
  readonly distances: ReadonlyMap<number, number>;
  readonly parents: ReadonlyMap<number, number>;
}

export const computeSpread = (
  maze: Maze,
  source: { readonly x: number; readonly y: number },
): SpreadData => {
  const distances = new Map<number, number>();
  const parents = new Map<number, number>();
  if (cellAt(maze, source.x, source.y) !== Cell.Floor) {
    return { distances, parents };
  }

  const startIdx = source.y * maze.width + source.x;
  distances.set(startIdx, 0);
  const queue: number[] = [startIdx];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const dist = distances.get(cur)!;
    const x = cur % maze.width;
    const y = Math.floor(cur / maze.width);
    const neighbors: ReadonlyArray<readonly [number, number]> = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (cellAt(maze, nx, ny) !== Cell.Floor) continue;
      const nIdx = ny * maze.width + nx;
      if (distances.has(nIdx)) continue;
      distances.set(nIdx, dist + 1);
      parents.set(nIdx, cur);
      queue.push(nIdx);
    }
  }

  return { distances, parents };
};

export const cellFillFraction = (
  distance: number,
  elapsedSec: number,
  cellsPerSec: number,
  cellFillSec: number,
): number => {
  const arrival = distance / cellsPerSec - cellFillSec;
  const localT = elapsedSec - arrival;
  if (localT <= 0) return 0;
  if (localT >= cellFillSec) return 1;
  return localT / cellFillSec;
};

export type ParentDirection = "up" | "down" | "left" | "right" | "self";

export const parentDirection = (
  width: number,
  ownIdx: number,
  parentIdx: number | undefined,
): ParentDirection => {
  if (parentIdx === undefined) return "self";
  const dx = (ownIdx % width) - (parentIdx % width);
  const dy = Math.floor(ownIdx / width) - Math.floor(parentIdx / width);
  if (dx === 1) return "left";
  if (dx === -1) return "right";
  if (dy === 1) return "up";
  if (dy === -1) return "down";
  return "self";
};
