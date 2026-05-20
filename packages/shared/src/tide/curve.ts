import { fnv1aHash } from "../rng/hash.js";

export interface TideParams {
  readonly durationSec: number;
  readonly exponent: number;
}

export const DEFAULT_TIDE: TideParams = {
  durationSec: 180,
  exponent: 2.5,
};

export const tideHeightAt = (
  seasonId: string,
  elapsedSec: number,
  mazeHeight: number,
  params: TideParams = DEFAULT_TIDE,
): number => {
  void seasonId;
  if (elapsedSec <= 0) return 0;
  if (elapsedSec >= params.durationSec) return mazeHeight;
  const progress = elapsedSec / params.durationSec;
  return mazeHeight * Math.pow(progress, params.exponent);
};

export const seasonDriftSeed = (seasonId: string): number => fnv1aHash(`tide:${seasonId}`);
