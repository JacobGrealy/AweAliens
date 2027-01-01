import Phaser from 'phaser';
import { unlockAudio } from '../audio/sfx';
import { spriteKey } from '../ui/icons';

const DISPLAY = { fontFamily: '"AlfaSlab", monospace' } as const;
const INK = { stroke: '#1b1b1b', strokeThickness: 8 } as const;

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  preload(): void {
    this.load.image(spriteKey('bg_title'), 'sprites/bg_title.png');
  }

  create(): void {
    const W = this.scale.width;
    const H = this.scale.height;

    // ---- rendered night zoo backdrop (ComfyUI bg_title) ----
    this.add.image(0, 0, spriteKey('bg_title')).setOrigin(0, 0).setDisplaySize(W, H).setDepth(-1);

    // ---- drifting saucer over the title ----
    const saucer = this.add.container(W / 2, 330);
    const beam = this.add.graphics();
    beam.fillStyle(0x64ffda, 0.15);
    beam.fillPoints(
      [
        { x: -8, y: 6 },
        { x: 8, y: 6 },
        { x: 40, y: 150 },
        { x: -40, y: 150 },
      ],
      true,
    );
    saucer.add(beam);
    saucer.add(this.add.ellipse(0, 0, 96, 26, 0xcfd8dc).setStrokeStyle(3, 0x1b1b1b));
    saucer.add(this.add.ellipse(0, -12, 44, 22, 0x80cbc4).setStrokeStyle(3, 0x1b1b1b));
    saucer.add(this.add.circle(-28, 3, 5, 0xff8a3d));
    saucer.add(this.add.circle(0, 6, 5, 0xff8a3d));
    saucer.add(this.add.circle(28, 3, 5, 0xff8a3d));
    this.tweens.add({ targets: saucer, y: 348, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // ---- title ----
    this.add.text(W / 2, 620, 'ANIMALS', { ...DISPLAY, fontSize: '92px', color: '#f6e7c1', ...INK }).setOrigin(0.5);
    this.add.text(W / 2, 720, 'VS', { ...DISPLAY, fontSize: '44px', color: '#ff8a3d', ...INK }).setOrigin(0.5);
    this.add.text(W / 2, 820, 'ALIENS', { ...DISPLAY, fontSize: '92px', color: '#64ffda', ...INK }).setOrigin(0.5);

    const tap = this.add
      .text(W / 2, 1160, 'TAP TO START', { ...DISPLAY, fontSize: '44px', color: '#ffd700', ...INK })
      .setOrigin(0.5);
    this.tweens.add({ targets: tap, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });

    this.input.once('pointerdown', () => {
      unlockAudio();
      this.game.registry.set('run', null);
      this.scene.start('Map');
    });
  }
}