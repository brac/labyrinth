import { describe, expect, it } from "vitest";
import { tideHeightAt, DEFAULT_TIDE } from "./curve.js";

describe("tideHeightAt", () => {
  const H = 51;

  it("returns 0 at t=0", () => {
    expect(tideHeightAt("s", 0, H)).toBe(0);
  });

  it("returns full height at or after duration", () => {
    expect(tideHeightAt("s", DEFAULT_TIDE.durationSec, H)).toBe(H);
    expect(tideHeightAt("s", DEFAULT_TIDE.durationSec * 2, H)).toBe(H);
  });

  it("is monotonically non-decreasing", () => {
    let last = -1;
    for (let t = 0; t <= DEFAULT_TIDE.durationSec; t += 1) {
      const h = tideHeightAt("s", t, H);
      expect(h).toBeGreaterThanOrEqual(last);
      last = h;
    }
  });

  it("is deterministic for the same inputs", () => {
    expect(tideHeightAt("s", 60, H)).toBe(tideHeightAt("s", 60, H));
  });

  it("accelerates (mid progress < proportional)", () => {
    const half = tideHeightAt("s", DEFAULT_TIDE.durationSec / 2, H);
    expect(half).toBeLessThan(H / 2);
  });
});
