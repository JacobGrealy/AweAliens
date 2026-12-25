import Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';
import { DraftScene } from './scenes/DraftScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 720,
  height: 1280,
  backgroundColor: '#87ceeb',
  scene: [BattleScene, DraftScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};

const game = new Phaser.Game(config);
// Expose the game instance for debugging and e2e tests.
(window as unknown as { game: Phaser.Game }).game = game;