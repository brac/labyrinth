import Phaser from "phaser";

class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create(): void {
    this.add
      .text(0, 0, "Labyrinth · v0.1 · boot ok", {
        color: "#d0d0d6",
        fontFamily: "ui-monospace, monospace",
        fontSize: "20px",
      })
      .setOrigin(0.5, 0.5)
      .setPosition(this.scale.width / 2, this.scale.height / 2);
  }
}

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#08080b",
  width: 960,
  height: 720,
  scene: [BootScene],
  pixelArt: true,
};

new Phaser.Game(config);
