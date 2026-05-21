export const Cell = {
  Wall: 0,
  Floor: 1,
} as const;

export type Cell = (typeof Cell)[keyof typeof Cell];

export interface Coord {
  readonly x: number;
  readonly y: number;
}

export interface Morsel {
  readonly coord: Coord;
  readonly value: number;
}

export interface Maze {
  readonly width: number;
  readonly height: number;
  readonly cells: ReadonlyArray<Cell>;
  readonly entrance: Coord;
  readonly chest: Coord;
  readonly chestValue: number;
  readonly origin: Coord;
  readonly morsels: ReadonlyArray<Morsel>;
  readonly torches: ReadonlyArray<Coord>;
}

export const cellAt = (maze: Maze, x: number, y: number): Cell => {
  if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) return Cell.Wall;
  return maze.cells[y * maze.width + x] ?? Cell.Wall;
};
