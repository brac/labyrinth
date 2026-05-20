export type SeasonId = string;

export interface Coord {
  readonly x: number;
  readonly y: number;
}

export const SEASON_TIDE_MAX_SECONDS = 60 * 60 * 24 * 7;
