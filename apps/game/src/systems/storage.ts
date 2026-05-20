import {
  decodeRecording,
  encodeRecording,
  type Recording,
} from "@labyrinth/shared";

const KEY = (seasonId: string): string => `labyrinth:lastRun:${seasonId}`;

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

export const saveRecording = async (rec: Recording): Promise<number> => {
  const bytes = await encodeRecording(rec);
  const b64 = bytesToBase64(bytes);
  localStorage.setItem(KEY(rec.seasonId), b64);
  return bytes.byteLength;
};

export const loadRecording = async (seasonId: string): Promise<Recording | null> => {
  const b64 = localStorage.getItem(KEY(seasonId));
  if (!b64) return null;
  try {
    const bytes = base64ToBytes(b64);
    return await decodeRecording(bytes);
  } catch (err) {
    console.warn("[labyrinth] failed to decode stored recording", err);
    return null;
  }
};

export const clearRecording = (seasonId: string): void => {
  localStorage.removeItem(KEY(seasonId));
};
