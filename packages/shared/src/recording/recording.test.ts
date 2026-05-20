import { describe, expect, it } from "vitest";
import { encodeRecording } from "./encode.js";
import { decodeRecording } from "./decode.js";
import { interpolateAt, recordingDurationSec, tickAtElapsed } from "./playback.js";
import type { RawTick, Recording } from "./types.js";

const sampleRun = (n: number): Recording => {
  const ticks: RawTick[] = new Array(n);
  for (let i = 0; i < n; i += 1) {
    ticks[i] = {
      x: 100 + Math.round(Math.sin(i / 7) * 50),
      y: 100 + Math.round(i * 1.3),
      facing: (i % 4) & 0x3,
      action: i % 50 === 0 ? 1 : 0,
    };
  }
  return { seasonId: "2026-W21", hz: 10, startTime: 1716_000_000_000, ticks };
};

describe("recording encode/decode", () => {
  it("round-trips an empty recording", async () => {
    const rec: Recording = { seasonId: "x", hz: 10, startTime: 0, ticks: [] };
    const bytes = await encodeRecording(rec);
    const back = await decodeRecording(bytes);
    expect(back.seasonId).toBe("x");
    expect(back.hz).toBe(10);
    expect(back.ticks).toHaveLength(0);
  });

  it("round-trips a 3-minute run preserving every tick", async () => {
    const rec = sampleRun(1800);
    const bytes = await encodeRecording(rec);
    const back = await decodeRecording(bytes);
    expect(back.ticks).toHaveLength(rec.ticks.length);
    for (let i = 0; i < rec.ticks.length; i += 1) {
      expect(back.ticks[i]).toEqual(rec.ticks[i]);
    }
  });

  it("keeps a 3-minute run under 50KB compressed", async () => {
    const rec = sampleRun(1800);
    const bytes = await encodeRecording(rec);
    expect(bytes.byteLength).toBeLessThan(50 * 1024);
  });

  it("rejects an unknown version on decode", async () => {
    const json = JSON.stringify({ v: 99, season: "x", hz: 10, t0: 0, n: 0, xs: [], ys: [], fs: [], as: [] });
    const utf8 = new TextEncoder().encode(json);
    const cs = new CompressionStream("gzip");
    const w = cs.writable.getWriter();
    void w.write(utf8);
    void w.close();
    const reader = cs.readable.getReader();
    const parts: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
    }
    let total = 0;
    for (const p of parts) total += p.length;
    const merged = new Uint8Array(total);
    let off = 0;
    for (const p of parts) {
      merged.set(p, off);
      off += p.length;
    }
    await expect(decodeRecording(merged)).rejects.toThrow(/version/);
  });
});

describe("playback", () => {
  const rec = sampleRun(100);

  it("returns first tick at or before t=0", () => {
    expect(interpolateAt(rec, 0)).toEqual(rec.ticks[0]);
    expect(interpolateAt(rec, -5)).toEqual(rec.ticks[0]);
  });

  it("returns last tick at or after the end", () => {
    expect(interpolateAt(rec, rec.ticks.length - 1)).toEqual(rec.ticks[rec.ticks.length - 1]);
    expect(interpolateAt(rec, rec.ticks.length + 100)).toEqual(rec.ticks[rec.ticks.length - 1]);
  });

  it("linearly interpolates positions between ticks", () => {
    const a = rec.ticks[10]!;
    const b = rec.ticks[11]!;
    const mid = interpolateAt(rec, 10.5)!;
    expect(mid.x).toBeCloseTo((a.x + b.x) / 2);
    expect(mid.y).toBeCloseTo((a.y + b.y) / 2);
  });

  it("returns null for an empty recording", () => {
    const empty: Recording = { seasonId: "x", hz: 10, startTime: 0, ticks: [] };
    expect(interpolateAt(empty, 0)).toBeNull();
  });

  it("converts elapsed time to fractional tick index", () => {
    expect(tickAtElapsed(rec, 0)).toBe(0);
    expect(tickAtElapsed(rec, 1)).toBe(10);
    expect(tickAtElapsed(rec, 5.5)).toBe(55);
  });

  it("computes duration from tick count", () => {
    expect(recordingDurationSec(rec)).toBeCloseTo(9.9);
  });
});
