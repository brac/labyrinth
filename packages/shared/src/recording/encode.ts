import type { Recording } from "./types.js";

interface SerializedRecording {
  v: 1;
  season: string;
  hz: number;
  t0: number;
  n: number;
  xs: number[];
  ys: number[];
  fs: number[];
  as: number[];
}

export const encodeRecording = async (rec: Recording): Promise<Uint8Array> => {
  const n = rec.ticks.length;
  const xs = new Array<number>(n);
  const ys = new Array<number>(n);
  const fs = new Array<number>(n);
  const as = new Array<number>(n);
  for (let i = 0; i < n; i += 1) {
    const t = rec.ticks[i]!;
    xs[i] = Math.round(t.x);
    ys[i] = Math.round(t.y);
    fs[i] = t.facing & 0x3;
    as[i] = t.action & 0xff;
  }
  const payload: SerializedRecording = {
    v: 1,
    season: rec.seasonId,
    hz: rec.hz,
    t0: rec.startTime,
    n,
    xs,
    ys,
    fs,
    as,
  };
  const json = JSON.stringify(payload);
  const utf8 = new TextEncoder().encode(json);
  return await gzip(utf8);
};

const gzip = async (input: Uint8Array): Promise<Uint8Array> => {
  const cs = new CompressionStream("gzip");
  const writer = cs.writable.getWriter();
  void writer.write(input);
  void writer.close();
  const reader = cs.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
};
