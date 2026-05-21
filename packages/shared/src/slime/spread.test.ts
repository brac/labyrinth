import { describe, expect, it } from "vitest";
import { generateMaze } from "../maze/generate.js";
import {
  cellFillFraction,
  computeSpread,
  parentDirection,
} from "./spread.js";

describe("computeSpread", () => {
  const maze = generateMaze({ width: 31, height: 31, seed: "spread" });
  const { distances, parents } = computeSpread(maze, maze.origin);

  it("places origin at distance 0 with no parent", () => {
    const startIdx = maze.origin.y * maze.width + maze.origin.x;
    expect(distances.get(startIdx)).toBe(0);
    expect(parents.has(startIdx)).toBe(false);
  });

  it("visits every reachable floor cell", () => {
    expect(distances.size).toBeGreaterThan(maze.width);
  });

  it("each non-origin cell has a parent neighbor at distance d-1", () => {
    for (const [idx, dist] of distances) {
      if (dist === 0) continue;
      const parent = parents.get(idx);
      expect(parent).toBeDefined();
      expect(distances.get(parent!)).toBe(dist - 1);
    }
  });

  it("is deterministic", () => {
    const second = computeSpread(maze, maze.origin);
    expect(Array.from(second.distances.entries())).toEqual(Array.from(distances.entries()));
  });
});

describe("cellFillFraction", () => {
  it("makes the origin visible at t=0", () => {
    expect(cellFillFraction(0, 0, 1, 1)).toBe(1);
  });

  it("returns 0 before the slime arrives", () => {
    expect(cellFillFraction(5, 0, 1, 1)).toBe(0);
  });

  it("interpolates linearly during the fill window", () => {
    expect(cellFillFraction(1, 0.5, 1, 1)).toBeCloseTo(0.5);
  });

  it("clamps to 1 after fill completes", () => {
    expect(cellFillFraction(1, 100, 1, 1)).toBe(1);
  });

  it("delays arrival when slime is slower", () => {
    expect(cellFillFraction(2, 1, 0.5, 1)).toBe(0);
    expect(cellFillFraction(2, 3, 0.5, 1)).toBe(0);
    expect(cellFillFraction(2, 3.5, 0.5, 1)).toBeCloseTo(0.5);
    expect(cellFillFraction(2, 4, 0.5, 1)).toBe(1);
  });
});

describe("parentDirection", () => {
  const w = 10;
  it("reports self for a cell with no parent", () => {
    expect(parentDirection(w, 25, undefined)).toBe("self");
  });

  it("identifies the four cardinal directions", () => {
    expect(parentDirection(w, 25, 24)).toBe("left");
    expect(parentDirection(w, 25, 26)).toBe("right");
    expect(parentDirection(w, 25, 15)).toBe("up");
    expect(parentDirection(w, 25, 35)).toBe("down");
  });
});
