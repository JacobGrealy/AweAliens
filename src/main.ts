import Phaser from 'phaser';
import { TitleScene } from './scenes/TitleScene';
import { BattleScene } from './scenes/BattleScene';
import { DraftScene } from './scenes/DraftScene';
import { MapScene } from './scenes/MapScene';
import { ShopScene, RestScene, TreasureScene, StarterScene } from './scenes/NodeScenes';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 720,
  height: 1560,
  backgroundColor: '#87ceeb',
  scene: [TitleScene, BattleScene, DraftScene, MapScene, ShopScene, RestScene, TreasureScene, StarterScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};

async function boot(): Promise<void> {
  // Load the display font before any Text renders so Phaser never falls back to monospace.
  try {
    const face = new FontFace('AlfaSlab', 'url(fonts/AlfaSlabOne-Regular.ttf)');
    await face.load();
    document.fonts.add(face);
  } catch {
    // Font unavailable: font stacks in the scenes fall back to monospace.
  }
  const game = new Phaser.Game(config);
  // Expose the game instance for debugging and e2e tests.
  (window as unknown as { game: Phaser.Game }).game = game;
}

void boot();