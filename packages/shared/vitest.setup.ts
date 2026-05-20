import { CompressionStream, DecompressionStream } from "node:stream/web";

const g = globalThis as unknown as {
  CompressionStream?: unknown;
  DecompressionStream?: unknown;
};

if (typeof g.CompressionStream === "undefined") {
  g.CompressionStream = CompressionStream;
}
if (typeof g.DecompressionStream === "undefined") {
  g.DecompressionStream = DecompressionStream;
}
