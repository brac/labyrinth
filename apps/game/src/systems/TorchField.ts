import Phaser from "phaser";
import type { Coord } from "@labyrinth/shared";
import { COLOR, DEPTH, TILE_PX } from "../config.js";

interface LiveTorch {
  readonly coord: Coord;
  readonly graphic: Phaser.GameObjects.Graphics;
  alive: boolean;
}

export class TorchField {
  private torches: LiveTorch[] = [];
  private liveCoords: Coord[] = [];

  constructor(private scene: Phaser.Scene) {}

  drop(tileX: number, tileY: number): Coord {
    const coord = { x: tileX, y: tileY };
    const g = this.scene.add.graphics();
    g.setDepth(DEPTH.torches);
    g.setAlpha(0);
    this.torches.push({ coord, graphic: g, alive: true });
    this.refreshLiveCoords();
    this.scene.tweens.add({
      targets: g,
      alpha: 1,
      duration: 300,
    });
    return coord;
  }

  extinguish(at: Coord): boolean {
    const target = this.torches.find((t) => t.alive && t.coord.x === at.x && t.coord.y === at.y);
    if (!target) return false;
    target.alive = false;
    this.refreshLiveCoords();

    const cx = (target.coord.x + 0.5) * TILE_PX;
    const cy = (target.coord.y + 0.5) * TILE_PX;
    this.scene.tweens.add({
      targets: target.graphic,
      alpha: 0,
      duration: 250,
      onComplete: () => {
        target.graphic.clear();
        target.graphic.setAlpha(0.55);
        target.graphic.fillStyle(COLOR.torchEmber, 0.7);
        target.graphic.fillCircle(cx, cy, 1.5);
      },
    });
    return true;
  }

  nearestSquared(worldX: number, worldY: number): number {
    let min = Infinity;
    for (const torch of this.torches) {
      if (!torch.alive) continue;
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
    return this.liveCoords;
  }

  count(): number {
    return this.liveCoords.length;
  }

  pulse(now: number): void {
    for (const torch of this.torches) {
      if (!torch.alive) continue;
      this.drawFlame(torch.graphic, torch.coord, now);
    }
  }

  private refreshLiveCoords(): void {
    this.liveCoords = this.torches.filter((t) => t.alive).map((t) => t.coord);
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
