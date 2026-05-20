import Phaser from "phaser";
import { floodedTiles, type Maze, tideHeightAt } from "@labyrinth/shared";
import { COLOR, SEASON_ID, TIDE_DURATION_SEC, TILE_PX } from "../config.js";

export class TideSystem {
  private graphic: Phaser.GameObjects.Graphics;
  private flooded: ReadonlySet<number> = new Set();
  private startedAt = 0;

  constructor(
    private scene: Phaser.Scene,
    private maze: Maze,
    private lowPoint: { x: number; y: number },
  ) {
    this.graphic = scene.add.graphics();
    this.graphic.setDepth(50);
  }

  start(now: number): void {
    this.startedAt = now;
  }

  elapsedSec(now: number): number {
    return Math.max(0, (now - this.startedAt) / 1000);
  }

  update(now: number): void {
    const elapsed = this.elapsedSec(now);
    const height = tideHeightAt(SEASON_ID, elapsed, this.maze.height, {
      durationSec: TIDE_DURATION_SEC,
      exponent: 2.5,
    });
    this.flooded = floodedTiles(this.maze, this.lowPoint, height);
    this.redraw(height);
  }

  isPlayerDrowning(tileX: number, tileY: number): boolean {
    return this.flooded.has(tileY * this.maze.width + tileX);
  }

  private redraw(tideHeight: number): void {
    const g = this.graphic;
    g.clear();
    g.fillStyle(COLOR.tide, 0.55);
    for (const idx of this.flooded) {
      const x = idx % this.maze.width;
      const y = Math.floor(idx / this.maze.width);
      g.fillRect(x * TILE_PX, y * TILE_PX, TILE_PX, TILE_PX);
    }

    const surfaceY = Math.floor(this.maze.height - tideHeight);
    if (surfaceY >= 0 && surfaceY < this.maze.height) {
      g.fillStyle(COLOR.tideEdge, 0.4);
      for (let x = 0; x < this.maze.width; x += 1) {
        const idx = surfaceY * this.maze.width + x;
        if (this.flooded.has(idx)) {
          g.fillRect(x * TILE_PX, surfaceY * TILE_PX, TILE_PX, 2);
        }
      }
    }
  }
}
