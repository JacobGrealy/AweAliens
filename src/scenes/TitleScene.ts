import Phaser from 'phaser';
import { unlockAudio } from '../audio/sfx';
import { Run } from '../core/run';
import { runEncounters, runDraftPool } from '../config/zones';
import { deckToList, STARTER_DECK } from '../config/deck';

const DISPLAY = { fontFamily: '"AlfaSlab", monospace' } as const;
const INK = { stroke: '#1b1b1b', strokeThickness: 8 } as const;

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const W = this.scale.width;
    const H = this.scale.height;

    // ---- pulp night sky ----
    const g = this.add.graphics();
    g.fillGradientStyle(0x0b2733, 0x0b2733, 0x175a52, 0x175a52, 1);
    g.fillRect(0, 0, W, H);
    let seed = 7;
    const rnd = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 130; i++) {
      g.fillStyle(0xf6e7c1, 0.4 + rnd() * 0.5);
      g.fillCircle(rnd() * W, rnd() * H * 0.7, rnd() > 0.85 ? 2 : 1);
    }
    g.lineStyle(2, 0xf6e7c1, 0.25);
    g.strokeCircle(W - 110, 150, 52);
    g.fillStyle(0xfaf3dc, 1);
    g.fillCircle(W - 110, 150, 34);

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
      const run = new Run(
        runEncounters(),
        deckToList(STARTER_DECK),
        Math.floor(Math.random() * 0xffffffff),
        runDraftPool(),
      );
      this.game.registry.set('run', run);
      this.scene.start('Starter');
    });
  }
}