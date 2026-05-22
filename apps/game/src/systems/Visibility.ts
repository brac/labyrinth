import Phaser from "phaser";
import { Cell, type Coord, type Maze, cellAt } from "@labyrinth/shared";
import {
  COLOR,
  DARKNESS_ALPHA,
  DEPTH,
  PLAYER_LIGHT_TILES,
  TILE_PX,
  TORCH_LIGHT_TILES,
} from "../config.js";

const LIGHT_TEX_KEY = "labyrinth-light-cell";
const LIGHT_TEX_SIZE = 16;
const MIN_STAMP_ALPHA = 0.25;

type CachedSource = Map<number, number>;

export class Visibility {
  private lightRT: Phaser.GameObjects.RenderTexture;
  private darkness: Phaser.GameObjects.Graphics;
  private stamp: Phaser.GameObjects.Image;
  private litCells = new Set<number>();
  private torchCache = new Map<number, CachedSource>();
  private mergedBuffer = new Map<number, number>();

  constructor(
    scene: Phaser.Scene,
    worldWidth: number,
    worldHeight: number,
    private maze: Maze,
  ) {
    ensureLightTexture(scene);

    this.lightRT = scene.add.renderTexture(0, 0, worldWidth, worldHeight);
    this.lightRT.setOrigin(0, 0);
    this.lightRT.setVisible(false);

    this.stamp = scene.make.image({ key: LIGHT_TEX_KEY, add: false });
    this.stamp.setOrigin(0.5, 0.5);
    this.stamp.setScale(TILE_PX / LIGHT_TEX_SIZE);

    this.darkness = scene.add.graphics();
    this.darkness.fillStyle(COLOR.darkness, DARKNESS_ALPHA);
    this.darkness.fillRect(0, 0, worldWidth, worldHeight);
    this.darkness.setDepth(DEPTH.darkness);

    const mask = this.lightRT.createBitmapMask();
    mask.invertAlpha = true;
    this.darkness.setMask(mask);
  }

  forgetTorch(coord: Coord): void {
    this.torchCache.delete(coord.y * this.maze.width + coord.x);
  }

  update(player: { x: number; y: number }, activeTorches: ReadonlyArray<Coord>): void {
    const merged = this.mergedBuffer;
    merged.clear();
    this.litCells.clear();

    const px = Math.floor(player.x / TILE_PX);
    const py = Math.floor(player.y / TILE_PX);
    const playerSource = this.castSource(px, py, PLAYER_LIGHT_TILES);
    accumulate(merged, playerSource);

    for (const torch of activeTorches) {
      const idx = torch.y * this.maze.width + torch.x;
      let cached = this.torchCache.get(idx);
      if (!cached) {
        cached = this.castSource(torch.x, torch.y, TORCH_LIGHT_TILES);
        this.torchCache.set(idx, cached);
      }
      accumulate(merged, cached);
    }

    this.lightRT.clear();
    for (const [tileIdx, intensity] of merged) {
      const tx = tileIdx % this.maze.width;
      const ty = Math.floor(tileIdx / this.maze.width);
      this.stampAt(tx, ty, Math.max(MIN_STAMP_ALPHA, intensity));
      this.litCells.add(tileIdx);
    }
  }

  isLitWorld(worldX: number, worldY: number): boolean {
    const tx = Math.floor(worldX / TILE_PX);
    const ty = Math.floor(worldY / TILE_PX);
    return this.litCells.has(ty * this.maze.width + tx);
  }

  private castSource(srcX: number, srcY: number, maxTiles: number): CachedSource {
    const result: CachedSource = new Map();
    const maxR2 = maxTiles * maxTiles;
    const minX = Math.max(0, srcX - maxTiles);
    const maxX = Math.min(this.maze.width - 1, srcX + maxTiles);
    const minY = Math.max(0, srcY - maxTiles);
    const maxY = Math.min(this.maze.height - 1, srcY + maxTiles);

    for (let ty = minY; ty <= maxY; ty += 1) {
      for (let tx = minX; tx <= maxX; tx += 1) {
        const dx = tx - srcX;
        const dy = ty - srcY;
        const dist2 = dx * dx + dy * dy;
        if (dist2 > maxR2) continue;
        if (!this.hasLineOfSight(srcX, srcY, tx, ty)) continue;

        const intensity = 1 - Math.sqrt(dist2) / maxTiles;
        result.set(ty * this.maze.width + tx, intensity);
      }
    }
    return result;
  }

  private hasLineOfSight(x0: number, y0: number, x1: number, y1: number): boolean {
    if (x0 === x1 && y0 === y1) return true;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let x = x0;
    let y = y0;
    while (true) {
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
      if (x === x1 && y === y1) return true;
      if (cellAt(this.maze, x, y) === Cell.Wall) return false;
    }
  }

  private stampAt(tileX: number, tileY: number, alpha: number): void {
    this.stamp.setPosition((tileX + 0.5) * TILE_PX, (tileY + 0.5) * TILE_PX);
    this.stamp.setAlpha(alpha);
    this.lightRT.draw(this.stamp);
  }
}

const accumulate = (target: Map<number, number>, source: CachedSource): void => {
  for (const [idx, intensity] of source) {
    const existing = target.get(idx);
    if (existing === undefined || intensity > existing) {
      target.set(idx, intensity);
    }
  }
};

const ensureLightTexture = (scene: Phaser.Scene): void => {
  if (scene.textures.exists(LIGHT_TEX_KEY)) return;
  const canvas = scene.textures.createCanvas(LIGHT_TEX_KEY, LIGHT_TEX_SIZE, LIGHT_TEX_SIZE);
  if (!canvas) return;
  const ctx = canvas.getContext();
  if (!ctx) return;
  ctx.fillStyle = "rgba(255,255,255,1)";
  ctx.fillRect(0, 0, LIGHT_TEX_SIZE, LIGHT_TEX_SIZE);
  canvas.refresh();
};
