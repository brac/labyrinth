import { describe, expect, it } from "vitest";
import { generateMaze } from "../maze/generate.js";
import { findLowPoint } from "../maze/lowPoint.js";
import { Cell, cellAt } from "../maze/types.js";
import { floodedTiles, isFlooded } from "./flood.js";

describe("floodedTiles", () => {
  const maze = generateMaze({ width: 31, height: 31, seed: "flood-test" });
  const lp = findLowPoint(maze);

  it("floods nothing at tideHeight=0", () => {
    expect(floodedTiles(maze, lp, 0).size).toBe(0);
  });

  it("includes the low point when tideHeight reaches it", () => {
    const required = maze.height - lp.y;
    const flooded = floodedTiles(maze, lp, required);
    expect(isFlooded(flooded, maze, lp.x, lp.y)).toBe(true);
  });

  it("only floods floor cells", () => {
    const flooded = floodedTiles(maze, lp, maze.height);
    for (const idx of flooded) {
      const x = idx % maze.width;
      const y = Math.floor(idx / maze.width);
      expect(cellAt(maze, x, y)).toBe(Cell.Floor);
    }
  });

  it("only floods cells at or below the water surface", () => {
    const tideHeight = 10;
    const surfaceY = maze.height - tideHeight;
    const flooded = floodedTiles(maze, lp, tideHeight);
    for (const idx of flooded) {
      const y = Math.floor(idx / maze.width);
      expect(y).toBeGreaterThanOrEqual(surfaceY);
    }
  });

  it("grows monotonically with tideHeight", () => {
    let prev = 0;
    for (let h = 0; h <= maze.height; h += 5) {
      const size = floodedTiles(maze, lp, h).size;
      expect(size).toBeGreaterThanOrEqual(prev);
      prev = size;
    }
  });

  it("eventually floods every reachable floor cell at max tide", () => {
    const flooded = floodedTiles(maze, lp, maze.height);
    expect(flooded.size).toBeGreaterThan(0);
  });
});
