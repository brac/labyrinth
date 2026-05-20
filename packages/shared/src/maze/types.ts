export const Cell = {
  Wall: 0,
  Floor: 1,
} as const;

export type Cell = (typeof Cell)[keyof typeof Cell];

export interface Maze {
  readonly width: number;
  readonly height: number;
  readonly cells: ReadonlyArray<Cell>;
  readonly entrance: { readonly x: number; readonly y: number };
}

export const cellAt = (maze: Maze, x: number, y: number): Cell => {
  if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) return Cell.Wall;
  return maze.cells[y * maze.width + x] ?? Cell.Wall;
};
