import Phaser from 'phaser';
import { Run } from '../core/run';
import { getCardDef } from '../config/registry';
import { WALL } from '../config/constants';
import { SPRITE_IDS, spriteKey } from '../ui/icons';
import { zoneName } from '../config/zones';

const MONO = { fontFamily: 'monospace' } as const;
const DISPLAY = { fontFamily: '"AlfaSlab", monospace' } as const;

/**
 * DraftScene — between encounters: pick 1 of 3 cards to ADD to the deck.
 */
export class DraftScene extends Phaser.Scene {
  private run!: Run;

  constructor() {
    super('Draft');
  }

  preload(): void {
    for (const id of [...SPRITE_IDS, 'card_face_animal', 'card_face_spell']) {
      if (!this.textures.exists(spriteKey(id))) this.load.image(spriteKey(id), `sprites/${id}.png`);
    }
  }

  create(): void {
    this.run = this.game.registry.get('run') as Run;
    const choices = this.run.beginDraft();
    const { width, height } = this.scale;

    this.add.rectangle(width / 2, height / 2, width, height, 0x16162a).setDepth(0);
    this.add
      .text(width / 2, 120, 'ENCOUNTER CLEARED', { ...DISPLAY, fontSize: '44px', color: '#9ccc65' })
      .setOrigin(0.5)
      .setDepth(1);
    this.add
      .text(
        width / 2,
        200,
        `Pick a card to add to your deck.  ${zoneName(this.run.battleEncounter.zone)} · Battle ${this.run.battlesFought + 1}/${this.run.encounters.length} done.`,
        { ...MONO, fontSize: '18px', color: '#eceff1', wordWrap: { width: width - 40 } },
      )
      .setOrigin(0.5)
      .setDepth(1);
    this.add
      .text(width / 2, 260, `Wall ${this.run.wallHp}/${WALL.maxHp} · Deck ${this.run.deck.length} · Seed ${this.run.seed}`, {
        ...MONO,
        fontSize: '15px',
        color: '#b0bec5',
      })
      .setOrigin(0.5)
      .setDepth(1);

    const cw = 200;
    const ch = 250;
    const gap = 24;
    const total = choices.length * cw + (choices.length - 1) * gap;
    let x = width / 2 - total / 2 + cw / 2;
    for (const cardId of choices) {
      const card = this.makeChoiceCard(cardId, cw, ch);
      card.setPosition(x, 620);
      this.add.existing(card);
      x += cw + gap;
    }
  }

  private makeChoiceCard(cardId: string, w: number, h: number): Phaser.GameObjects.Container {
    const def = getCardDef(cardId)!;
    const isSpell = def.type === 'spell';
    const c = this.add.container(0, 0).setDepth(2);
    const frame = this.add.rectangle(0, 0, w, h, 0x5d4037);
    const face = this.add
      .image(0, 0, spriteKey(isSpell ? 'card_face_spell' : 'card_face_animal'))
      .setDisplaySize(w - 8, h - 8);
    const costBg = this.add.circle(-w / 2 + 24, -h / 2 + 24, 19, 0xffd700);
    const costT = this.add
      .text(-w / 2 + 24, -h / 2 + 24, String(def.cost), { ...MONO, fontSize: '19px', color: '#3e2723', fontStyle: 'bold' })
      .setOrigin(0.5);
    const icon = this.add.image(0, -52, spriteKey(cardId)).setScale(0.8);
    const name = this.add
      .text(0, 62, def.name, { ...MONO, fontSize: '18px', color: isSpell ? '#ffffff' : '#3e2723', fontStyle: 'bold' })
      .setOrigin(0.5);
    const role = this.add
      .text(0, 94, isSpell ? 'spell' : (def as { role?: string }).role ?? '', {
        ...MONO,
        fontSize: '16px',
        color: isSpell ? '#e1bee7' : '#77655a',
      })
      .setOrigin(0.5);
    c.add([frame, face, costBg, costT, icon, name, role]);
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerdown', () => {
      this.run.pickAdd(cardId);
      this.scene.start('Map');
    });
    return c;
  }
}