import { Cell, cellAt } from "../src/maze/types.js";
import { generateMaze } from "../src/maze/generate.js";
import { findLowPoint } from "../src/maze/lowPoint.js";

const seed = process.argv[2] ?? "2026-W21";
const size = Number.parseInt(process.argv[3] ?? "51", 10);

const maze = generateMaze({ width: size, height: size, seed });
const lp = findLowPoint(maze);

const lines: string[] = [];
for (let y = 0; y < maze.height; y += 1) {
  let row = "";
  for (let x = 0; x < maze.width; x += 1) {
    if (x === maze.entrance.x && y === maze.entrance.y) {
      row += "▼";
    } else if (x === lp.x && y === lp.y) {
      row += "○";
    } else {
      row += cellAt(maze, x, y) === Cell.Wall ? "█" : " ";
    }
  }
  lines.push(row);
}

console.log(lines.join("\n"));
console.log(`\nseed=${seed} size=${size}x${size} entrance=(${maze.entrance.x},${maze.entrance.y}) low=(${lp.x},${lp.y})`);
