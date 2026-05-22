import Phaser from "phaser";
import { COLOR, DEPTH, TILE_PX, TRAIL_ALPHA } from "../config.js";

export class TrailField {
  private visited = new Set<number>();
  private graphic: Phaser.GameObjects.Graphics;
  private mazeWidth: number;

  constructor(scene: Phaser.Scene, mazeWidth: number) {
    this.mazeWidth = mazeWidth;
    this.graphic = scene.add.graphics();
    this.graphic.setDepth(DEPTH.trailOverlay);
    this.graphic.setAlpha(TRAIL_ALPHA);
  }

  mark(tileX: number, tileY: number): void {
    const idx = tileY * this.mazeWidth + tileX;
    if (this.visited.has(idx)) return;
    this.visited.add(idx);
    this.graphic.fillStyle(COLOR.playerOutline, 1);
    const px = tileX * TILE_PX + 2;
    const py = tileY * TILE_PX + 2;
    this.graphic.fillRect(px, py, TILE_PX - 4, TILE_PX - 4);
  }
}
