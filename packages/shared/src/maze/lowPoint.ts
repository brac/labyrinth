import { mulberry32 } from "../rng/mulberry32.js";
import { fnv1aHash } from "../rng/hash.js";
import { Cell, type Maze, cellAt } from "./types.js";

export const findLowPoint = (maze: Maze): { x: number; y: number } => {
  const rng = mulberry32(fnv1aHash(`lowpoint:${maze.width}x${maze.height}:${maze.entrance.x},${maze.entrance.y}`));

  const candidates: Array<{ x: number; y: number }> = [];
  for (let y = maze.height - 2; y >= Math.floor(maze.height / 2); y -= 1) {
    for (let x = 1; x < maze.width - 1; x += 1) {
      if (cellAt(maze, x, y) === Cell.Floor) candidates.push({ x, y });
    }
    if (candidates.length > 0) break;
  }

  if (candidates.length === 0) {
    return { x: 1, y: maze.height - 2 };
  }
  return candidates[Math.floor(rng() * candidates.length)]!;
};
