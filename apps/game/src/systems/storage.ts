import {
  decodeRecording,
  encodeRecording,
  type Recording,
} from "@labyrinth/shared";

const MAX_RUNS = 8;
const INDEX_KEY = (seasonId: string): string => `labyrinth:runs:${seasonId}`;
const RUN_KEY = (seasonId: string, runId: string): string => `labyrinth:run:${seasonId}:${runId}`;
const LEGACY_KEY = (seasonId: string): string => `labyrinth:lastRun:${seasonId}`;

interface IndexEntry {
  readonly id: string;
  readonly savedAt: number;
}

const bytesToBase64 = (bytes: Uint8Array): string => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
};

const base64ToBytes = (s: string): Uint8Array => {
  const raw = atob(s);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
};

const readIndex = (seasonId: string): IndexEntry[] => {
  const raw = localStorage.getItem(INDEX_KEY(seasonId));
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is IndexEntry =>
        typeof e === "object" &&
        e !== null &&
        typeof (e as IndexEntry).id === "string" &&
        typeof (e as IndexEntry).savedAt === "number",
    );
  } catch {
    return [];
  }
};

const writeIndex = (seasonId: string, entries: IndexEntry[]): void => {
  localStorage.setItem(INDEX_KEY(seasonId), JSON.stringify(entries));
};

const migrateLegacy = (seasonId: string): void => {
  const legacy = localStorage.getItem(LEGACY_KEY(seasonId));
  if (!legacy) return;
  const id = `legacy-${Date.now().toString(36)}`;
  localStorage.setItem(RUN_KEY(seasonId, id), legacy);
  localStorage.removeItem(LEGACY_KEY(seasonId));
  const idx = readIndex(seasonId);
  idx.push({ id, savedAt: Date.now() });
  writeIndex(seasonId, idx);
};

const newRunId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const saveRecording = async (rec: Recording): Promise<number> => {
  const bytes = await encodeRecording(rec);
  const b64 = bytesToBase64(bytes);
  const id = newRunId();
  localStorage.setItem(RUN_KEY(rec.seasonId, id), b64);

  const idx = [...readIndex(rec.seasonId), { id, savedAt: Date.now() }].sort(
    (a, b) => b.savedAt - a.savedAt,
  );
  const keep = idx.slice(0, MAX_RUNS);
  const drop = idx.slice(MAX_RUNS);
  for (const entry of drop) {
    localStorage.removeItem(RUN_KEY(rec.seasonId, entry.id));
  }
  writeIndex(rec.seasonId, keep);

  return bytes.byteLength;
};

export const loadRecordings = async (seasonId: string): Promise<Recording[]> => {
  migrateLegacy(seasonId);
  const idx = readIndex(seasonId);
  const recs: Recording[] = [];
  for (const entry of idx) {
    const b64 = localStorage.getItem(RUN_KEY(seasonId, entry.id));
    if (!b64) continue;
    try {
      const bytes = base64ToBytes(b64);
      recs.push(await decodeRecording(bytes));
    } catch (err) {
      console.warn(`[labyrinth] failed to decode run ${entry.id}`, err);
    }
  }
  return recs;
};

export const clearRecordings = (seasonId: string): void => {
  const idx = readIndex(seasonId);
  for (const entry of idx) {
    localStorage.removeItem(RUN_KEY(seasonId, entry.id));
  }
  localStorage.removeItem(INDEX_KEY(seasonId));
  localStorage.removeItem(LEGACY_KEY(seasonId));
};
