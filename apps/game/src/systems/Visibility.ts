import Phaser from "phaser";
import type { Coord } from "@labyrinth/shared";
import {
  COLOR,
  DARKNESS_ALPHA,
  DEPTH,
  PLAYER_LIGHT_RADIUS,
  TILE_PX,
  TORCH_LIGHT_RADIUS,
} from "../config.js";

const LIGHT_TEX_KEY = "labyrinth-light";
const LIGHT_TEX_SIZE = 256;

export class Visibility {
  private lightRT: Phaser.GameObjects.RenderTexture;
  private darkness: Phaser.GameObjects.Graphics;
  private stamp: Phaser.GameObjects.Image;
  private litCells = new Set<number>();
  private mazeWidth: number;

  constructor(
    scene: Phaser.Scene,
    worldWidth: number,
    worldHeight: number,
    mazeWidth: number,
  ) {
    this.mazeWidth = mazeWidth;

    ensureLightTexture(scene);

    this.lightRT = scene.add.renderTexture(0, 0, worldWidth, worldHeight);
    this.lightRT.setOrigin(0, 0);
    this.lightRT.setVisible(false);

    this.stamp = scene.make.image({ key: LIGHT_TEX_KEY, add: false });
    this.stamp.setOrigin(0.5, 0.5);

    this.darkness = scene.add.graphics();
    this.darkness.fillStyle(COLOR.darkness, DARKNESS_ALPHA);
    this.darkness.fillRect(0, 0, worldWidth, worldHeight);
    this.darkness.setDepth(DEPTH.darkness);

    const mask = this.lightRT.createBitmapMask();
    mask.invertAlpha = true;
    this.darkness.setMask(mask);
  }

  update(player: { x: number; y: number }, activeTorches: ReadonlyArray<Coord>): void {
    this.lightRT.clear();
    this.drawLight(player.x, player.y, PLAYER_LIGHT_RADIUS);
    for (const torch of activeTorches) {
      this.drawLight(
        (torch.x + 0.5) * TILE_PX,
        (torch.y + 0.5) * TILE_PX,
        TORCH_LIGHT_RADIUS,
      );
    }

    this.litCells.clear();
    this.markLitCells(player.x, player.y, PLAYER_LIGHT_RADIUS);
    for (const torch of activeTorches) {
      this.markLitCells(
        (torch.x + 0.5) * TILE_PX,
        (torch.y + 0.5) * TILE_PX,
        TORCH_LIGHT_RADIUS,
      );
    }
  }

  isLitWorld(worldX: number, worldY: number): boolean {
    const tx = Math.floor(worldX / TILE_PX);
    const ty = Math.floor(worldY / TILE_PX);
    return this.litCells.has(ty * this.mazeWidth + tx);
  }

  private drawLight(cx: number, cy: number, radius: number): void {
    const scale = (radius * 2) / LIGHT_TEX_SIZE;
    this.stamp.setPosition(cx, cy);
    this.stamp.setScale(scale);
    this.lightRT.draw(this.stamp);
  }

  private markLitCells(cx: number, cy: number, radius: number): void {
    const r2 = radius * radius;
    const minTX = Math.max(0, Math.floor((cx - radius) / TILE_PX));
    const maxTX = Math.floor((cx + radius) / TILE_PX);
    const minTY = Math.max(0, Math.floor((cy - radius) / TILE_PX));
    const maxTY = Math.floor((cy + radius) / TILE_PX);
    for (let ty = minTY; ty <= maxTY; ty += 1) {
      for (let tx = minTX; tx <= maxTX; tx += 1) {
        const px = (tx + 0.5) * TILE_PX;
        const py = (ty + 0.5) * TILE_PX;
        const dx = px - cx;
        const dy = py - cy;
        if (dx * dx + dy * dy <= r2) {
          this.litCells.add(ty * this.mazeWidth + tx);
        }
      }
    }
  }
}

const ensureLightTexture = (scene: Phaser.Scene): void => {
  if (scene.textures.exists(LIGHT_TEX_KEY)) return;
  const canvas = scene.textures.createCanvas(LIGHT_TEX_KEY, LIGHT_TEX_SIZE, LIGHT_TEX_SIZE);
  if (!canvas) return;
  const ctx = canvas.getContext();
  if (!ctx) return;
  const cx = LIGHT_TEX_SIZE / 2;
  const cy = LIGHT_TEX_SIZE / 2;
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.55, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LIGHT_TEX_SIZE, LIGHT_TEX_SIZE);
  canvas.refresh();
};
