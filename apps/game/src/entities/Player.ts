import Phaser from "phaser";
import { Cell, type Maze, cellAt } from "@labyrinth/shared";
import { COLOR, PLAYER_SIZE, PLAYER_SPEED, TILE_PX } from "../config.js";

export type Facing = "up" | "down" | "left" | "right";

export class Player {
  readonly graphic: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  facing: Facing = "down";
  alive = true;

  constructor(private scene: Phaser.Scene, private maze: Maze, startTileX: number, startTileY: number) {
    this.x = (startTileX + 0.5) * TILE_PX;
    this.y = (startTileY + 0.5) * TILE_PX;
    this.graphic = scene.add.graphics();
    this.redraw();
  }

  private redraw(): void {
    const g = this.graphic;
    g.clear();
    const r = PLAYER_SIZE / 2;
    g.fillStyle(COLOR.player, 1);
    g.fillCircle(0, 0, r);
    g.lineStyle(2, COLOR.playerOutline, 1);
    g.strokeCircle(0, 0, r);
    const fx = this.facing === "left" ? -r : this.facing === "right" ? r : 0;
    const fy = this.facing === "up" ? -r : this.facing === "down" ? r : 0;
    g.fillStyle(COLOR.playerOutline, 1);
    g.fillCircle(fx * 0.55, fy * 0.55, 2);
    g.setPosition(this.x, this.y);
  }

  update(deltaSec: number, input: { up: boolean; down: boolean; left: boolean; right: boolean }): void {
    if (!this.alive) return;
    let dx = 0;
    let dy = 0;
    if (input.up) dy -= 1;
    if (input.down) dy += 1;
    if (input.left) dx -= 1;
    if (input.right) dx += 1;
    if (dx === 0 && dy === 0) {
      this.graphic.setPosition(this.x, this.y);
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) this.facing = dx < 0 ? "left" : "right";
    else this.facing = dy < 0 ? "up" : "down";

    const len = Math.hypot(dx, dy);
    const vx = (dx / len) * PLAYER_SPEED * deltaSec;
    const vy = (dy / len) * PLAYER_SPEED * deltaSec;

    this.x = this.moveAxis(this.x, vx, "x");
    this.y = this.moveAxis(this.y, vy, "y");

    this.redraw();
  }

  private moveAxis(current: number, delta: number, axis: "x" | "y"): number {
    const target = current + delta;
    const half = PLAYER_SIZE / 2;
    const otherCenter = axis === "x" ? this.y : this.x;
    const probeMin = otherCenter - half + 0.5;
    const probeMax = otherCenter + half - 0.5;

    if (delta > 0) {
      const edge = target + half;
      if (this.solidAt(axis === "x" ? edge : probeMin, axis === "x" ? probeMin : edge) ||
          this.solidAt(axis === "x" ? edge : probeMax, axis === "x" ? probeMax : edge)) {
        return Math.floor(edge / TILE_PX) * TILE_PX - half - 0.01;
      }
    } else {
      const edge = target - half;
      if (this.solidAt(axis === "x" ? edge : probeMin, axis === "x" ? probeMin : edge) ||
          this.solidAt(axis === "x" ? edge : probeMax, axis === "x" ? probeMax : edge)) {
        return Math.ceil(edge / TILE_PX) * TILE_PX + half + 0.01;
      }
    }
    return target;
  }

  private solidAt(px: number, py: number): boolean {
    const tx = Math.floor(px / TILE_PX);
    const ty = Math.floor(py / TILE_PX);
    return cellAt(this.maze, tx, ty) === Cell.Wall;
  }

  tileCoord(): { x: number; y: number } {
    return { x: Math.floor(this.x / TILE_PX), y: Math.floor(this.y / TILE_PX) };
  }
}
