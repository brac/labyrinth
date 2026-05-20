import { describe, expect, it } from "vitest";
import { mulberry32 } from "./mulberry32.js";
import { fnv1aHash } from "./hash.js";

describe("mulberry32", () => {
  it("is deterministic for the same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i += 1) {
      expect(a()).toBe(b());
    }
  });

  it("produces different streams for different seeds", () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    expect(a()).not.toBe(b());
  });

  it("returns values in [0, 1)", () => {
    const rng = mulberry32(99);
    for (let i = 0; i < 1000; i += 1) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("fnv1aHash", () => {
  it("hashes the same string identically", () => {
    expect(fnv1aHash("2026-W21")).toBe(fnv1aHash("2026-W21"));
  });

  it("differs between distinct strings", () => {
    expect(fnv1aHash("a")).not.toBe(fnv1aHash("b"));
  });
});
