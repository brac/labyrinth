export const SEASON_ID = "2026-W21";

export const MAZE_WIDTH = 51;
export const MAZE_HEIGHT = 51;

export const TILE_PX = 20;
export const PLAYER_SIZE = 14;
export const PLAYER_SPEED = 110;
export const CORNER_CUT_PX = 6;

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
  slime: 0x4a7a3c,
  slimeEdge: 0xa6e068,
  entrance: 0x6a8aa0,
  chest: 0xffd166,
  chestEdge: 0xc28a2b,
  chestGlow: 0xfff1c4,
  morsel: 0xfde68a,
  morselEdge: 0xc28a2b,
  morselGlow: 0xfff1c4,
  scoreText: 0xfde68a,
  torchFlame: 0xffb347,
  torchCore: 0xfff1c4,
  torchEmber: 0xc26a1e,
  darkness: 0x000000,
} as const;

export const PLAYER_LIGHT_RADIUS = 55;
export const TORCH_LIGHT_RADIUS = 75;
export const TORCH_ACTIVATION_RADIUS = 30;
export const TORCH_COUNT = 20;
export const TORCH_MIN_SEPARATION = 6;
export const GHOST_DARK_ALPHA = 0.25;
export const DARKNESS_ALPHA = 0.95;

export const DEPTH = {
  maze: 1,
  morsels: 14,
  chest: 15,
  ghosts: 20,
  player: 25,
  slimeBody: 30,
  torches: 40,
  slimeEdge: 50,
  darkness: 80,
  hud: 100,
} as const;

export const SLIME_CELLS_PER_SEC = 1.0;
export const SLIME_CELL_FILL_SEC = 1.0;
export const SLIME_LETHAL_THRESHOLD = 0.6;
export const RECORDING_HZ = 10;
export const MAX_RECORDING_SEC = 300;
