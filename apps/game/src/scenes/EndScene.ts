import Phaser from "phaser";
import { COLOR } from "../config.js";

export type RunOutcome = "drowned" | "escaped" | "quit";

export interface EndSceneData {
  outcome: RunOutcome;
  elapsedSec: number;
  depthReached: number;
}

export class EndScene extends Phaser.Scene {
  constructor() {
    super("End");
  }

  create(data: EndSceneData): void {
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;

    this.cameras.main.setBackgroundColor(COLOR.bg);

    const title =
      data.outcome === "drowned"
        ? "you drowned"
        : data.outcome === "escaped"
          ? "you escaped"
          : "you quit";
    const titleColor =
      data.outcome === "drowned"
        ? "#4d92b8"
        : data.outcome === "escaped"
          ? "#e8b96a"
          : "#9ca3af";

    this.add
      .text(cx, cy - 60, title, {
        color: titleColor,
        fontFamily: "ui-monospace, monospace",
        fontSize: "36px",
      })
      .setOrigin(0.5, 0.5);

    const stats = [
      `time:  ${data.elapsedSec.toFixed(1)}s`,
      `depth: ${data.depthReached}`,
    ].join("    ");

    this.add
      .text(cx, cy, stats, {
        color: "#9ca3af",
        fontFamily: "ui-monospace, monospace",
        fontSize: "16px",
      })
      .setOrigin(0.5, 0.5);

    this.add
      .text(cx, cy + 60, "press space to run again", {
        color: "#6b7280",
        fontFamily: "ui-monospace, monospace",
        fontSize: "14px",
      })
      .setOrigin(0.5, 0.5);

    const kb = this.input.keyboard;
    if (!kb) return;
    kb.once("keydown-SPACE", () => this.scene.start("Maze"));
    kb.once("keydown-ENTER", () => this.scene.start("Maze"));
  }
}
