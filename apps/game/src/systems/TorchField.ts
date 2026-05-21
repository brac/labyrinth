import Phaser from "phaser";
import type { Coord } from "@labyrinth/shared";
import { COLOR, DEPTH, TILE_PX } from "../config.js";

interface LiveTorch {
  readonly coord: Coord;
  readonly graphic: Phaser.GameObjects.Graphics;
}

export class TorchField {
  private torches: LiveTorch[] = [];
  private coords: Coord[] = [];

  constructor(private scene: Phaser.Scene) {}

  drop(tileX: number, tileY: number): Coord {
    const coord = { x: tileX, y: tileY };
    const g = this.scene.add.graphics();
    g.setDepth(DEPTH.torches);
    g.setAlpha(0);
    this.torches.push({ coord, graphic: g });
    this.coords.push(coord);
    this.scene.tweens.add({
      targets: g,
      alpha: 1,
      duration: 300,
    });
    return coord;
  }

  nearestSquared(worldX: number, worldY: number): number {
    let min = Infinity;
    for (const torch of this.torches) {
      const cx = (torch.coord.x + 0.5) * TILE_PX;
      const cy = (torch.coord.y + 0.5) * TILE_PX;
      const dx = worldX - cx;
      const dy = worldY - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < min) min = d2;
    }
    return min;
  }

  activeCoords(): ReadonlyArray<Coord> {
    return this.coords;
  }

  count(): number {
    return this.torches.length;
  }

  pulse(now: number): void {
    for (const torch of this.torches) {
      this.drawFlame(torch.graphic, torch.coord, now);
    }
  }

  private drawFlame(g: Phaser.GameObjects.Graphics, at: Coord, now: number): void {
    const cx = (at.x + 0.5) * TILE_PX;
    const cy = (at.y + 0.5) * TILE_PX;
    const flicker = 1 + 0.18 * Math.sin(now * 0.014 + at.x * 1.7 + at.y * 0.9);
    const halo = 1 + 0.1 * Math.sin(now * 0.007 + at.y * 2.1);

    g.clear();
    g.fillStyle(COLOR.torchFlame, 0.25);
    g.fillCircle(cx, cy, 9 * halo);
    g.fillStyle(COLOR.torchFlame, 0.85);
    g.fillCircle(cx, cy, 4 * flicker);
    g.fillStyle(COLOR.torchCore, 1);
    g.fillCircle(cx, cy - 1, 1.6 * flicker);
    g.fillStyle(COLOR.torchEmber, 1);
    g.fillRect(cx - 1, cy + 3, 2, 3);
  }
}
