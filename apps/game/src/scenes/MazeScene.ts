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
  TILE_PX,
} from "../config.js";
import { Player } from "../entities/Player.js";

export class MazeScene extends Phaser.Scene {
  private maze!: Maze;
  private player!: Player;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };
  private lowPointMarker!: Phaser.GameObjects.Graphics;
  private hudText!: Phaser.GameObjects.Text;

  constructor() {
    super("Maze");
  }

  create(): void {
    this.maze = generateMaze({ width: MAZE_WIDTH, height: MAZE_HEIGHT, seed: SEASON_ID });
    const lp = findLowPoint(this.maze);

    this.drawMaze(this.maze, lp);
    this.lowPointMarker = this.add.graphics();
    this.lowPointMarker.fillStyle(COLOR.lowPoint, 1);
    this.lowPointMarker.fillCircle((lp.x + 0.5) * TILE_PX, (lp.y + 0.5) * TILE_PX, 4);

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
      .text(8, 8, `season ${SEASON_ID}`, {
        color: "#9ca3af",
        fontFamily: "ui-monospace, monospace",
        fontSize: "12px",
      })
      .setScrollFactor(0)
      .setDepth(100);
  }

  override update(_time: number, deltaMs: number): void {
    const dt = deltaMs / 1000;
    this.player.update(dt, {
      up: this.cursors.up.isDown || this.wasd.W.isDown,
      down: this.cursors.down.isDown || this.wasd.S.isDown,
      left: this.cursors.left.isDown || this.wasd.A.isDown,
      right: this.cursors.right.isDown || this.wasd.D.isDown,
    });
  }

  private drawMaze(maze: Maze, lp: { x: number; y: number }): void {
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

    void lp;
  }
}
