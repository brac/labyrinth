import Phaser from "phaser";
import {
  Cell,
  cellAt,
  generateMaze,
  type Maze,
} from "@labyrinth/shared";
import {
  COLOR,
  DEPTH,
  MAZE_HEIGHT,
  MAZE_WIDTH,
  SEASON_ID,
  SLIME_EXTINGUISH_THRESHOLD,
  TILE_PX,
  TORCH_DROP_DISTANCE_TILES,
} from "../config.js";
import { Player } from "../entities/Player.js";
import { SlimeSystem } from "../systems/SlimeSystem.js";
import { Recorder } from "../systems/Recorder.js";
import { GhostPlayer } from "../systems/GhostPlayer.js";
import { MorselField } from "../systems/MorselField.js";
import { TorchField } from "../systems/TorchField.js";
import { TrailField } from "../systems/TrailField.js";
import { Visibility } from "../systems/Visibility.js";
import { clearRecordings, loadRecordings, saveRecording } from "../systems/storage.js";
import type { EndSceneData, RunOutcome } from "./EndScene.js";

const TORCH_DROP_DISTANCE_SQ =
  (TORCH_DROP_DISTANCE_TILES * TILE_PX) * (TORCH_DROP_DISTANCE_TILES * TILE_PX);

export class MazeScene extends Phaser.Scene {
  private maze!: Maze;
  private player!: Player;
  private slime!: SlimeSystem;
  private recorder!: Recorder;
  private ghosts: GhostPlayer[] = [];
  private morsels!: MorselField;
  private torches!: TorchField;
  private trail!: TrailField;
  private visibility!: Visibility;
  private mazeGraphic!: Phaser.GameObjects.Graphics;
  private chestGraphic!: Phaser.GameObjects.Graphics;
  private chestCollected = false;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };
  private hudText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private ghostHint!: Phaser.GameObjects.Text;
  private startedAt = 0;
  private depthReached = 0;
  private score = 0;
  private hasMovedAway = false;
  private ended = false;

  constructor() {
    super("Maze");
  }

  create(): void {
    this.ended = false;
    this.depthReached = 0;
    this.score = 0;
    this.hasMovedAway = false;
    this.chestCollected = false;
    this.startedAt = this.time.now;
    this.ghosts = [];

    this.maze = generateMaze({ width: MAZE_WIDTH, height: MAZE_HEIGHT, seed: SEASON_ID });

    this.mazeGraphic = this.drawMaze(this.maze);
    this.morsels = new MorselField(this, this.maze.morsels);
    this.chestGraphic = this.add.graphics();
    this.chestGraphic.setDepth(DEPTH.chest);
    this.drawChest(this.maze.chest);

    this.slime = new SlimeSystem(this, this.maze, this.maze.origin);
    this.slime.start(this.time.now);

    this.torches = new TorchField(this);
    this.trail = new TrailField(this, this.maze.width);

    this.player = new Player(this, this.maze, this.maze.entrance.x, this.maze.entrance.y + 1);
    const spawn = this.player.tileCoord();
    this.torches.drop(spawn.x, spawn.y);
    this.trail.mark(spawn.x, spawn.y);

    const worldW = this.maze.width * TILE_PX;
    const worldH = this.maze.height * TILE_PX;
    this.visibility = new Visibility(this, worldW, worldH, this.maze);

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player.graphic, true, 0.15, 0.15);
    this.cameras.main.setBackgroundColor(COLOR.bg);

    const kb = this.input.keyboard;
    if (!kb) throw new Error("Keyboard plugin missing");
    this.cursors = kb.createCursorKeys();
    this.wasd = {
      W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    kb.on("keydown-C", () => this.clearGhosts());

    this.recorder = new Recorder();
    this.recorder.start(this.time.now);

    this.hudText = this.add
      .text(8, 8, "", {
        color: "#9ca3af",
        fontFamily: "ui-monospace, monospace",
        fontSize: "12px",
      })
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(8, 24, "", {
        color: "#fde68a",
        fontFamily: "ui-monospace, monospace",
        fontSize: "14px",
      })
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    this.ghostHint = this.add
      .text(8, 44, "", {
        color: "#7fb5ff",
        fontFamily: "ui-monospace, monospace",
        fontSize: "11px",
      })
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    this.add
      .text(8, this.scale.height - 18, "c · clear ghosts", {
        color: "#6b7280",
        fontFamily: "ui-monospace, monospace",
        fontSize: "10px",
      })
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    void this.spawnGhostsFromStorage();
  }

  override update(_time: number, deltaMs: number): void {
    if (this.ended) return;
    const dt = deltaMs / 1000;

    this.player.update(dt, {
      up: this.cursors.up.isDown || this.wasd.W.isDown,
      down: this.cursors.down.isDown || this.wasd.S.isDown,
      left: this.cursors.left.isDown || this.wasd.A.isDown,
      right: this.cursors.right.isDown || this.wasd.D.isDown,
    });

    const now = this.time.now;
    this.slime.update(now);
    this.extinguishOvergrownTorches();
    this.maybeDropTorch();
    this.torches.pulse(now);
    this.visibility.update(this.player, this.torches.activeCoords());

    this.recorder.sample(now, this.player.x, this.player.y, this.player.facing);

    const ghostElapsed = (now - this.startedAt) / 1000;
    for (const ghost of this.ghosts) {
      const pos = ghost.position();
      const inLight = this.visibility.isLitWorld(pos.x, pos.y);
      ghost.update(ghostElapsed, inLight);
    }

    const tile = this.player.tileCoord();
    if (tile.y > this.depthReached) this.depthReached = tile.y;
    if (tile.y > this.maze.entrance.y + 1) this.hasMovedAway = true;
    this.trail.mark(tile.x, tile.y);

    const grabbed = this.morsels.tryCollect(tile.x, tile.y);
    if (grabbed > 0) {
      this.score += grabbed;
      this.flashPickup(tile.x, tile.y, grabbed);
    }
    this.morsels.pulse(now);

    if (!this.chestCollected && tile.x === this.maze.chest.x && tile.y === this.maze.chest.y) {
      this.chestCollected = true;
      this.score += this.maze.chestValue;
      this.flashPickup(tile.x, tile.y, this.maze.chestValue);
      this.fadeChest();
    }

    if (this.slime.isPlayerConsumed(tile.x, tile.y)) {
      this.endRun("consumed");
      return;
    }
    if (
      this.hasMovedAway &&
      this.score > 0 &&
      tile.x === this.maze.entrance.x &&
      tile.y === this.maze.entrance.y
    ) {
      this.endRun("escaped");
      return;
    }

    this.pulseChest(now);

    const carryHint = this.chestCollected ? " · chest" : "";
    this.hudText.setText(
      `season ${SEASON_ID}   slime ${Math.floor(this.slime.spreadProgress() * 100)}%   torches ${this.torches.count()}`,
    );
    this.scoreText.setText(`loot ${this.score}${carryHint}`);
  }

  private maybeDropTorch(): void {
    if (this.torches.nearestSquared(this.player.x, this.player.y) <= TORCH_DROP_DISTANCE_SQ) return;
    const tile = this.player.tileCoord();
    this.torches.drop(tile.x, tile.y);
  }

  private extinguishOvergrownTorches(): void {
    const active = this.torches.activeCoords();
    if (active.length === 0) return;
    const doomed: Array<{ x: number; y: number }> = [];
    for (const coord of active) {
      if (this.slime.tileFill(coord.x, coord.y) >= SLIME_EXTINGUISH_THRESHOLD) {
        doomed.push(coord);
      }
    }
    for (const coord of doomed) {
      this.torches.extinguish(coord);
      this.visibility.forgetTorch(coord);
    }
  }

  private endRun(outcome: RunOutcome): void {
    if (this.ended) return;
    this.ended = true;
    this.player.alive = false;
    const elapsedSec = (this.time.now - this.startedAt) / 1000;
    const banked = outcome === "escaped" ? this.score : 0;
    const lost = outcome === "consumed" ? this.score : 0;
    const data: EndSceneData = {
      outcome,
      elapsedSec,
      depthReached: this.depthReached,
      banked,
      lost,
      hadChest: this.chestCollected,
    };
    void this.persistRun().finally(() => {
      this.time.delayedCall(400, () => this.scene.start("End", data));
    });
  }

  private async persistRun(): Promise<void> {
    try {
      const rec = this.recorder.build();
      if (rec.ticks.length < 10) return;
      const size = await saveRecording(rec);
      console.info(`[labyrinth] saved ${rec.ticks.length} ticks (${size}B)`);
    } catch (err) {
      console.warn("[labyrinth] save failed", err);
    }
  }

  private clearGhosts(): void {
    clearRecordings(SEASON_ID);
    for (const g of this.ghosts) g.destroy();
    this.ghosts = [];
    this.ghostHint.setText("ghosts cleared");
  }

  private async spawnGhostsFromStorage(): Promise<void> {
    try {
      const recs = await loadRecordings(SEASON_ID);
      const usable = recs.filter((r) => r.ticks.length > 0);
      if (usable.length === 0) {
        this.ghostHint.setText("no prior runs in this season");
        return;
      }
      for (const rec of usable) this.ghosts.push(new GhostPlayer(this, rec));
      const noun = usable.length === 1 ? "ghost" : "ghosts";
      this.ghostHint.setText(`${usable.length} ${noun} from prior runs`);
    } catch (err) {
      console.warn("[labyrinth] ghost load failed", err);
    }
  }

  private flashPickup(tileX: number, tileY: number, value: number): void {
    const cx = (tileX + 0.5) * TILE_PX;
    const cy = (tileY + 0.5) * TILE_PX;
    const txt = this.add.text(cx, cy - 6, `+${value}`, {
      color: "#fde68a",
      fontFamily: "ui-monospace, monospace",
      fontSize: "12px",
    });
    txt.setOrigin(0.5, 1);
    txt.setDepth(60);
    this.tweens.add({
      targets: txt,
      y: cy - 28,
      alpha: 0,
      duration: 700,
      onComplete: () => txt.destroy(),
    });
  }

  private drawChest(at: { x: number; y: number }): void {
    const g = this.chestGraphic;
    g.clear();
    const cx = (at.x + 0.5) * TILE_PX;
    const cy = (at.y + 0.5) * TILE_PX;
    const w = TILE_PX * 0.7;
    const h = TILE_PX * 0.55;
    g.fillStyle(COLOR.chestGlow, 0.18);
    g.fillCircle(cx, cy, TILE_PX * 0.9);
    g.fillStyle(COLOR.chest, 1);
    g.fillRect(cx - w / 2, cy - h / 2, w, h);
    g.lineStyle(1, COLOR.chestEdge, 1);
    g.strokeRect(cx - w / 2, cy - h / 2, w, h);
    g.fillStyle(COLOR.chestEdge, 1);
    g.fillRect(cx - w / 2, cy - 1, w, 2);
    g.setPosition(0, 0);
  }

  private fadeChest(): void {
    this.tweens.add({
      targets: this.chestGraphic,
      alpha: 0,
      scale: 1.6,
      duration: 350,
      onComplete: () => this.chestGraphic.setVisible(false),
    });
  }

  private pulseChest(now: number): void {
    if (this.chestCollected) return;
    const t = (Math.sin(now * 0.004) + 1) * 0.5;
    this.chestGraphic.setAlpha(0.85 + t * 0.15);
  }

  private drawMaze(maze: Maze): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    g.setDepth(DEPTH.maze);
    for (let y = 0; y < maze.height; y += 1) {
      for (let x = 0; x < maze.width; x += 1) {
        const px = x * TILE_PX;
        const py = y * TILE_PX;
        if (cellAt(maze, x, y) === Cell.Wall) {
          g.fillStyle(COLOR.wall, 1);
          g.fillRect(px, py, TILE_PX, TILE_PX);
          g.fillStyle(COLOR.wallShadow, 1);
          g.fillRect(px, py + TILE_PX - 2, TILE_PX, 2);
        } else {
          const checker = (x + y) % 2 === 0 ? COLOR.floor : COLOR.floorAlt;
          g.fillStyle(checker, 1);
          g.fillRect(px, py, TILE_PX, TILE_PX);
        }
      }
    }
    return g;
  }
}
