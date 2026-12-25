import Phaser from 'phaser';

/**
 * BootScene — placeholder while the core loop is being built.
 * Generates nothing yet; will preload + generate placeholder textures later.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2 - 20, 'AweAliens', {
        fontFamily: 'monospace',
        fontSize: '56px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.add
      .text(width / 2, height / 2 + 40, 'core loop in progress…', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#d0d0ff',
      })
      .setOrigin(0.5);
  }
}