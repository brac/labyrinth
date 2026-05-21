import Phaser from "phaser";
import { COLOR, SEASON_ID } from "../config.js";
import { clearRecordings } from "../systems/storage.js";

export type RunOutcome = "consumed" | "escaped";

export interface EndSceneData {
  outcome: RunOutcome;
  elapsedSec: number;
  depthReached: number;
  banked: number;
  lost: number;
  hadChest: boolean;
}

export class EndScene extends Phaser.Scene {
  constructor() {
    super("End");
  }

  create(data: EndSceneData): void {
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;

    this.cameras.main.setBackgroundColor(COLOR.bg);

    const escaped = data.outcome === "escaped";
    const title = escaped ? "you made it out" : "the slime found you";
    const titleColor = escaped ? "#ffd166" : "#a6e068";

    this.add
      .text(cx, cy - 80, title, {
        color: titleColor,
        fontFamily: "ui-monospace, monospace",
        fontSize: "32px",
      })
      .setOrigin(0.5, 0.5);

    const banner = escaped
      ? `banked ${data.banked} loot${data.hadChest ? " · with the chest" : ""}`
      : `lost ${data.lost} loot to the slime${data.hadChest ? " (chest included)" : ""}`;

    this.add
      .text(cx, cy - 30, banner, {
        color: escaped ? "#fde68a" : "#9ca3af",
        fontFamily: "ui-monospace, monospace",
        fontSize: "18px",
      })
      .setOrigin(0.5, 0.5);

    const stats = [
      `time:  ${data.elapsedSec.toFixed(1)}s`,
      `depth: ${data.depthReached}`,
    ].join("    ");

    this.add
      .text(cx, cy + 8, stats, {
        color: "#6b7280",
        fontFamily: "ui-monospace, monospace",
        fontSize: "14px",
      })
      .setOrigin(0.5, 0.5);

    this.add
      .text(cx, cy + 60, "space · run again       c · clear ghosts", {
        color: "#6b7280",
        fontFamily: "ui-monospace, monospace",
        fontSize: "14px",
      })
      .setOrigin(0.5, 0.5);

    const clearedHint = this.add
      .text(cx, cy + 90, "", {
        color: "#7fb5ff",
        fontFamily: "ui-monospace, monospace",
        fontSize: "12px",
      })
      .setOrigin(0.5, 0.5);

    const kb = this.input.keyboard;
    if (!kb) return;
    kb.once("keydown-SPACE", () => this.scene.start("Maze"));
    kb.once("keydown-ENTER", () => this.scene.start("Maze"));
    kb.on("keydown-C", () => {
      clearRecordings(SEASON_ID);
      clearedHint.setText("ghosts cleared");
    });
  }
}
