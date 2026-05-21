import Phaser from "phaser";
import type { Morsel } from "@labyrinth/shared";
import { COLOR, DEPTH, TILE_PX } from "../config.js";

interface LiveMorsel {
  readonly morsel: Morsel;
  graphic: Phaser.GameObjects.Graphics;
  collected: boolean;
}

export class MorselField {
  private items: LiveMorsel[] = [];

  constructor(private scene: Phaser.Scene, morsels: ReadonlyArray<Morsel>) {
    for (const morsel of morsels) {
      const g = scene.add.graphics();
      g.setDepth(DEPTH.morsels);
      this.drawAt(g, morsel);
      this.items.push({ morsel, graphic: g, collected: false });
    }
  }

  /** Returns the value collected this frame, or 0. */
  tryCollect(tileX: number, tileY: number): number {
    let total = 0;
    for (const item of this.items) {
      if (item.collected) continue;
      if (item.morsel.coord.x !== tileX || item.morsel.coord.y !== tileY) continue;
      item.collected = true;
      total += item.morsel.value;
      this.popOff(item);
    }
    return total;
  }

  pulse(now: number): void {
    const t = (Math.sin(now * 0.005) + 1) * 0.5;
    const alpha = 0.85 + t * 0.15;
    for (const item of this.items) {
      if (item.collected) continue;
      item.graphic.setAlpha(alpha);
    }
  }

  remainingValue(): number {
    let v = 0;
    for (const item of this.items) if (!item.collected) v += item.morsel.value;
    return v;
  }

  private drawAt(g: Phaser.GameObjects.Graphics, morsel: Morsel): void {
    g.clear();
    const cx = (morsel.coord.x + 0.5) * TILE_PX;
    const cy = (morsel.coord.y + 0.5) * TILE_PX;
    const r = 2 + morsel.value * 0.7;
    g.fillStyle(COLOR.morselGlow, 0.15);
    g.fillCircle(cx, cy, r + 4);
    g.fillStyle(COLOR.morsel, 1);
    g.fillCircle(cx, cy, r);
    g.lineStyle(1, COLOR.morselEdge, 1);
    g.strokeCircle(cx, cy, r);
  }

  private popOff(item: LiveMorsel): void {
    this.scene.tweens.add({
      targets: item.graphic,
      alpha: 0,
      scale: 2,
      duration: 220,
      onComplete: () => item.graphic.destroy(),
    });
  }
}
