import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene.js";
import { MazeScene } from "./scenes/MazeScene.js";
import { EndScene } from "./scenes/EndScene.js";
import { COLOR, VIEWPORT_H, VIEWPORT_W } from "./config.js";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: COLOR.bg,
  width: VIEWPORT_W,
  height: VIEWPORT_H,
  scene: [BootScene, MazeScene, EndScene],
  pixelArt: true,
  render: {
    antialias: false,
  },
};

new Phaser.Game(config);
