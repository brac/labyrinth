import Phaser from "phaser";
import {
  computeSpread,
  type Maze,
  parentDirection,
  spreadFillFraction,
  type SpreadData,
} from "@labyrinth/shared";
import {
  COLOR,
  DEPTH,
  SLIME_ACCEL_WINDOW_SEC,
  SLIME_CELL_FILL_SEC,
  SLIME_CELLS_PER_SEC,
  SLIME_LATE_ACCEL,
  SLIME_LETHAL_THRESHOLD,
  SLIME_REDRAW_MS,
  TILE_PX,
} from "../config.js";

export class SlimeSystem {
  readonly bodyGraphic: Phaser.GameObjects.Graphics;
  readonly edgeGraphic: Phaser.GameObjects.Graphics;
  private spread: SpreadData;
  private startedAt = 0;
  private elapsed = 0;
  private maxDistance = 0;
  private lastRedraw = 0;

  constructor(scene: Phaser.Scene, private maze: Maze, origin: { x: number; y: number }) {
    this.bodyGraphic = scene.add.graphics();
    this.bodyGraphic.setDepth(DEPTH.slimeBody);
    this.edgeGraphic = scene.add.graphics();
    this.edgeGraphic.setDepth(DEPTH.slimeEdge);

    this.spread = computeSpread(maze, origin);
    for (const d of this.spread.distances.values()) {
      if (d > this.maxDistance) this.maxDistance = d;
    }
  }

  start(now: number): void {
    this.startedAt = now;
    this.elapsed = 0;
    this.lastRedraw = 0;
  }

  elapsedSec(now: number): number {
    return Math.max(0, (now - this.startedAt) / 1000);
  }

  update(now: number): void {
    this.elapsed = virtualElapsed(this.elapsedSec(now));
    if (now - this.lastRedraw >= SLIME_REDRAW_MS) {
      this.redraw(now);
      this.lastRedraw = now;
    }
  }

  fullDurationSec(): number {
    return this.maxDistance / SLIME_CELLS_PER_SEC + SLIME_CELL_FILL_SEC;
  }

  spreadProgress(): number {
    const total = this.fullDurationSec();
    if (total <= 0) return 0;
    return Math.min(1, this.elapsed / total);
  }

  tileFill(tileX: number, tileY: number): number {
    const dist = this.spread.distances.get(tileY * this.maze.width + tileX);
    if (dist === undefined) return 0;
    return spreadFillFraction(dist, this.elapsed, SLIME_CELLS_PER_SEC, SLIME_CELL_FILL_SEC);
  }

  isPlayerConsumed(tileX: number, tileY: number): boolean {
    return this.tileFill(tileX, tileY) >= SLIME_LETHAL_THRESHOLD;
  }

  private redraw(now: number): void {
    const body = this.bodyGraphic;
    const edge = this.edgeGraphic;
    body.clear();
    edge.clear();

    const shimmer = (Math.sin(now * 0.0035) + 1) * 0.5;
    const edgeAlpha = 0.5 + shimmer * 0.4;

    for (const [idx, dist] of this.spread.distances) {
      const fill = spreadFillFraction(dist, this.elapsed, SLIME_CELLS_PER_SEC, SLIME_CELL_FILL_SEC);
      if (fill <= 0) continue;

      const x = idx % this.maze.width;
      const y = Math.floor(idx / this.maze.width);
      const tileX = x * TILE_PX;
      const tileY = y * TILE_PX;

      const dir = parentDirection(this.maze.width, idx, this.spread.parents.get(idx));

      body.fillStyle(COLOR.slime, 0.7);
      drawDirectionalFill(body, tileX, tileY, fill, dir);

      if (fill > 0.04 && fill < 0.96) {
        edge.fillStyle(COLOR.slimeEdge, edgeAlpha);
        drawLeadingEdge(edge, tileX, tileY, fill, dir);
      }
    }
  }
}

const virtualElapsed = (wall: number): number => {
  if (wall <= 0) return 0;
  const w = SLIME_ACCEL_WINDOW_SEC;
  const a = SLIME_LATE_ACCEL;
  if (wall < w) return wall + (a * wall * wall) / (2 * w);
  const atWindow = w + (a * w) / 2;
  return atWindow + (1 + a) * (wall - w);
};

const drawDirectionalFill = (
  g: Phaser.GameObjects.Graphics,
  tileX: number,
  tileY: number,
  fill: number,
  dir: "up" | "down" | "left" | "right" | "self",
): void => {
  const span = TILE_PX * fill;
  switch (dir) {
    case "left":
      g.fillRect(tileX, tileY, span, TILE_PX);
      return;
    case "right":
      g.fillRect(tileX + TILE_PX - span, tileY, span, TILE_PX);
      return;
    case "up":
      g.fillRect(tileX, tileY, TILE_PX, span);
      return;
    case "down":
      g.fillRect(tileX, tileY + TILE_PX - span, TILE_PX, span);
      return;
    case "self": {
      const inset = (TILE_PX - span) * 0.5;
      g.fillRect(tileX + inset, tileY + inset, span, span);
      return;
    }
  }
};

const drawLeadingEdge = (
  g: Phaser.GameObjects.Graphics,
  tileX: number,
  tileY: number,
  fill: number,
  dir: "up" | "down" | "left" | "right" | "self",
): void => {
  const span = TILE_PX * fill;
  const w = 1.5;
  switch (dir) {
    case "left":
      g.fillRect(tileX + span - w, tileY, w, TILE_PX);
      return;
    case "right":
      g.fillRect(tileX + TILE_PX - span, tileY, w, TILE_PX);
      return;
    case "up":
      g.fillRect(tileX, tileY + span - w, TILE_PX, w);
      return;
    case "down":
      g.fillRect(tileX, tileY + TILE_PX - span, TILE_PX, w);
      return;
    case "self": {
      const inset = (TILE_PX - span) * 0.5;
      g.strokeRect(tileX + inset, tileY + inset, span, span);
      return;
    }
  }
};
