import Phaser from "phaser";
import type { Coord } from "@labyrinth/shared";
import {
  COLOR,
  DEPTH,
  TILE_PX,
  TORCH_ACTIVATION_RADIUS,
} from "../config.js";

interface LiveTorch {
  readonly coord: Coord;
  graphic: Phaser.GameObjects.Graphics;
  active: boolean;
}

const ACTIVATION_SQ = TORCH_ACTIVATION_RADIUS * TORCH_ACTIVATION_RADIUS;

export class TorchField {
  private torches: LiveTorch[] = [];
  private activeList: Coord[] = [];

  constructor(scene: Phaser.Scene, torches: ReadonlyArray<Coord>) {
    for (const coord of torches) {
      const g = scene.add.graphics();
      g.setDepth(DEPTH.torches);
      g.setVisible(false);
      this.torches.push({ coord, graphic: g, active: false });
    }
  }

  tryActivate(playerX: number, playerY: number): Coord[] {
    const newly: Coord[] = [];
    for (const torch of this.torches) {
      if (torch.active) continue;
      const cx = (torch.coord.x + 0.5) * TILE_PX;
      const cy = (torch.coord.y + 0.5) * TILE_PX;
      const dx = playerX - cx;
      const dy = playerY - cy;
      if (dx * dx + dy * dy <= ACTIVATION_SQ) {
        torch.active = true;
        torch.graphic.setVisible(true);
        this.activeList.push(torch.coord);
        newly.push(torch.coord);
      }
    }
    return newly;
  }

  activeCoords(): ReadonlyArray<Coord> {
    return this.activeList;
  }

  pulse(now: number): void {
    for (const torch of this.torches) {
      if (!torch.active) continue;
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
