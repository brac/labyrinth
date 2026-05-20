import type { RawTick, Recording } from "./types.js";

export const interpolateAt = (rec: Recording, tickFloat: number): RawTick | null => {
  const n = rec.ticks.length;
  if (n === 0) return null;
  if (tickFloat <= 0) return rec.ticks[0]!;
  if (tickFloat >= n - 1) return rec.ticks[n - 1]!;

  const i0 = Math.floor(tickFloat);
  const i1 = i0 + 1;
  const a = rec.ticks[i0]!;
  const b = rec.ticks[i1]!;
  const t = tickFloat - i0;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    facing: t < 0.5 ? a.facing : b.facing,
    action: a.action,
  };
};

export const tickAtElapsed = (rec: Recording, elapsedSec: number): number =>
  elapsedSec * rec.hz;

export const recordingDurationSec = (rec: Recording): number =>
  rec.ticks.length > 0 ? (rec.ticks.length - 1) / rec.hz : 0;
