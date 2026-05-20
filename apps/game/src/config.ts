export const SEASON_ID = "2026-W21";

export const MAZE_WIDTH = 51;
export const MAZE_HEIGHT = 51;

export const TILE_PX = 20;
export const PLAYER_SIZE = 14;
export const PLAYER_SPEED = 110;

export const VIEWPORT_W = 960;
export const VIEWPORT_H = 720;

export const COLOR = {
  bg: 0x08080b,
  floor: 0x1a1a22,
  floorAlt: 0x202028,
  wall: 0x303038,
  wallShadow: 0x0a0a0e,
  player: 0xe8b96a,
  playerOutline: 0xfff1c4,
  ghost: 0x7fb5ff,
  tide: 0x2a5570,
  tideEdge: 0x4d92b8,
  entrance: 0x6a8aa0,
  lowPoint: 0x7e5a3c,
} as const;

export const TIDE_DURATION_SEC = 180;
export const RECORDING_HZ = 10;
export const MAX_RECORDING_SEC = 300;
