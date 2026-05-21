import Phaser from "phaser";
import { Cell, type Maze, cellAt } from "@labyrinth/shared";
import {
  COLOR,
  CORNER_CUT_PX,
  DEPTH,
  PLAYER_SIZE,
  PLAYER_SPEED,
  TILE_PX,
} from "../config.js";

export type Facing = "up" | "down" | "left" | "right";

export interface PlayerInput {
  readonly up: boolean;
  readonly down: boolean;
  readonly left: boolean;
  readonly right: boolean;
}

const HALF = PLAYER_SIZE / 2;
const PROBE_INSET = 0.5;

export class Player {
  readonly graphic: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  facing: Facing = "down";
  alive = true;

  constructor(scene: Phaser.Scene, private maze: Maze, startTileX: number, startTileY: number) {
    this.x = (startTileX + 0.5) * TILE_PX;
    this.y = (startTileY + 0.5) * TILE_PX;
    this.graphic = scene.add.graphics();
    this.graphic.setDepth(DEPTH.player);
    this.redraw();
  }

  update(deltaSec: number, input: PlayerInput): void {
    if (!this.alive) return;

    const inX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const inY = (input.down ? 1 : 0) - (input.up ? 1 : 0);

    if (inX === 0 && inY === 0) {
      this.graphic.setPosition(this.x, this.y);
      return;
    }

    if (inX !== 0) this.facing = inX < 0 ? "left" : "right";
    else this.facing = inY < 0 ? "up" : "down";

    const len = Math.hypot(inX, inY) || 1;
    const maxStep = PLAYER_SPEED * deltaSec;
    const stepX = (inX / len) * maxStep;
    const stepY = (inY / len) * maxStep;

    if (stepX !== 0) this.stepAxis("x", stepX, maxStep);
    if (stepY !== 0) this.stepAxis("y", stepY, maxStep);

    this.redraw();
  }

  private stepAxis(axis: "x" | "y", delta: number, maxStep: number): void {
    const tx = axis === "x" ? this.x + delta : this.x;
    const ty = axis === "y" ? this.y + delta : this.y;

    if (!this.collidesAt(tx, ty)) {
      this.x = tx;
      this.y = ty;
      return;
    }

    for (let n = 1; n <= CORNER_CUT_PX; n += 1) {
      const cutA = axis === "x"
        ? this.collidesAt(tx, this.y + n) ? null : { x: tx, y: this.y + n }
        : this.collidesAt(this.x + n, ty) ? null : { x: this.x + n, y: ty };
      const cutB = axis === "x"
        ? this.collidesAt(tx, this.y - n) ? null : { x: tx, y: this.y - n }
        : this.collidesAt(this.x - n, ty) ? null : { x: this.x - n, y: ty };

      const cut = cutA ?? cutB;
      if (!cut) continue;

      const nudgeCap = Math.max(1, maxStep);
      if (axis === "x") {
        const dy = Math.sign(cut.y - this.y) * Math.min(Math.abs(cut.y - this.y), nudgeCap);
        this.x = tx;
        this.y += dy;
      } else {
        const dx = Math.sign(cut.x - this.x) * Math.min(Math.abs(cut.x - this.x), nudgeCap);
        this.y = ty;
        this.x += dx;
      }
      return;
    }

    if (axis === "x") {
      if (delta > 0) this.x = Math.floor((tx + HALF) / TILE_PX) * TILE_PX - HALF - 0.01;
      else this.x = Math.ceil((tx - HALF) / TILE_PX) * TILE_PX + HALF + 0.01;
    } else {
      if (delta > 0) this.y = Math.floor((ty + HALF) / TILE_PX) * TILE_PX - HALF - 0.01;
      else this.y = Math.ceil((ty - HALF) / TILE_PX) * TILE_PX + HALF + 0.01;
    }
  }

  private collidesAt(px: number, py: number): boolean {
    const minX = px - HALF + PROBE_INSET;
    const maxX = px + HALF - PROBE_INSET;
    const minY = py - HALF + PROBE_INSET;
    const maxY = py + HALF - PROBE_INSET;
    return (
      this.solidAt(minX, minY) ||
      this.solidAt(maxX, minY) ||
      this.solidAt(minX, maxY) ||
      this.solidAt(maxX, maxY)
    );
  }

  private solidAt(px: number, py: number): boolean {
    const tx = Math.floor(px / TILE_PX);
    const ty = Math.floor(py / TILE_PX);
    return cellAt(this.maze, tx, ty) === Cell.Wall;
  }

  private redraw(): void {
    const g = this.graphic;
    g.clear();
    g.fillStyle(COLOR.player, 1);
    g.fillCircle(0, 0, HALF);
    g.lineStyle(2, COLOR.playerOutline, 1);
    g.strokeCircle(0, 0, HALF);
    const fx = this.facing === "left" ? -HALF : this.facing === "right" ? HALF : 0;
    const fy = this.facing === "up" ? -HALF : this.facing === "down" ? HALF : 0;
    g.fillStyle(COLOR.playerOutline, 1);
    g.fillCircle(fx * 0.55, fy * 0.55, 2);
    g.setPosition(this.x, this.y);
  }

  tileCoord(): { x: number; y: number } {
    return { x: Math.floor(this.x / TILE_PX), y: Math.floor(this.y / TILE_PX) };
  }
}
