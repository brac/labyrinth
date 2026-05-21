import { Cell, cellAt } from "../src/maze/types.js";
import { generateMaze } from "../src/maze/generate.js";

const seed = process.argv[2] ?? "2026-W21";
const size = Number.parseInt(process.argv[3] ?? "51", 10);

const maze = generateMaze({ width: size, height: size, seed });

const morselAt = new Map<number, number>();
for (const m of maze.morsels) morselAt.set(m.coord.y * maze.width + m.coord.x, m.value);
const torchAt = new Set<number>();
for (const t of maze.torches) torchAt.add(t.y * maze.width + t.x);

const lines: string[] = [];
for (let y = 0; y < maze.height; y += 1) {
  let row = "";
  for (let x = 0; x < maze.width; x += 1) {
    if (x === maze.entrance.x && y === maze.entrance.y) row += "▼";
    else if (x === maze.chest.x && y === maze.chest.y) row += "✦";
    else if (x === maze.origin.x && y === maze.origin.y) row += "◉";
    else if (torchAt.has(y * maze.width + x)) row += "†";
    else if (morselAt.has(y * maze.width + x)) row += "·";
    else row += cellAt(maze, x, y) === Cell.Wall ? "█" : " ";
  }
  lines.push(row);
}

console.log(lines.join("\n"));
const totalLoot = [...maze.morsels].reduce((s, m) => s + m.value, 0) + maze.chestValue;
console.log(
  `\nseed=${seed} size=${size}x${size} morsels=${maze.morsels.length} torches=${maze.torches.length} totalLoot=${totalLoot}`,
);
console.log(
  `entrance=(${maze.entrance.x},${maze.entrance.y}) chest=(${maze.chest.x},${maze.chest.y}) origin=(${maze.origin.x},${maze.origin.y})`,
);
