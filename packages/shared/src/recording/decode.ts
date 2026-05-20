import type { RawTick, Recording } from "./types.js";

export const decodeRecording = async (bytes: Uint8Array): Promise<Recording> => {
  const json = await gunzipToString(bytes);
  const parsed = JSON.parse(json) as {
    v: number;
    season: string;
    hz: number;
    t0: number;
    n: number;
    xs: number[];
    ys: number[];
    fs: number[];
    as: number[];
  };
  if (parsed.v !== 1) throw new Error(`Unsupported recording version: ${parsed.v}`);
  const ticks: RawTick[] = new Array(parsed.n);
  for (let i = 0; i < parsed.n; i += 1) {
    ticks[i] = {
      x: parsed.xs[i] ?? 0,
      y: parsed.ys[i] ?? 0,
      facing: parsed.fs[i] ?? 0,
      action: parsed.as[i] ?? 0,
    };
  }
  return {
    seasonId: parsed.season,
    hz: parsed.hz,
    startTime: parsed.t0,
    ticks,
  };
};

const gunzipToString = async (bytes: Uint8Array): Promise<string> => {
  const ds = new DecompressionStream("gzip");
  const writer = ds.writable.getWriter();
  void writer.write(bytes);
  void writer.close();
  const reader = ds.readable.getReader();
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
  return new TextDecoder().decode(out);
};
