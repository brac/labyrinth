import Phaser from "phaser";
import {
  Cell,
  cellAt,
  findLowPoint,
  generateMaze,
  type Maze,
} from "@labyrinth/shared";
import {
  COLOR,
  MAZE_HEIGHT,
  MAZE_WIDTH,
  SEASON_ID,
  TIDE_DURATION_SEC,
  TILE_PX,
} from "../config.js";
import { Player } from "../entities/Player.js";
import { TideSystem } from "../systems/TideSystem.js";
import type { EndSceneData } from "./EndScene.js";

const ESCAPE_REQUIRES_DEPTH = Math.floor(MAZE_HEIGHT / 2);

export class MazeScene extends Phaser.Scene {
  private maze!: Maze;
  private player!: Player;
  private tide!: TideSystem;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };
  private hudText!: Phaser.GameObjects.Text;
  private startedAt = 0;
  private depthReached = 0;
  private hasEnteredDeep = false;
  private lastTideTick = 0;
  private ended = false;

  constructor() {
    super("Maze");
  }

  create(): void {
    this.ended = false;
    this.depthReached = 0;
    this.hasEnteredDeep = false;
    this.startedAt = this.time.now;
    this.lastTideTick = 0;

    this.maze = generateMaze({ width: MAZE_WIDTH, height: MAZE_HEIGHT, seed: SEASON_ID });
    const lp = findLowPoint(this.maze);

    this.drawMaze(this.maze);

    this.tide = new TideSystem(this, this.maze, lp);
    this.tide.start(this.time.now);

    this.player = new Player(this, this.maze, this.maze.entrance.x, this.maze.entrance.y + 1);

    const worldW = this.maze.width * TILE_PX;
    const worldH = this.maze.height * TILE_PX;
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

    this.hudText = this.add
      .text(8, 8, "", {
        color: "#9ca3af",
        fontFamily: "ui-monospace, monospace",
        fontSize: "12px",
      })
      .setScrollFactor(0)
      .setDepth(100);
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
    if (now - this.lastTideTick > 250) {
      this.tide.update(now);
      this.lastTideTick = now;
    }

    const tile = this.player.tileCoord();
    if (tile.y > this.depthReached) this.depthReached = tile.y;
    if (tile.y >= ESCAPE_REQUIRES_DEPTH) this.hasEnteredDeep = true;

    if (this.tide.isPlayerDrowning(tile.x, tile.y)) {
      this.endRun("drowned");
      return;
    }
    if (this.hasEnteredDeep && tile.y <= this.maze.entrance.y) {
      this.endRun("escaped");
      return;
    }

    const elapsed = this.tide.elapsedSec(now);
    this.hudText.setText(
      `season ${SEASON_ID}   tide ${Math.min(100, Math.floor((elapsed / TIDE_DURATION_SEC) * 100))}%   depth ${this.depthReached}`,
    );
  }

  private endRun(outcome: "drowned" | "escaped"): void {
    if (this.ended) return;
    this.ended = true;
    this.player.alive = false;
    const elapsedSec = (this.time.now - this.startedAt) / 1000;
    const data: EndSceneData = {
      outcome,
      elapsedSec,
      depthReached: this.depthReached,
    };
    this.time.delayedCall(400, () => this.scene.start("End", data));
  }

  private drawMaze(maze: Maze): void {
    const g = this.add.graphics();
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
  }
}
