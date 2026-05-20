import Phaser from "phaser";
import {
  FACING_LEFT,
  FACING_RIGHT,
  FACING_UP,
  interpolateAt,
  type Recording,
  tickAtElapsed,
} from "@labyrinth/shared";
import { COLOR, PLAYER_SIZE } from "../config.js";

export class GhostPlayer {
  private graphic: Phaser.GameObjects.Graphics;
  private ended = false;

  constructor(
    scene: Phaser.Scene,
    private recording: Recording,
  ) {
    this.graphic = scene.add.graphics();
    this.graphic.setDepth(20);
    this.graphic.setAlpha(0.55);
    this.drawAt(recording.ticks[0]?.x ?? 0, recording.ticks[0]?.y ?? 0, "down");
  }

  update(elapsedSec: number): void {
    if (this.ended) return;
    const tick = tickAtElapsed(this.recording, elapsedSec);
    if (tick >= this.recording.ticks.length - 1) {
      this.fadeOut();
      return;
    }
    const state = interpolateAt(this.recording, tick);
    if (!state) return;
    const facing = codeToFacing(state.facing);
    this.drawAt(state.x, state.y, facing);
  }

  private drawAt(x: number, y: number, facing: "up" | "down" | "left" | "right"): void {
    const g = this.graphic;
    g.clear();
    const r = PLAYER_SIZE / 2;
    g.fillStyle(COLOR.ghost, 1);
    g.fillCircle(0, 0, r);
    g.lineStyle(1, 0xffffff, 0.6);
    g.strokeCircle(0, 0, r);
    const fx = facing === "left" ? -r : facing === "right" ? r : 0;
    const fy = facing === "up" ? -r : facing === "down" ? r : 0;
    g.fillStyle(0xffffff, 0.85);
    g.fillCircle(fx * 0.55, fy * 0.55, 2);
    g.setPosition(x, y);
  }

  private fadeOut(): void {
    this.ended = true;
    const scene = this.graphic.scene;
    scene.tweens.add({
      targets: this.graphic,
      alpha: 0,
      duration: 1200,
      onComplete: () => this.graphic.destroy(),
    });
  }
}

const codeToFacing = (code: number): "up" | "down" | "left" | "right" => {
  if (code === FACING_UP) return "up";
  if (code === FACING_LEFT) return "left";
  if (code === FACING_RIGHT) return "right";
  return "down";
};
