import { describe, expect, it } from "vitest";
import { Cell, cellAt } from "./types.js";
import { generateMaze, reachableFloorCells } from "./generate.js";

describe("generateMaze", () => {
  it("produces identical mazes for the same seed", () => {
    const a = generateMaze({ width: 51, height: 51, seed: "2026-W21" });
    const b = generateMaze({ width: 51, height: 51, seed: "2026-W21" });
    expect(a.cells).toEqual(b.cells);
    expect(a.entrance).toEqual(b.entrance);
    expect(a.chest).toEqual(b.chest);
    expect(a.origin).toEqual(b.origin);
  });

  it("produces different mazes for different seeds", () => {
    const a = generateMaze({ width: 51, height: 51, seed: "2026-W21" });
    const b = generateMaze({ width: 51, height: 51, seed: "2026-W22" });
    expect(a.cells).not.toEqual(b.cells);
  });

  it("respects requested dimensions", () => {
    const m = generateMaze({ width: 31, height: 21, seed: "x" });
    expect(m.width).toBe(31);
    expect(m.height).toBe(21);
    expect(m.cells).toHaveLength(31 * 21);
  });

  it("rejects even dimensions", () => {
    expect(() => generateMaze({ width: 50, height: 51, seed: "x" })).toThrow();
    expect(() => generateMaze({ width: 51, height: 50, seed: "x" })).toThrow();
  });

  it("rejects tiny mazes", () => {
    expect(() => generateMaze({ width: 3, height: 3, seed: "x" })).toThrow();
  });

  it("has all floor cells reachable from entrance", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "reach-test" });
    const reached = reachableFloorCells(m);
    const floorCount = m.cells.filter((c) => c === Cell.Floor).length;
    expect(reached.size).toBe(floorCount);
  });

  it("creates loops via loop carving", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "loops", loopFraction: 0.2 });
    let loopWalls = 0;
    for (let y = 2; y < m.height - 2; y += 1) {
      for (let x = 2; x < m.width - 2; x += 1) {
        if (cellAt(m, x, y) !== Cell.Floor) continue;
        let floorNeighbors = 0;
        if (cellAt(m, x + 1, y) === Cell.Floor) floorNeighbors += 1;
        if (cellAt(m, x - 1, y) === Cell.Floor) floorNeighbors += 1;
        if (cellAt(m, x, y + 1) === Cell.Floor) floorNeighbors += 1;
        if (cellAt(m, x, y - 1) === Cell.Floor) floorNeighbors += 1;
        if (floorNeighbors >= 3) loopWalls += 1;
      }
    }
    expect(loopWalls).toBeGreaterThan(0);
  });

  it("creates dead ends", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "dead-ends" });
    let deadEnds = 0;
    for (let y = 1; y < m.height - 1; y += 1) {
      for (let x = 1; x < m.width - 1; x += 1) {
        if (cellAt(m, x, y) !== Cell.Floor) continue;
        let floorNeighbors = 0;
        if (cellAt(m, x + 1, y) === Cell.Floor) floorNeighbors += 1;
        if (cellAt(m, x - 1, y) === Cell.Floor) floorNeighbors += 1;
        if (cellAt(m, x, y + 1) === Cell.Floor) floorNeighbors += 1;
        if (cellAt(m, x, y - 1) === Cell.Floor) floorNeighbors += 1;
        if (floorNeighbors === 1) deadEnds += 1;
      }
    }
    expect(deadEnds).toBeGreaterThan(0);
  });

  it("places entrance on top edge", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "entrance" });
    expect(m.entrance.y).toBe(0);
    expect(cellAt(m, m.entrance.x, m.entrance.y)).toBe(Cell.Floor);
  });

  it("places chest on a floor cell reachable from the entrance", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "chest" });
    expect(cellAt(m, m.chest.x, m.chest.y)).toBe(Cell.Floor);
    const reached = reachableFloorCells(m);
    expect(reached.has(m.chest.y * m.width + m.chest.x)).toBe(true);
  });

  it("places origin on a floor cell distinct from the chest", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "origin" });
    expect(cellAt(m, m.origin.x, m.origin.y)).toBe(Cell.Floor);
    expect(m.origin).not.toEqual(m.chest);
  });

  it("origin sits sufficiently far from the chest", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "separation", originMinSeparation: 15 });
    const dx = m.origin.x - m.chest.x;
    const dy = m.origin.y - m.chest.y;
    expect(Math.abs(dx) + Math.abs(dy)).toBeGreaterThanOrEqual(8);
  });

  it("chest and origin positions vary by seed", () => {
    const a = generateMaze({ width: 51, height: 51, seed: "season-a" });
    const b = generateMaze({ width: 51, height: 51, seed: "season-b" });
    expect(a.chest).not.toEqual(b.chest);
    expect(a.origin).not.toEqual(b.origin);
  });

  it("scatters morsels deterministically across floor cells", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "morsel-test", morselCount: 10 });
    expect(m.morsels).toHaveLength(10);
    for (const morsel of m.morsels) {
      expect(cellAt(m, morsel.coord.x, morsel.coord.y)).toBe(Cell.Floor);
    }
  });

  it("placing morsels never collides with chest, origin, or entrance", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "no-collide" });
    const reserved = new Set([
      `${m.chest.x},${m.chest.y}`,
      `${m.origin.x},${m.origin.y}`,
      `${m.entrance.x},${m.entrance.y}`,
    ]);
    for (const morsel of m.morsels) {
      expect(reserved.has(`${morsel.coord.x},${morsel.coord.y}`)).toBe(false);
    }
  });

  it("morsel positions vary by seed", () => {
    const a = generateMaze({ width: 51, height: 51, seed: "a" });
    const b = generateMaze({ width: 51, height: 51, seed: "b" });
    const sigA = a.morsels.map((m) => `${m.coord.x},${m.coord.y}`).sort().join("|");
    const sigB = b.morsels.map((m) => `${m.coord.x},${m.coord.y}`).sort().join("|");
    expect(sigA).not.toBe(sigB);
  });

  it("assigns morsel values in 1-5 range", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "values" });
    for (const morsel of m.morsels) {
      expect(morsel.value).toBeGreaterThanOrEqual(1);
      expect(morsel.value).toBeLessThanOrEqual(5);
    }
  });

  it("scatters torches across floor cells", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "torch-test", torchCount: 18 });
    expect(m.torches).toHaveLength(18);
    for (const torch of m.torches) {
      expect(cellAt(m, torch.x, torch.y)).toBe(Cell.Floor);
    }
  });

  it("torch positions vary by seed", () => {
    const a = generateMaze({ width: 51, height: 51, seed: "torch-a" });
    const b = generateMaze({ width: 51, height: 51, seed: "torch-b" });
    const sigA = a.torches.map((c) => `${c.x},${c.y}`).sort().join("|");
    const sigB = b.torches.map((c) => `${c.x},${c.y}`).sort().join("|");
    expect(sigA).not.toBe(sigB);
  });

  it("torches do not collide with chest, origin, entrance, or morsels", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "torch-collide" });
    const reserved = new Set<string>([
      `${m.chest.x},${m.chest.y}`,
      `${m.origin.x},${m.origin.y}`,
      `${m.entrance.x},${m.entrance.y}`,
      ...m.morsels.map((mo) => `${mo.coord.x},${mo.coord.y}`),
    ]);
    for (const torch of m.torches) {
      expect(reserved.has(`${torch.x},${torch.y}`)).toBe(false);
    }
  });

  it("places torches along a connected trail from entrance to chest", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "torch-trail" });
    expect(m.torches.length).toBeGreaterThan(5);
    const reached = reachableFloorCells(m);
    for (const t of m.torches) {
      expect(reached.has(t.y * m.width + t.x)).toBe(true);
    }
  });

  it("trail torches are not crowded right next to each other on average", () => {
    const m = generateMaze({ width: 51, height: 51, seed: "torch-spacing", torchCount: 12 });
    let adjacent = 0;
    for (let i = 0; i < m.torches.length; i += 1) {
      for (let j = i + 1; j < m.torches.length; j += 1) {
        const a = m.torches[i]!;
        const b = m.torches[j]!;
        if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1) adjacent += 1;
      }
    }
    expect(adjacent).toBeLessThan(3);
  });
});
