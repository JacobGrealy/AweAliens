import Phaser from 'phaser';
import { Run } from '../core/run';
import { getCardDef } from '../config/registry';
import { WALL } from '../config/constants';
import { SPRITE_IDS, spriteKey } from '../ui/icons';
import { zoneName } from '../config/zones';

const MONO = { fontFamily: 'monospace' } as const;
const DISPLAY = { fontFamily: '"LuckiestGuy", monospace' } as const;

/**
 * DraftScene — between encounters: pick 1 of 3 cards to ADD to the deck,
 * or thin the deck by removing one copy (GDD §3.5).
 */
export class DraftScene extends Phaser.Scene {
  private run!: Run;
  private thinMode = false;
  private thinContainer!: Phaser.GameObjects.Container;
  private thinBtnLabel!: Phaser.GameObjects.Text;

  constructor() {
    super('Draft');
  }

  preload(): void {
    for (const id of SPRITE_IDS) {
      if (!this.textures.exists(spriteKey(id))) this.load.image(spriteKey(id), `sprites/${id}.png`);
    }
  }

  create(): void {
    this.thinMode = false;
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
        `Pick a card to add — or thin your deck.  ${zoneName(this.run.currentEncounter.zone)} · Encounter ${this.run.encounterIndex + 1}/${this.run.encounters.length} done.`,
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

    const btn = this.makeButton(width / 2, 950, 340, 48, 'THIN YOUR DECK (remove 1)', () => this.toggleThin());
    this.thinBtnLabel = btn.list[1] as Phaser.GameObjects.Text;
    this.add.existing(btn);

    this.thinContainer = this.add.container(0, 0).setDepth(10);
  }

  private makeChoiceCard(cardId: string, w: number, h: number): Phaser.GameObjects.Container {
    const def = getCardDef(cardId)!;
    const isSpell = def.type === 'spell';
    const c = this.add.container(0, 0).setDepth(2);
    const frame = this.add.rectangle(0, 0, w, h, 0x5d4037);
    const bg = this.add.rectangle(0, 0, w - 8, h - 8, isSpell ? 0x7e57c2 : 0xf5f0e1);
    const costBg = this.add.circle(-w / 2 + 24, -h / 2 + 24, 19, 0xffd700);
    const costT = this.add
      .text(-w / 2 + 24, -h / 2 + 24, String(def.cost), { ...MONO, fontSize: '19px', color: '#3e2723', fontStyle: 'bold' })
      .setOrigin(0.5);
    const icon = this.add.image(0, -52, spriteKey(cardId)).setScale(1.6);
    const name = this.add
      .text(0, 62, def.name, { ...MONO, fontSize: '18px', color: isSpell ? '#ffffff' : '#3e2723', fontStyle: 'bold' })
      .setOrigin(0.5);
    const role = this.add
      .text(0, 94, isSpell ? 'spell' : (def as { role?: string }).role ?? '', {
        ...MONO,
        fontSize: '13px',
        color: isSpell ? '#e1bee7' : '#77655a',
      })
      .setOrigin(0.5);
    c.add([frame, bg, costBg, costT, icon, name, role]);
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.06));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerdown', () => {
      this.run.pickAdd(cardId);
      this.scene.start('Battle');
    });
    return c;
  }

  private toggleThin(): void {
    this.thinMode = !this.thinMode;
    this.thinBtnLabel.setText(this.thinMode ? 'CANCEL THINNING' : 'THIN YOUR DECK (remove 1)');
    this.thinContainer.removeAll(true);
    if (!this.thinMode) return;

    const { width } = this.scale;
    const cw = 84;
    const ch = 104;
    const gap = 10;
    const perRow = 5;
    this.run.deck.forEach((cardId, i) => {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const rowCount = Math.min(perRow, this.run.deck.length - row * perRow);
      const total = rowCount * cw + (rowCount - 1) * gap;
      const x = width / 2 - total / 2 + cw / 2 + col * (cw + gap);
      const y = 1120 + row * (ch + 12);
      this.thinContainer.add(this.makeThinCard(cardId, x, y));
    });
  }

  private makeThinCard(cardId: string, x: number, y: number): Phaser.GameObjects.Container {
    const def = getCardDef(cardId)!;
    const isSpell = def.type === 'spell';
    const c = this.add.container(x, y);
    const frame = this.add.rectangle(0, 0, 84, 104, 0x5d4037);
    const bg = this.add.rectangle(0, 0, 78, 98, isSpell ? 0x7e57c2 : 0xf5f0e1);
    const icon = this.add.image(0, -14, spriteKey(cardId)).setScale(0.6);
    const name = this.add
      .text(0, 32, def.name.split(' ')[0], { ...MONO, fontSize: '11px', color: isSpell ? '#ffffff' : '#3e2723' })
      .setOrigin(0.5);
    c.add([frame, bg, icon, name]);
    c.setSize(84, 104);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerover', () => c.setScale(1.08));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerdown', () => {
      this.run.pickThin(cardId);
      this.scene.start('Battle');
    });
    return c;
  }

  private makeButton(x: number, y: number, w: number, h: number, label: string, onClick: () => void): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, w, h, 0x455a64);
    const t = this.add.text(0, 0, label, { ...MONO, fontSize: '16px', color: '#ffffff' }).setOrigin(0.5);
    c.add([bg, t]);
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', onClick);
    return c;
  }
}