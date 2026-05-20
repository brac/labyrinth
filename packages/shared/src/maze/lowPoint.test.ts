import { describe, expect, it } from "vitest";
import { generateMaze } from "./generate.js";
import { findLowPoint } from "./lowPoint.js";
import { Cell, cellAt } from "./types.js";

describe("findLowPoint", () => {
  it("returns a floor cell", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "low-1" });
    const lp = findLowPoint(m);
    expect(cellAt(m, lp.x, lp.y)).toBe(Cell.Floor);
  });

  it("is in the bottom half of the maze", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "low-2" });
    const lp = findLowPoint(m);
    expect(lp.y).toBeGreaterThanOrEqual(Math.floor(m.height / 2));
  });

  it("is deterministic", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "low-3" });
    const a = findLowPoint(m);
    const b = findLowPoint(m);
    expect(a).toEqual(b);
  });
});
