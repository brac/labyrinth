import { Cell, type Maze, cellAt } from "../maze/types.js";

export const floodedTiles = (
  maze: Maze,
  lowPoint: { readonly x: number; readonly y: number },
  tideHeight: number,
): Set<number> => {
  const flooded = new Set<number>();
  if (tideHeight <= 0) return flooded;

  const surfaceY = maze.height - tideHeight;
  if (lowPoint.y < surfaceY) return flooded;
  if (cellAt(maze, lowPoint.x, lowPoint.y) !== Cell.Floor) return flooded;

  const startIdx = lowPoint.y * maze.width + lowPoint.x;
  flooded.add(startIdx);
  const queue: Array<[number, number]> = [[lowPoint.x, lowPoint.y]];

  while (queue.length > 0) {
    const [x, y] = queue.shift()!;
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ] as Array<[number, number]>) {
      if (cellAt(maze, nx, ny) !== Cell.Floor) continue;
      if (ny < surfaceY) continue;
      const nIdx = ny * maze.width + nx;
      if (flooded.has(nIdx)) continue;
      flooded.add(nIdx);
      queue.push([nx, ny]);
    }
  }
  return flooded;
};

export const isFlooded = (flooded: ReadonlySet<number>, maze: Maze, x: number, y: number): boolean =>
  flooded.has(y * maze.width + x);
