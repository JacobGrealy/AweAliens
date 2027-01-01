import Phaser from 'phaser';
import { Battle } from '../core/battle';
import { Run } from '../core/run';
import { GRID, HAND, WALL, LAYOUT } from '../config/constants';
import { runEncounters, runDraftPool, zoneName } from '../config/zones';
import { STARTER_DECK, deckToList } from '../config/deck';
import { getCardDef } from '../config/registry';
import { ANIMALS } from '../config/animals';
import { ALL_ASSET_IDS, ANIM_IDS, ANIM_BACK_IDS, WALK_IDS, spriteKey, tierSprite } from '../ui/icons';
import type { AnimalEntity, AlienEntity } from '../core/types';
import { sfx, unlockAudio } from '../audio/sfx';
import { ARTIFACTS } from '../config/artifacts';

const CARD_W = LAYOUT.cardW;
const CARD_H = LAYOUT.cardH;

const MONO = { fontFamily: 'monospace' } as const;
const DISPLAY = { fontFamily: '"AlfaSlab", monospace' } as const;

// ---- board unit presentation ----
/** Animal art sits this much higher than its cell centre, so a unit reads as
 *  standing up in its lane instead of floating in the middle of the tile. Its
 *  top is allowed to cross into the cell above (which is drawn in front of it
 *  when that unit is lower on screen — see unitDepth). */
const UNIT_LIFT = 14;
/** Animal art centre, relative to the cell centre (was -4 pre-lift). */
const UNIT_ART_Y = -4 - UNIT_LIFT;
/** Soft oval shadow blob: an in-engine radial gradient, no art pipeline. */
const SHADOW_TEX = 'spr_shadow_blob';
const SHADOW_W = 128; // gradient canvas (squashed into an oval)
const SHADOW_H = 40;
/** Depth band for board units. Depth rises with screen y inside the band, so
 *  the unit lowest on screen (nearest the back wall) draws in front of the
 *  ones behind it. The band sits above the lawn and selection overlays (0-6)
 *  and below the zoo arch (25), saucers (58), projectiles (60) and HUD (90+). */
const UNIT_DEPTH_FAR = 7; // top of the lawn
const UNIT_DEPTH_NEAR = 24; // bottom of the lawn, at the back wall

/**
 * BattleScene — renders the headless `Battle` and forwards input.
 * Phase 1 controls: click a card then click a cell to play it; click two
 * identical adjacent animals to merge; click a sky Key to collect it.
 */
export class BattleScene extends Phaser.Scene {
  private battle!: Battle;
  private run!: Run;

  private animalViews = new Map<number, Phaser.GameObjects.Container>();
  private alienViews = new Map<number, Phaser.GameObjects.Container>();
  private projViews = new Map<number, Phaser.GameObjects.Container>();
  private keyViews = new Map<number, Phaser.GameObjects.Container>();
  private handViews = new Map<number, Phaser.GameObjects.Container>();

  private selectedCardUid: number | null = null;
  private selectedAnimal: { col: number; row: number } | null = null;

  private keysText!: Phaser.GameObjects.Text;
  private hudPanel!: Phaser.GameObjects.Graphics;
  private wallHpFill!: Phaser.GameObjects.Rectangle;
  private wallHpText!: Phaser.GameObjects.Text;
  private drawFill!: Phaser.GameObjects.Rectangle;
  private drawLabel!: Phaser.GameObjects.Text;
  private deckText!: Phaser.GameObjects.Text;
  private handContainer!: Phaser.GameObjects.Container;
  private hoverGfx!: Phaser.GameObjects.Graphics;
  private selGfx!: Phaser.GameObjects.Graphics;

  private endOverlay: Phaser.GameObjects.Container | null = null;
  private acc = 0;
  private readonly STEP = 1 / 60;

  constructor() {
    super('Battle');
  }

  preload(): void {
    for (const id of ALL_ASSET_IDS) this.load.image(spriteKey(id), `sprites/${id}.png`);
    // Idle-animation sheets (optional; a missing file just logs a 404 and the
    // still sprite is used instead). Loaded as spritesheets so Phaser creates
    // the numeric frames 0..N itself.
    for (const id of ANIM_IDS) {
      this.load.spritesheet(`anim_${id}`, `sprites/anim_${id}.png`, {
        frameWidth: 128,
        frameHeight: 128,
      });
      this.load.json(`animf_${id}`, `sprites/anim_${id}.json`);
    }
    // Walk-cycle sheets (optional subset: the marching aliens). Missing files
    // just 404 and the idle anim keeps playing while the sprite slides.
    for (const id of WALK_IDS) {
      this.load.spritesheet(`anim_${id}_walk`, `sprites/anim_${id}_walk.png`, {
        frameWidth: 128,
        frameHeight: 128,
      });
      this.load.json(`animf_${id}_walk`, `sprites/anim_${id}_walk.json`);
    }
    // Back-facing idle sheets for the lawn units (optional subset).
    for (const id of ANIM_BACK_IDS) {
      this.load.spritesheet(`anim_${id}_back`, `sprites/anim_${id}_back.png`, {
        frameWidth: 128,
        frameHeight: 128,
      });
      this.load.json(`animf_${id}_back`, `sprites/anim_${id}_back.json`);
    }
    // Capture-attack sheets (optional subset: the marching aliens).
    for (const id of WALK_IDS) {
      this.load.spritesheet(`anim_${id}_catch`, `sprites/anim_${id}_catch.png`, {
        frameWidth: 128,
        frameHeight: 128,
      });
      this.load.json(`animf_${id}_catch`, `sprites/anim_${id}_catch.json`);
    }
  }

  /** Build idle animations from sprite sheets written by the clip post-pass.
   *  Missing sheets are skipped; the still sprite is used instead. */
  private buildAnims(): void {
    for (const id of ANIM_IDS) {
      const tex = `anim_${id}`;
      if (!this.textures.exists(tex)) continue;
      // The sheet grid is padded to a full 16x8 (128 slots) but only the
      // manifest's frames carry art; playing the padding slots would flash
      // blank frames once per loop. Clamp to the manifest count.
      let count = this.textures.get(tex).frameTotal;
      const jsonKey = `animf_${id}`;
      if (this.cache.json.exists(jsonKey)) {
        const meta = this.cache.json.get(jsonKey) as { frames: unknown[] };
        count = Math.min(count, meta.frames.length);
      }
      const key = `idle_${id}`;
      if (!this.anims.exists(key)) {
        this.anims.create({
          key,
          frames: this.anims.generateFrameNumbers(tex, { start: 0, end: count - 1 }),
          frameRate: 24,
          repeat: -1,
        });
      }
    }
    // Walk cycles for the marching aliens; same clamp-to-manifest rule.
    for (const id of WALK_IDS) {
      const tex = `anim_${id}_walk`;
      if (!this.textures.exists(tex)) continue;
      let count = this.textures.get(tex).frameTotal;
      const jsonKey = `animf_${id}_walk`;
      if (this.cache.json.exists(jsonKey)) {
        const meta = this.cache.json.get(jsonKey) as { frames: unknown[] };
        count = Math.min(count, meta.frames.length);
      }
      const key = `walk_${id}`;
      if (!this.anims.exists(key)) {
        this.anims.create({
          key,
          frames: this.anims.generateFrameNumbers(tex, { start: 0, end: count - 1 }),
          frameRate: 24,
          repeat: -1,
        });
      }
    }
    // Back-facing idles for the lawn units (they face the incoming aliens);
    // same clamp-to-manifest rule.
    for (const id of ANIM_BACK_IDS) {
      const tex = `anim_${id}_back`;
      if (!this.textures.exists(tex)) continue;
      let count = this.textures.get(tex).frameTotal;
      const jsonKey = `animf_${id}_back`;
      if (this.cache.json.exists(jsonKey)) {
        const meta = this.cache.json.get(jsonKey) as { frames: unknown[] };
        count = Math.min(count, meta.frames.length);
      }
      const key = `idleback_${id}`;
      if (!this.anims.exists(key)) {
        this.anims.create({
          key,
          frames: this.anims.generateFrameNumbers(tex, { start: 0, end: count - 1 }),
          frameRate: 24,
          repeat: -1,
        });
      }
    }
    // Capture-attack cycles for the marching aliens (they try to catch the
    // animals, not eat them); same clamp-to-manifest rule.
    for (const id of WALK_IDS) {
      const tex = `anim_${id}_catch`;
      if (!this.textures.exists(tex)) continue;
      let count = this.textures.get(tex).frameTotal;
      const jsonKey = `animf_${id}_catch`;
      if (this.cache.json.exists(jsonKey)) {
        const meta = this.cache.json.get(jsonKey) as { frames: unknown[] };
        count = Math.min(count, meta.frames.length);
      }
      const key = `catch_${id}`;
      if (!this.anims.exists(key)) {
        this.anims.create({
          key,
          frames: this.anims.generateFrameNumbers(tex, { start: 0, end: count - 1 }),
          frameRate: 24,
          repeat: -1,
        });
      }
    }
  }

  create(): void {
    this.acc = 0;
    this.selectedCardUid = null;
    this.selectedAnimal = null;
    this.endOverlay = null;
    this.animalViews.clear();
    this.alienViews.clear();
    this.projViews.clear();
    this.keyViews.clear();
    this.handViews.clear();
    this.buildAnims();
    this.buildShadowTexture();
    this.input.on('pointerdown', () => unlockAudio());

    let run = this.game.registry.get('run') as Run | undefined;
    if (!run || run.status !== 'playing') {
      run = new Run(
        runEncounters(),
        deckToList(STARTER_DECK),
        Math.floor(Math.random() * 0xffffffff),
        runDraftPool(),
      );
      this.game.registry.set('run', run);
    }
    this.run = run;
    this.battle = run.createBattle();

    this.buildBackground();
    this.buildHUD();
    // TEST ONLY: tapping the moon instantly wins the battle.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(p.x, p.y, this.scale.width - 46, 92) < 70) this.debugWin();
    });
    this.hoverGfx = this.add.graphics().setDepth(5);
    this.selGfx = this.add.graphics().setDepth(6);
    this.handContainer = this.add.container(0, 0).setDepth(110);

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.keyboard?.on('keydown-R', () => this.newRun());

    if (this.run.battleEncounter.intro) {
      this.float(this.run.battleEncounter.intro, this.scale.width / 2, 300, 0xffffff, 22, 2200);
    }
  }

  update(_time: number, delta: number): void {
    if (this.battle.status === 'playing') {
      this.acc += Math.min(delta / 1000, 0.25);
      while (this.acc >= this.STEP) {
        this.battle.tick(this.STEP);
        this.acc -= this.STEP;
      }
    }
    this.drainEffects();
    this.syncAll();
  }

  // ------------------------------------------------------------- geometry
  /** Bottom edge of the lawn (the Back Wall line). Aliens march down toward it. */
  private lawnBottom(): number {
    return LAYOUT.lawnY + GRID.cols * LAYOUT.cellH;
  }

  // Portrait: grid rows map across x (lanes), grid cols map down y (march depth).
  private cellToXY(col: number, row: number): { x: number; y: number } {
    return {
      x: LAYOUT.lawnX + row * LAYOUT.cellW + LAYOUT.cellW / 2,
      y: this.lawnBottom() - (col + 0.5) * LAYOUT.cellH,
    };
  }

  private xyToCell(x: number, y: number): { col: number; row: number } | null {
    const row = Math.floor((x - LAYOUT.lawnX) / LAYOUT.cellW);
    const col = Math.floor((this.lawnBottom() - y) / LAYOUT.cellH);
    if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
    return { col, row };
  }

  private alienXY(al: AlienEntity): { x: number; y: number } {
    return {
      x: LAYOUT.lawnX + al.row * LAYOUT.cellW + LAYOUT.cellW / 2,
      y: this.lawnBottom() - (al.x + 0.5) * LAYOUT.cellH,
    };
  }

  // ------------------------------------------------------------- build UI
  private buildBackground(): void {
    const W = this.scale.width;
    const { lawnX, lawnY, cellW, cellH } = LAYOUT;
    const bottom = this.lawnBottom();
    let seed = 1337;
    const rnd = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // ---- rendered night-sky horizon strip (ComfyUI bg_battle_sky) ----
    this.add
      .image(0, 0, spriteKey('bg_battle_sky'))
      .setOrigin(0, 0)
      .setDisplaySize(W, 256)
      .setDepth(-3);

    // ---- slow night-mist drift ----
    const mist = (x: number, y: number, s: number, a: number, dur: number): void => {
      const mc = this.add.container(x, y).setDepth(-1);
      const mg = this.add.graphics();
      mg.fillStyle(0xb2dfdb, a);
      mg.fillEllipse(0, 0, 150 * s, 22 * s);
      mc.add(mg);
      this.tweens.add({ targets: mc, x: x + 160, duration: dur, repeat: -1, yoyo: true, ease: 'Sine.inOut' });
    };
    mist(140, 46, 1, 0.06, 30000);
    mist(430, 70, 0.8, 0.05, 38000);

    // ---- lawn: mowed lane stripes + per-cell jitter + scatter ----
    const g = this.add.graphics().setDepth(0);
    const laneW = cellW;
    const lawnW = GRID.rows * laneW;
    const lawnH = GRID.cols * cellH;
    // ---- checkered lawn: every grid slot reads as a mowed tile ----
    for (let col = 0; col < GRID.cols; col++) {
      for (let row = 0; row < GRID.rows; row++) {
        const x = lawnX + row * laneW;
        const y = bottom - (col + 1) * cellH;
        g.fillStyle((col + row) % 2 === 0 ? 0x35a077 : 0x256f52, 1);
        g.fillRect(x, y, laneW, cellH);
        g.fillGradientStyle(0xb2dfdb, 0xb2dfdb, 0x062824, 0x062824, 0.05, 0.05, 0.08, 0.08);
        g.fillRect(x, y, laneW, cellH);
      }
    }
    // slot seams so the grid reads clearly
    g.lineStyle(2, 0x64ffda, 0.1);
    for (let col = 0; col <= GRID.cols; col++) {
      const y = bottom - col * cellH;
      g.lineBetween(lawnX, y, lawnX + lawnW, y);
    }
    for (let row = 0; row <= GRID.rows; row++) {
      const x = lawnX + row * laneW;
      g.lineBetween(x, lawnY, x, bottom);
    }
    // organic sun/moisture patches (ellipses, not rectangles)
    for (let i = 0; i < 26; i++) {
      const px = lawnX + rnd() * lawnW;
      const py = lawnY + rnd() * lawnH;
      g.fillStyle(rnd() > 0.5 ? 0xffffff : 0x1b5e20, 0.03);
      g.fillEllipse(px, py, 60 + rnd() * 80, 30 + rnd() * 40);
    }
    for (let i = 0; i < 300; i++) {
      const x = lawnX + rnd() * lawnW;
      const y = lawnY + rnd() * lawnH;
      const t = rnd();
      if (t < 0.55) {
        g.fillStyle(0x14453c, 0.12);
        g.fillRect(x, y, 2, 4);
      } else if (t < 0.78) {
        g.fillStyle(0xb2dfdb, 0.5);
        g.fillCircle(x, y, 1.5);
      } else if (0.92 > t) {
        g.lineStyle(2, 0x3fa083, 0.75);
        g.lineBetween(x, y, x - 3, y - 6);
        g.lineBetween(x, y, x, y - 8);
        g.lineBetween(x, y, x + 3, y - 6);
      } else {
        g.fillStyle(rnd() > 0.5 ? 0xff8a3d : 0xf6e7c1, 0.9);
        g.fillCircle(x, y, 3);
        g.fillStyle(0xffffff, 0.85);
        g.fillCircle(x, y, 1.2);
      }
    }
    g.lineStyle(4, 0x062824, 0.6);
    g.strokeRect(lawnX, lawnY, lawnW, lawnH);
    g.fillStyle(0x000000, 0.25);
    g.fillRect(lawnX, lawnY, lawnW, 24);

    // ---- side scenery margins (outside the playfield) ----
    const sc = this.add.graphics().setDepth(2);
    const pine = (x: number, y: number, s: number): void => {
      sc.fillStyle(0x05201d, 1);
      sc.fillRect(x - 2 * s, y - 8 * s, 4 * s, 10 * s);
      sc.fillTriangle(x - 12 * s, y - 6 * s, x + 12 * s, y - 6 * s, x, y - 26 * s);
      sc.fillTriangle(x - 9 * s, y - 16 * s, x + 9 * s, y - 16 * s, x, y - 34 * s);
    };
    const rock = (x: number, y: number, s: number): void => {
      sc.fillStyle(0x0a3a36, 1);
      sc.fillEllipse(x, y, 30 * s, 16 * s);
    };
    const crystal = (x: number, y: number, s: number): void => {
      sc.fillStyle(0x64ffda, 0.45);
      sc.fillTriangle(x - 5 * s, y, x + 5 * s, y, x, y - 16 * s);
    };
    for (let y = 250; y < 1180; y += 160) {
      pine(26, y, 1.0);
      rock(46, y + 70, 1.0);
      crystal(20, y + 120, 1.0);
      pine(694, y + 80, 0.9);
      rock(676, y + 150, 0.9);
      crystal(700, y + 40, 0.8);
    }

    // ---- visitor parking lot: the aliens' landing ground (where the apron was) ----
    const lotTop = lawnY - 40;
    const lotH = 130;
    const lotW = GRID.rows * cellW;
    const lot = this.add.graphics().setDepth(0);
    lot.fillStyle(0x2b2f36, 1);
    lot.fillRect(lawnX, lotTop, lotW, lotH);
    lot.fillStyle(0x22262c, 1);
    lot.fillRect(lawnX, lotTop, lotW, 8);
    // stall dividers aligned to the grid lanes: one parking space per lane
    lot.lineStyle(3, 0xd7ccc8, 0.4);
    for (let i = 0; i <= GRID.rows; i++) {
      const sx = lawnX + i * cellW;
      lot.lineBetween(sx, lotTop + 6, sx, lotTop + lotH - 6);
    }
    lot.lineBetween(lawnX, lotTop + lotH - 6, lawnX + lotW, lotTop + lotH - 6);
    // yellow wheel stops at the back of each stall
    for (let i = 0; i < GRID.rows; i++) {
      const cxp = lawnX + i * cellW + cellW / 2;
      lot.fillStyle(0x1b1b1b, 0.6);
      lot.fillRoundedRect(cxp - cellW * 0.28, lotTop + 13, cellW * 0.56, 7, 3);
      lot.fillStyle(0xfbc02d, 1);
      lot.fillRoundedRect(cxp - cellW * 0.28, lotTop + 10, cellW * 0.56, 7, 3);
    }

    // ---- zoo entrance arch at the lot/field boundary (aliens walk under it) ----
    const archY = lotTop + lotH - 15;
    const arch = this.add.graphics().setDepth(25);
    const colH = 124; // ~2x the original stub, extending downward only
    const colL = lawnX - 13;
    const colR = lawnX + lotW - 13;
    arch.fillStyle(0x4e342e, 1);
    arch.fillRect(colL, archY, 26, colH);
    arch.fillRect(colR, archY, 26, colH);
    arch.fillStyle(0x6d4c41, 1);
    arch.fillRect(colL, archY, 26, 8);
    arch.fillRect(colR, archY, 26, 8);
    arch.fillStyle(0x4e342e, 1);
    arch.fillRoundedRect(24, archY, W - 48, 18, 8);
    arch.fillStyle(0xf6e7c1, 1);
    arch.fillRoundedRect(W / 2 - 96, archY - 12, 192, 36, 8);
    arch.lineStyle(3, 0x1b1b1b, 0.9);
    arch.strokeRoundedRect(W / 2 - 96, archY - 12, 192, 36, 8);
    this.add
      .text(W / 2, archY + 6, 'AWÉ ZOO', { fontFamily: '"AlfaSlab", monospace', fontSize: '24px', color: '#b3541e' })
      .setOrigin(0.5)
      .setDepth(26);

    // Back Wall — a rickety zoo fence across the bottom edge.
    const wallH = 36;
    const wallW = GRID.rows * cellW;
    const cx = this.scale.width / 2;
    this.add.rectangle(cx, bottom + wallH / 2, wallW, wallH, 0x263238).setDepth(90);
    const wg = this.add.graphics().setDepth(91);
    wg.lineStyle(3, 0x90a4ae, 1);
    for (let i = 0; i <= GRID.rows * 2; i++) {
      const x = lawnX + (i * wallW) / (GRID.rows * 2);
      wg.lineBetween(x, bottom, x, bottom + wallH);
    }

    // Wall HP bar (horizontal, over the fence).
    const barW = wallW - 20;
    this.add.rectangle(cx, bottom + wallH / 2, barW, 18, 0x263238).setDepth(92);
    this.wallHpFill = this.add
      .rectangle(cx - barW / 2, bottom + wallH / 2, barW, 18, 0x4caf50)
      .setOrigin(0, 0.5)
      .setDepth(93);
    this.wallHpText = this.add
      .text(cx, bottom + wallH / 2, `${WALL.maxHp}`, { ...MONO, fontSize: '16px', color: '#ffffff', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(94);
  }

  private buildHUD(): void {
    // Wooden hand tray so the bottom of the screen reads as a surface, not void.
    const tray = this.add.graphics().setDepth(5);
    tray.fillStyle(0x241a14, 0.97);
    tray.fillRoundedRect(0, 1236, this.scale.width, this.scale.height - 1236, { tl: 26, tr: 26, bl: 0, br: 0 });
    tray.fillStyle(0xf6e7c1, 0.95);
    tray.fillRoundedRect(0, 1236, this.scale.width, 16, { tl: 16, tr: 16, bl: 0, br: 0 });
    tray.fillStyle(0xff8a3d, 0.8);
    tray.fillRect(0, 1252, this.scale.width, 3);

    this.hudPanel = this.add.graphics().setDepth(99);
    this.keysText = this.add
      .text(LAYOUT.hudX + 44, 14, '0', { ...DISPLAY, fontSize: '30px', color: '#b3541e' })
      .setOrigin(0, 0)
      .setDepth(100);
    this.add.image(LAYOUT.hudX + 24, 32, spriteKey('icon_key')).setScale(40 / 128).setDepth(100);

    // Draw pacer + deck/discard strip (just above the hand).
    const stripY = this.scale.height - 26;
    this.add.text(LAYOUT.lawnX, stripY, 'NEXT DRAW', { ...MONO, fontSize: '12px', color: '#eceff1' })
      .setOrigin(0, 0.5)
      .setDepth(100);
    this.add.rectangle(LAYOUT.lawnX + 130, stripY, 150, 12, 0x1b2631).setDepth(100);
    this.drawFill = this.add
      .rectangle(LAYOUT.lawnX + 55, stripY, 150, 12, 0x64ffda)
      .setOrigin(0, 0.5)
      .setDepth(101);
    this.drawLabel = this.add
      .text(LAYOUT.lawnX + 215, stripY, '', { ...MONO, fontSize: '11px', color: '#d7ccc8' })
      .setOrigin(0, 0.5)
      .setDepth(100);
    this.deckText = this.add
      .text(this.scale.width - 16, stripY, '', { ...MONO, fontSize: '13px', color: '#f6e7c1' })
      .setOrigin(1, 0.5)
      .setDepth(100);
  }

  // ------------------------------------------------------------- input
  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.endOverlay || this.battle.status !== 'playing') return;
    const { x, y } = pointer;

    const hit = this.hitHandCard(x, y);
    if (hit !== null) {
      // Tap selects; re-tap deselects.
      this.selectedAnimal = null;
      this.selectedCardUid = this.selectedCardUid === hit ? null : hit;
      this.syncHand();
      this.updateSelectionVisuals();
      return;
    }

    const cell = this.xyToCell(x, y);
    if (cell) {
      this.handleCellClick(cell.col, cell.row);
      return;
    }

    this.selectedCardUid = null;
    this.selectedAnimal = null;
    this.updateSelectionVisuals();
  }

  private handleCellClick(col: number, row: number): void {
    if (this.selectedCardUid !== null) {
      const uid = this.selectedCardUid;
      const check = this.battle.canPlayAt(uid, col, row);
      if (check.ok) {
        this.battle.playAt(uid, col, row);
        this.selectedCardUid = null;
      } else {
        const p = this.cellToXY(col, row);
        this.float(check.reason ?? 'Invalid', p.x, p.y - 30, 0xff5252, 16);
      }
      this.updateSelectionVisuals();
      return;
    }

    if (this.battle.tryCollectKeyAt(col, row)) {
      this.updateSelectionVisuals();
      return;
    }

    const animal = this.battle.getAnimalAt(col, row);
    if (animal) {
      const s = this.selectedAnimal;
      if (s) {
        if (this.battle.canMergeAt(s.col, s.row, col, row)) {
          this.battle.mergeAt(s.col, s.row, col, row);
          this.selectedAnimal = null;
        } else if (this.battle.canMergeAt(col, row, s.col, s.row)) {
          this.battle.mergeAt(col, row, s.col, s.row);
          this.selectedAnimal = null;
        } else {
          this.selectedAnimal = { col, row };
        }
      } else {
        this.selectedAnimal = { col, row };
      }
    } else {
      this.selectedAnimal = null;
    }
    this.updateSelectionVisuals();
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    this.hoverGfx.clear();
    if (this.endOverlay || this.battle.status !== 'playing') return;
    if (this.selectedCardUid === null) return;
    const cell = this.xyToCell(pointer.x, pointer.y);
    if (!cell) return;
    const ok = this.battle.canPlayAt(this.selectedCardUid, cell.col, cell.row).ok;
    const p = this.cellToXY(cell.col, cell.row);
    this.hoverGfx.fillStyle(ok ? 0x00e676 : 0xff1744, 0.28);
    this.hoverGfx.fillRect(p.x - LAYOUT.cellW / 2, p.y - LAYOUT.cellH / 2, LAYOUT.cellW, LAYOUT.cellH);
  }

  private hitHandCard(x: number, y: number): number | null {
    for (const [uid, view] of this.handViews) {
      if (Math.abs(x - view.x) <= CARD_W / 2 + 4 && Math.abs(y - view.y) <= CARD_H / 2 + 6) {
        return uid;
      }
    }
    return null;
  }

  private updateSelectionVisuals(): void {
    this.hoverGfx.clear();
    for (const [uid, view] of this.handViews) {
      const selected = uid === this.selectedCardUid;
      const border = view.getData('border') as Phaser.GameObjects.Graphics | undefined;
      if (border) border.setVisible(selected);
    }

    this.selGfx.clear();
    if (this.selectedAnimal) {
      const { col, row } = this.selectedAnimal;
      const p = this.cellToXY(col, row);
      this.selGfx.lineStyle(4, 0xffff00, 1);
      this.selGfx.strokeRect(p.x - LAYOUT.cellW / 2 + 3, p.y - LAYOUT.cellH / 2 + 3, LAYOUT.cellW - 6, LAYOUT.cellH - 6);
      const neighbors = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dc, dr] of neighbors) {
        if (this.battle.canMergeAt(col, row, col + dc, row + dr)) {
          const np = this.cellToXY(col + dc, row + dr);
          this.selGfx.lineStyle(3, 0x00e5ff, 0.95);
          this.selGfx.strokeRect(np.x - LAYOUT.cellW / 2 + 6, np.y - LAYOUT.cellH / 2 + 6, LAYOUT.cellW - 12, LAYOUT.cellH - 12);
        }
      }
    }
  }

  // ------------------------------------------------------------- effects
  /** TEST ONLY: force-win the current battle (wired to the moon tap). */
  private debugWin(): void {
    if (this.battle.status !== 'playing') return;
    this.battle.status = 'won';
    this.battle.events.push({ type: 'won' });
  }

  private drainEffects(): void {
    for (const ev of this.battle.drainEvents()) {
      switch (ev.type) {
        case 'keyProduced': {
          const p = this.cellToXY(ev.col, ev.row);
          this.float(`+${ev.amount}`, p.x, p.y - 44, 0xffd700, 18);
          break;
        }
        case 'keyCollected': {
          const from = this.cellToXY(ev.col, ev.row);
          this.flyKey(from.x, from.y, 60, 30, () => {
            this.keysText.setScale(1.25);
            this.tweens.add({ targets: this.keysText, scale: 1, duration: 160, ease: 'Back.easeOut' });
          });
          this.float(`+${ev.amount}`, 96, 44, 0xffd700, 18);
          sfx.key();
          break;
        }
        case 'leak': {
          this.cameras.main.shake(160, 0.012);
          const p = this.cellToXY(0, ev.row);
          this.flashCircle(p.x, p.y, 0xff1744, 56);
          this.float('LEAK!', p.x - 40, p.y, 0xff5252, 22);
          sfx.leak();
          break;
        }
        case 'merged': {
          const p = this.cellToXY(ev.col, ev.row);
          this.flashCircle(p.x, p.y, 0xffff66, 44);
          this.ringFlash(p.x, p.y, 0xffff66, 30);
          this.sparks(p.x, p.y, 0xfff59d, 10);
          const surv = this.battle.animals.find((a) => a.col === ev.col && a.row === ev.row);
          if (surv) {
            const v = this.animalViews.get(surv.id);
            if (v) this.punch(v);
          }
          this.float(`T${ev.tier}!`, p.x, p.y - 40, 0xffff66, 24);
          sfx.merge();
          break;
        }
        case 'trapdoor': {
          const p = this.cellToXY(ev.col, ev.row);
          this.flashCircle(p.x, p.y + 14, 0x6d4c41, 48);
          this.ringFlash(p.x, p.y + 14, 0x8d6e63, 36);
          this.sparks(p.x, p.y + 10, 0xa1887f, 10);
          this.puff(p.x, p.y + 16, 0x8d6e63, 10, 26);
          sfx.boom();
          break;
        }
        case 'melee': {
          const p = this.cellToXY(ev.col, ev.row);
          const owner = this.battle.animals.find((x) => x.col === ev.col && x.row === ev.row);
          const v = owner ? this.animalViews.get(owner.id) : undefined;
          if (v) {
            // Lunge the rig (not the view — syncAnimals repositions views
            // every frame; animateRigs never touches rig.x).
            const rig = v.getData('rig') as Phaser.GameObjects.Container;
            this.tweens.add({ targets: rig, x: 16, duration: 70, yoyo: true, ease: 'Quad.out' });
          }
          const av = this.alienViews.get(ev.targetId);
          const sp = av ? { x: av.x - 20, y: av.y - 6 } : { x: p.x + 56, y: p.y - 8 };
          this.sparks(sp.x, sp.y, 0xffffff, 6);
          sfx.pop();
          break;
        }
        case 'gas': {
          const p = this.cellToXY(ev.col, ev.row);
          this.flashCircle(p.x, p.y, 0xab47bc, LAYOUT.cellW * (ev.radius + 0.5));
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            this.puff(p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 20, 0xba68c8, 3, 20);
          }
          sfx.gas();
          break;
        }
        case 'cardPlayed':
          sfx.ui();
          break;
        case 'animalPlaced':
          sfx.place();
          break;
        case 'alienDied':
        case 'animalDied':
          sfx.pop();
          break;
        case 'won': {
          sfx.won();
          this.run.keys += this.battle.keys; // bank leftover Keys for shops
          if (this.run.pendingNodeType === 'elite') {
            this.run.keys += 25; // elite bounty
            const unowned = ARTIFACTS.filter((a) => !this.run.artifacts.includes(a.id));
            if (unowned.length) {
              const a = unowned[Math.floor(Math.random() * unowned.length)];
              this.run.addArtifact(a.id);
              this.float(`ARTIFACT: ${a.name}`, this.scale.width / 2, 500, 0xffd700, 26, 2200);
            }
          }
          const needsDraft = this.run.recordWin(this.battle.wallHp);
          if (needsDraft) {
            this.scene.start('Draft');
          } else {
            this.showRunEnd(true);
          }
          break;
        }
        case 'lost':
          sfx.lost();
          this.run.recordLose();
          this.showRunEnd(false);
          break;
      }
    }
  }

  private float(text: string, x: number, y: number, color = 0xffffff, size = 18, life = 900): void {
    const hex = `#${color.toString(16).padStart(6, '0')}`;
    const t = this.add
      .text(x, y, text, { ...DISPLAY, fontSize: `${size}px`, color: hex, wordWrap: { width: 660 } })
      .setOrigin(0.5)
      .setDepth(150);
    this.tweens.add({
      targets: t,
      y: y - 46,
      alpha: 0,
      duration: life,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  private flashCircle(x: number, y: number, color: number, radius: number): void {
    const c = this.add.circle(x, y, radius, color, 0.5).setDepth(80);
    this.tweens.add({ targets: c, alpha: 0, scale: 1.5, duration: 420, onComplete: () => c.destroy() });
  }

  private ringFlash(x: number, y: number, color: number, radius: number): void {
    const r = this.add.circle(x, y, radius, 0x000000, 0).setDepth(81);
    r.setStrokeStyle(4, color, 0.9);
    this.tweens.add({
      targets: r,
      scale: 1.8,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeOut',
      onComplete: () => r.destroy(),
    });
  }

  private puff(x: number, y: number, color: number, n: number, spread = 26): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * spread;
      const c = this.add
        .circle(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, 3 + Math.random() * 4, color, 0.5)
        .setDepth(79);
      this.tweens.add({
        targets: c,
        x: c.x + Math.cos(a) * 14,
        y: c.y - 18 - Math.random() * 10,
        alpha: 0,
        scale: 1.6,
        duration: 420 + Math.random() * 200,
        ease: 'Cubic.easeOut',
        onComplete: () => c.destroy(),
      });
    }
  }

  private sparks(x: number, y: number, color: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 50;
      const c = this.add.circle(x, y, 2 + Math.random() * 2, color, 0.95).setDepth(82);
      this.tweens.add({
        targets: c,
        x: x + Math.cos(a) * sp,
        y: y + Math.sin(a) * sp,
        alpha: 0,
        duration: 300 + Math.random() * 160,
        ease: 'Cubic.easeOut',
        onComplete: () => c.destroy(),
      });
    }
  }

  private flyKey(x: number, y: number, toX: number, toY: number, onDone: () => void): void {
    const k = this.add.container(x, y).setDepth(160);
    const g = this.add.graphics();
    g.fillStyle(0xffd700, 1);
    g.fillCircle(0, -6, 6);
    g.fillRect(-2, -2, 4, 14);
    g.fillRect(-2, 8, 8, 3);
    k.add(g);
    this.tweens.add({
      targets: k,
      x: toX,
      y: toY,
      scale: 0.6,
      duration: 450,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        k.destroy();
        onDone();
      },
    });
  }

  private showRunEnd(won: boolean): void {
    if (this.endOverlay) return;
    const { width, height } = this.scale;
    const c = this.add.container(0, 0).setDepth(200);
    const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.66);
    const title = this.add
      .text(width / 2, height / 2 - 50, won ? 'RUN CLEARED!' : 'THE GLEEP GOT IN!', {
        ...DISPLAY,
        fontSize: '52px',
        color: won ? '#9ccc65' : '#ff5252',
      })
      .setOrigin(0.5);
    const sub = this.add
      .text(
        width / 2,
        height / 2 + 24,
        won ? 'Zone complete — your deck survived the gauntlet.' : 'Your Back Wall fell. The run is over.',
        { ...MONO, fontSize: '20px', color: '#ffffff' },
      )
      .setOrigin(0.5);
    const again = this.add
      .text(width / 2, height / 2 + 78, 'Click for a new run  (or press R)', {
        ...MONO,
        fontSize: '22px',
        color: '#ffd700',
      })
      .setOrigin(0.5);
    c.add([bg, title, sub, again]);
    this.tweens.add({ targets: again, alpha: 0.35, yoyo: true, repeat: -1, duration: 600 });
    this.endOverlay = c;
    this.time.delayedCall(400, () => {
      this.input.once('pointerdown', () => this.newRun());
    });
  }

  private newRun(): void {
    this.game.registry.set('run', null);
    this.scene.restart();
  }

  // ------------------------------------------------------------- sync
  private syncAll(): void {
    this.animateRigs(this.time.now);
    this.syncAnimals();
    this.syncAliens();
    this.syncProjectiles();
    this.syncKeyDrops();
    this.syncHand();
    this.updateHUD();
  }

  private syncAnimals(): void {
    const seen = new Set<number>();
    for (const a of this.battle.animals) {
      seen.add(a.id);
      let view = this.animalViews.get(a.id);
      if (!view) {
        view = this.makeAnimalView(a);
        this.animalViews.set(a.id, view);
      }
      const p = this.cellToXY(a.col, a.row);
      view.setPosition(p.x, p.y);
      view.setDepth(this.unitDepth(p.y));
      this.updateAnimalView(view, a);
    }
    for (const [id, view] of this.animalViews) {
      if (!seen.has(id)) {
        this.popRemove(view);
        this.animalViews.delete(id);
      }
    }
  }

  /** Soft oval shadow blob used under every board unit. Drawn once per game
   *  into a canvas texture: a radial alpha gradient squashed into an ellipse,
   *  so the falloff is smooth instead of a hard flat ellipse. */
  private buildShadowTexture(): void {
    if (this.textures.exists(SHADOW_TEX)) return;
    const tex = this.textures.createCanvas(SHADOW_TEX, SHADOW_W, SHADOW_H);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, SHADOW_W, SHADOW_H);
    ctx.save();
    ctx.translate(SHADOW_W / 2, SHADOW_H / 2);
    ctx.scale(1, SHADOW_H / SHADOW_W); // squash the circle into an oval
    const r = SHADOW_W / 2;
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, 'rgba(0,0,0,0.5)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.3)');
    grad.addColorStop(0.8, 'rgba(0,0,0,0.1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    tex.refresh();
  }

  /** A shadow blob sized (w x h) and centred on (x, y). */
  private makeShadow(x: number, y: number, w: number, h: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, SHADOW_TEX).setDisplaySize(w, h);
  }

  /** Draw depth for a board unit at screen y: the lower a unit sits, the closer
   *  it is to the camera, so it paints over the units behind it. */
  private unitDepth(y: number): number {
    const span = GRID.cols * LAYOUT.cellH;
    const t = Phaser.Math.Clamp((y - LAYOUT.lawnY) / span, 0, 1);
    return UNIT_DEPTH_FAR + t * (UNIT_DEPTH_NEAR - UNIT_DEPTH_FAR);
  }

  /** Display scale that makes a unit's opaque subject fill its board cell.
   *  Measures the alpha bbox of the texture's first frame once, then caches.
   *  The bbox is measured in the frame's own pixel space (the stills are 256px
   *  and the anim frames 128px), because the returned scale multiplies that
   *  same space — measuring in a normalised box made every 256px still ~2x
   *  too large (T2/T3 units towered over the T1 clips). */
  private unitScaleCache = new Map<string, number>();
  private unitScale(texKey: string): number {
    const hit = this.unitScaleCache.get(texKey);
    if (hit !== undefined) return hit;
    let s = 0.6;
    const tex = this.textures.get(texKey);
    const frame = tex && tex.frameTotal ? tex.get(0) : undefined;
    const src = tex && frame ? tex.getSourceImage() : undefined;
    if (src && frame) {
      // Probe at up to 256px on the long side, keeping the frame's own pixels
      // proportional, so bbox x (1/probe) maps straight back to frame pixels.
      const probe = Math.min(1, 256 / Math.max(frame.cutWidth, frame.cutHeight));
      const pw = Math.max(1, Math.round(frame.cutWidth * probe));
      const ph = Math.max(1, Math.round(frame.cutHeight * probe));
      const cv = document.createElement('canvas');
      cv.width = pw;
      cv.height = ph;
      const ctx = cv.getContext('2d');
      if (ctx) {
        ctx.drawImage(
          src as CanvasImageSource,
          frame.cutX,
          frame.cutY,
          frame.cutWidth,
          frame.cutHeight,
          0,
          0,
          pw,
          ph,
        );
        const d = ctx.getImageData(0, 0, pw, ph).data;
        let minX = pw;
        let maxX = -1;
        let minY = ph;
        let maxY = -1;
        for (let y = 0; y < ph; y++) {
          for (let x = 0; x < pw; x++) {
            if (d[(y * pw + x) * 4 + 3] > 8) {
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
            }
          }
        }
        const bw = (maxX - minX + 1) / probe;
        const bh = (maxY - minY + 1) / probe;
        if (bw > 0 && bh > 0) {
          // cell is 116x110; let the subject fill ~94px tall / ~100px wide
          s = Math.min(2, Math.max(0.2, Math.min(100 / bw, 94 / bh)));
        }
      }
    }
    this.unitScaleCache.set(texKey, s);
    return s;
  }

  private makeAnimalView(a: AnimalEntity): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(20);
    // Ground shadow: sits at the bottom of the cell, just under the lifted
    // art's feet (art bottom = UNIT_ART_Y + ~47).
    const shadow = this.makeShadow(0, 38, 66, 20);
    const rig = this.add.container(0, 0);
    const sprId = tierSprite(a.cardId, a.tier);
    const animKey = `idle_${a.cardId}`;
    const backAnimKey = `idleback_${a.cardId}`;
    // Facing: lawn units face the incoming aliens (top of the board). Priority:
    // back-facing idle clip > back-facing still > front idle clip > front still.
    const backStillKey = spriteKey(`${sprId}_back`);
    const frontAnim =
      a.tier === 1 && this.anims.exists(animKey) && this.textures.exists(`anim_${a.cardId}`);
    let tex: string;
    let anim: string | undefined;
    if (a.tier === 1 && this.anims.exists(backAnimKey) && this.textures.exists(`anim_${a.cardId}_back`)) {
      tex = `anim_${a.cardId}_back`;
      anim = backAnimKey;
    } else if (this.textures.exists(backStillKey)) {
      tex = backStillKey;
    } else if (frontAnim) {
      tex = `anim_${a.cardId}`;
      anim = animKey;
    } else {
      tex = spriteKey(sprId);
    }
    const spr: Phaser.GameObjects.Image = anim
      ? this.add.sprite(0, UNIT_ART_Y, tex).play(anim)
      : this.add.image(0, UNIT_ART_Y, tex);
    spr.setScale(this.unitScale(tex));
    rig.add(spr);
    const tierLabel = this.add
      .text(40, -46 - UNIT_LIFT, '', { ...MONO, fontSize: '15px', color: '#ffff00', fontStyle: 'bold' })
      .setOrigin(0.5);
    const hpBg = this.add.rectangle(0, 56, 72, 6, 0x263238);
    const hpFill = this.add.rectangle(-36, 56, 72, 6, 0x66bb6a).setOrigin(0, 0.5);
    const warn = this.add
      .text(0, 14 - UNIT_LIFT, '', { ...MONO, fontSize: '18px', color: '#ff1744', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setVisible(false);
    // Burrowed-mine marker: Henry's hole. Rendered prop when the texture is
    // loaded, flat dark ellipse otherwise.
    const hole = this.textures.exists('spr_prop_hole')
      ? this.add
          .image(0, 10, 'spr_prop_hole')
          .setScale(this.unitScale('spr_prop_hole'))
          .setVisible(false)
      : this.add.ellipse(0, 30, 86, 26, 0x211a14, 0.95).setVisible(false);
    c.add([shadow, hole, rig, tierLabel, hpBg, hpFill, warn]);
    c.setData('rig', rig);
    c.setData('spr', spr);
    c.setData('phase', Math.random() * Math.PI * 2);
    c.setData('spawned', false);
    c.setData('shadow', shadow);
    c.setData('hole', hole);
    c.setData('hpFill', hpFill);
    c.setData('hpBg', hpBg);
    c.setData('tierLabel', tierLabel);
    c.setData('warn', warn);
    c.setData('tier', a.tier);
    this.tweens.add({
      targets: rig,
      scale: 1,
      duration: 260,
      ease: 'Back.easeOut',
      onStart: () => rig.setScale(0),
      onComplete: () => c.setData('spawned', true),
    });
    return c;
  }

  private updateAnimalView(view: Phaser.GameObjects.Container, a: AnimalEntity): void {
    // Merges keep the survivor's id, so its view persists across the tier-up;
    // swap the idle clip for the tier still the moment the tier changes.
    const shownTier = (view.getData('tier') as number | undefined) ?? a.tier;
    if (a.tier !== shownTier) this.swapTierSprite(view, a);
    // Burrowed mines (Henry) vanish into their hole: hide the unit, its bar
    // and its shadow, show the hole marker instead.
    const burrowed = !!a.burrowed;
    view.setData('burrowed', burrowed);
    const rig = view.getData('rig') as Phaser.GameObjects.Container;
    const hole = view.getData('hole') as Phaser.GameObjects.Components.Visible;
    const shadow = view.getData('shadow') as Phaser.GameObjects.Components.Visible;
    rig.setVisible(!burrowed);
    hole.setVisible(burrowed);
    shadow.setVisible(!burrowed);
    const frac = Math.max(0, a.hp / a.maxHp);
    const last = (view.getData('lastFrac') as number | undefined) ?? 1;
    if (frac < last - 0.001) {
      this.punch(view);
      this.sparks(view.x, view.y, 0xffffff, 5);
    }
    view.setData('lastFrac', frac);
    const hpFill = view.getData('hpFill') as Phaser.GameObjects.Rectangle;
    hpFill.setVisible(!burrowed);
    hpFill.scaleX = frac;
    hpFill.fillColor = frac > 0.5 ? 0x4caf50 : frac > 0.25 ? 0xffc107 : 0xef5350;
    (view.getData('hpBg') as Phaser.GameObjects.Rectangle).setVisible(!burrowed);
    const tierLabel = view.getData('tierLabel') as Phaser.GameObjects.Text;
    tierLabel.setVisible(!burrowed);
    // setText re-renders the text canvas + re-uploads its texture even when the
    // string is unchanged; per-unit per-frame calls collapse the loop fps.
    const tierStr = a.tier > 1 ? `T${a.tier}` : '';
    if (tierLabel.text !== tierStr) tierLabel.setText(tierStr);
    const warn = view.getData('warn') as Phaser.GameObjects.Text;
    const def = ANIMALS[a.cardId];
    if (def?.special === 'mine' && !burrowed) {
      // still digging: show the countdown; once under, the hole IS the indicator
      const warnStr = `${Math.max(0, Math.ceil(a.armTimer ?? 0))}`;
      if (!warn.visible) warn.setVisible(true);
      if (warn.text !== warnStr) warn.setText(warnStr);
    } else if (a.stunned && a.stunned > 0) {
      if (!warn.visible) warn.setVisible(true);
      if (warn.text !== 'zZ') warn.setText('zZ');
    } else {
      if (warn.visible) warn.setVisible(false);
    }
  }

  /** Evolve a unit in place: retire its idle clip and show the tier still.
   *  Tiers only ever go up (merge.ts), so a still Image suffices from T2 on. */
  private swapTierSprite(view: Phaser.GameObjects.Container, a: AnimalEntity): void {
    const rig = view.getData('rig') as Phaser.GameObjects.Container;
    const old = view.getData('spr') as Phaser.GameObjects.Sprite | undefined;
    if (old) {
      // Stop the clip before destroying so the AnimationManager drops it.
      const oldAnim = old.anims;
      if (oldAnim?.isPlaying) oldAnim.stop();
      old.destroy();
    }
    // Lawn units face the incoming aliens: prefer the back-facing tier still.
    const baseId = tierSprite(a.cardId, a.tier);
    const backKey = spriteKey(`${baseId}_back`);
    const texKey = this.textures.exists(backKey) ? backKey : spriteKey(baseId);
    const spr: Phaser.GameObjects.Image = this.add.image(0, UNIT_ART_Y, texKey);
    spr.setScale(this.unitScale(texKey));
    rig.add(spr);
    view.setData('spr', spr);
    view.setData('tier', a.tier);
  }

  private syncAliens(): void {
    const seen = new Set<number>();
    for (const al of this.battle.aliens) {
      seen.add(al.id);
      let view = this.alienViews.get(al.id);
      if (!view) {
        view = this.makeAlienView(al);
        this.alienViews.set(al.id, view);
        const sp = this.alienXY(al);
        this.spawnDrop(view, sp.x, sp.y, al.id);
      }
      const p = this.alienXY(al);
      view.setPosition(p.x, p.y);
      view.setDepth(this.unitDepth(p.y));
      this.updateAlienView(view, al);
    }
    for (const [id, view] of this.alienViews) {
      if (!seen.has(id)) {
        this.popRemove(view);
        this.alienViews.delete(id);
      }
    }
  }

  private makeAlienView(al: AlienEntity): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(20);
    const shadow = this.makeShadow(0, 46, 60, 18);
    const rig = this.add.container(0, 0);
    const animKey = `idle_${al.alienId}`;
    const animated = this.anims.exists(animKey) && this.textures.exists(`anim_${al.alienId}`);
    const body: Phaser.GameObjects.Image = animated
      ? this.add.sprite(0, -2, `anim_${al.alienId}`).play(animKey)
      : this.add.image(0, -2, spriteKey(al.alienId));
    body.setScale(this.unitScale(animated ? `anim_${al.alienId}` : spriteKey(al.alienId)));
    rig.add(body);
    const shieldBg = this.add.rectangle(0, 52, 72, 4, 0x263238);
    const shieldFill = this.add.rectangle(-36, 52, 72, 4, 0x90caf9).setOrigin(0, 0.5).setVisible(false);
    const hpBg = this.add.rectangle(0, 58, 72, 5, 0x263238);
    const hpFill = this.add.rectangle(-36, 58, 72, 5, 0xef5350).setOrigin(0, 0.5);
    const stun = this.add.text(0, -60, '💫', { fontSize: '18px' }).setOrigin(0.5).setVisible(false);
    c.add([shadow, rig, shieldBg, shieldFill, hpBg, hpFill, stun]);
    c.setData('rig', rig);
    c.setData('phase', Math.random() * Math.PI * 2);
    c.setData('spawned', false);
    c.setData('body', body);
    c.setData('hpFill', hpFill);
    c.setData('shieldFill', shieldFill);
    c.setData('stun', stun);
    this.tweens.add({
      targets: rig,
      scale: 1,
      duration: 260,
      ease: 'Back.easeOut',
      onStart: () => rig.setScale(0),
      onComplete: () => c.setData('spawned', true),
    });
    return c;
  }

  private updateAlienView(view: Phaser.GameObjects.Container, al: AlienEntity): void {
    const hpFill = view.getData('hpFill') as Phaser.GameObjects.Rectangle;
    const frac = Math.max(0, al.hp / al.maxHp);
    hpFill.scaleX = frac;
    const last = (view.getData('lastFrac') as number | undefined) ?? 1;
    if (frac < last - 0.001) {
      this.punch(view);
      this.sparks(view.x, view.y, 0xffffff, 5);
    }
    view.setData('lastFrac', frac);
    const lx = view.getData('lastX') as number | undefined;
    // Walk while marching, idle while planted (chomping, stunned, waiting at
    // the line). A missing walk sheet falls back to idle and slides as before.
    const bodySpr = view.getData('body') as Phaser.GameObjects.Sprite | undefined;
    if (bodySpr?.anims) {
      const moved = lx !== undefined && Math.abs(al.x - lx) > 0.0005;
      const walkKey = `walk_${al.alienId}`;
      const catchKey = `catch_${al.alienId}`;
      // Pinned on an animal's cell: play the capture cycle. Marching: walk.
      // Otherwise (or when a sheet is missing): idle.
      const want =
        al.eating > 0 && this.anims.exists(catchKey)
          ? catchKey
          : moved && this.anims.exists(walkKey)
            ? walkKey
            : `idle_${al.alienId}`;
      if (this.anims.exists(want) && bodySpr.anims.currentAnim?.key !== want) bodySpr.play(want);
    }
    if (lx !== undefined && al.x < lx && Math.random() < 0.05) this.puff(view.x, view.y + 26, 0x9e9e9e, 1, 8);
    view.setData('lastX', al.x);
    view.setData('eating', al.eating > 0);
    const shieldFill = view.getData('shieldFill') as Phaser.GameObjects.Rectangle;
    if (al.maxShield > 0) {
      shieldFill.setVisible(true);
      shieldFill.scaleX = Math.max(0, al.shield / al.maxShield);
    } else {
      shieldFill.setVisible(false);
    }
    const stun = view.getData('stun') as Phaser.GameObjects.Text;
    const stunned = al.stunned > 0;
    if (stun.visible !== stunned) stun.setVisible(stunned);
    const body = view.getData('body') as Phaser.GameObjects.Image;
    const tinted = (view.getData('tinted') as boolean | undefined) ?? false;
    if (stunned && !tinted) {
      body.setTint(0x9e9e9e);
      view.setData('tinted', true);
    } else if (!stunned && tinted) {
      body.clearTint();
      view.setData('tinted', false);
    }
  }

  // ------------------------------------------------------------- presentation
  private animateRigs(now: number): void {
    const t = now / 1000;
    for (const view of this.animalViews.values()) {
      if (!view.getData('spawned') || view.getData('punching')) continue;
      if (view.getData('burrowed')) continue; // underground: rig is hidden
      const rig = view.getData('rig') as Phaser.GameObjects.Container;
      // The idle clip IS the motion now; the procedural bob would fight it.
      // Tier-swapped units show a still Image, which has no Anim component.
      const spr = view.getData('spr') as Phaser.GameObjects.Sprite | undefined;
      if (spr?.anims?.isPlaying) {
        rig.y = 0;
        rig.scaleX = 1;
        rig.scaleY = 1;
        continue;
      }
      const ph = view.getData('phase') as number;
      const b = Math.sin(t * 2.4 + ph);
      rig.y = b * 3;
      rig.scaleX = 1 + b * 0.02;
      rig.scaleY = 1 - b * 0.02;
    }
    for (const view of this.alienViews.values()) {
      if (!view.getData('spawned') || view.getData('punching')) continue;
      const rig = view.getData('rig') as Phaser.GameObjects.Container;
      const ph = view.getData('phase') as number;
      if (view.getData('eating')) {
        // Chomp fallback: rapid vertical squash while pinned on an animal —
        // only when a capture-attack clip is not already driving the motion.
        const bodySpr = view.getData('body') as Phaser.GameObjects.Sprite | undefined;
        const playingCatch = (bodySpr?.anims?.currentAnim?.key ?? '').startsWith('catch_');
        if (!playingCatch) {
          const ch = Math.sin(t * 22 + ph);
          rig.scaleY = 1 + ch * 0.1;
          rig.scaleX = 1 - ch * 0.06;
          rig.rotation = 0;
          rig.y = 0;
        }
        continue;
      }
      const body = view.getData('body') as Phaser.GameObjects.Sprite | undefined;
      if (body?.anims?.isPlaying) {
        rig.rotation = 0;
        rig.y = 0;
        rig.scaleX = 1;
        rig.scaleY = 1;
        continue;
      }
      // march walk cycle: hop + stride sway + foot-contact squash + lean
      const hop = Math.abs(Math.cos(t * 7 + ph));
      rig.rotation = -0.05 + Math.sin(t * 7 + ph) * 0.11;
      rig.y = -hop * 4;
      rig.scaleY = 1 - (1 - hop) * 0.08;
      rig.scaleX = 1 + (1 - hop) * 0.08;
      if (hop < 0.12 && Math.random() < 0.15) this.puff(view.x, view.y + 28, 0x9e9e9e, 1, 6);
    }
  }

  private punch(view: Phaser.GameObjects.Container): void {
    const rig = view.getData('rig') as Phaser.GameObjects.Container;
    view.setData('punching', true);
    this.tweens.add({
      targets: rig,
      scaleX: 1.18,
      scaleY: 0.82,
      duration: 70,
      yoyo: true,
      onComplete: () => {
        rig.scaleX = 1;
        rig.scaleY = 1;
        view.setData('punching', false);
      },
    });
  }

  private popRemove(view: Phaser.GameObjects.Container): void {
    this.puff(view.x, view.y, 0xe0e0e0, 6, 20);
    this.tweens.add({
      targets: view,
      scale: 1.3,
      alpha: 0,
      duration: 200,
      ease: 'Cubic.easeIn',
      onComplete: () => view.destroy(),
    });
  }

  // Pulp drop-in: a saucer beams an alien down through an atomic rift,
  // the alien coalesces, then the saucer peels away.
  private spawnDrop(view: Phaser.GameObjects.Container, x: number, y: number, id: number): void {
    const padY = y; // align rift/beam with the alien's actual landing line
    const W = this.scale.width;
    const H = this.scale.height;
    const hoverY = 40;
    view.setScale(0);
    view.setAlpha(0);

    const saucer = this.add.container(0, 0).setDepth(58);
    const beam = this.add.graphics().setAlpha(0);
    beam.fillStyle(0x64ffda, 0.22);
    beam.fillPoints(
      [
        { x: -6, y: 4 },
        { x: 6, y: 4 },
        { x: 18, y: padY - hoverY },
        { x: -18, y: padY - hoverY },
      ],
      true,
    );
    saucer.add(beam);
    const body = this.add.ellipse(0, 0, 56, 16, 0xcfd8dc).setStrokeStyle(2, 0x1b1b1b);
    const dome = this.add.ellipse(0, -8, 26, 14, 0x80cbc4).setStrokeStyle(2, 0x1b1b1b);
    const l1 = this.add.circle(-16, 2, 3, 0xff8a3d);
    const l2 = this.add.circle(0, 4, 3, 0xff8a3d);
    const l3 = this.add.circle(16, 2, 3, 0xff8a3d);
    saucer.add([body, dome, l1, l2, l3]);

    // heads-up: the saucer arrives, hovers and charges the beam, THEN drops.
    const fire = (): void => {
      this.battle.landAlien(id); // release: now it can move and be hit
      this.flashCircle(x, padY, 0x64ffda, 40);
      this.ringFlash(x, padY, 0x64ffda, 26);
      this.tweens.add({ targets: beam, alpha: 1, duration: 120 });
      this.tweens.add({ targets: view, scale: 1, alpha: 1, duration: 420, ease: 'Back.easeOut' });
      this.time.delayedCall(300, () => {
        this.tweens.add({
          targets: saucer,
          y: -90,
          alpha: 0,
          duration: 450,
          ease: 'Cubic.easeIn',
          onComplete: () => saucer.destroy(),
        });
      });
    };
    const arrive = (): void => {
      this.tweens.add({ targets: saucer, y: hoverY - 6, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.time.delayedCall(2000, fire);
    };

    const roll = Math.random();
    if (roll < 0.6) {
      // common: descend from above
      saucer.setPosition(x, -70);
      this.tweens.add({ targets: saucer, y: hoverY, duration: 600, ease: 'Sine.out', onComplete: arrive });
    } else if (roll < 0.9) {
      // sometimes: slide in from a side at hover height
      const fromLeft = roll < 0.75;
      saucer.setPosition(fromLeft ? -70 : W + 70, hoverY);
      this.tweens.add({ targets: saucer, x: x, duration: 700, ease: 'Sine.out', onComplete: arrive });
    } else {
      // rare: climb the entire side of the screen, then slide into position
      const sideX = roll < 0.95 ? 36 : W - 36;
      saucer.setPosition(sideX, H + 70);
      this.tweens.add({
        targets: saucer,
        y: hoverY,
        duration: 1100,
        ease: 'Sine.in',
        onComplete: () => {
          this.tweens.add({
            targets: saucer,
            x: x,
            duration: 500,
            ease: 'Sine.out',
            onComplete: arrive,
          });
        },
      });
    }
  }

  private syncProjectiles(): void {
    const seen = new Set<number>();
    for (const p of this.battle.projectiles) {
      seen.add(p.id);
      let view = this.projViews.get(p.id);
      if (!view) {
        view = this.add.container(0, 0).setDepth(60);
        const tail = this.add.ellipse(-11, 0, 22, 7, 0x8d6e63, 0.45);
        const glow = this.add.circle(0, 0, 10, 0xffe0b2, 0.45);
        const core = this.add.circle(0, 0, 6, 0x5d4037);
        view.add([tail, glow, core]);
        this.projViews.set(p.id, view);
        // muzzle flash + shooter recoil at the firing cell
        const from = this.cellToXY(p.fromCol, p.fromRow);
        this.sparks(from.x + 18, from.y, 0xffe0b2, 4);
        const shooter = this.battle.animals.find((a) => a.col === p.fromCol && a.row === p.fromRow);
        if (shooter) {
          const sv = this.animalViews.get(shooter.id);
          if (sv) {
            const rig = sv.getData('rig') as Phaser.GameObjects.Container;
            this.tweens.add({ targets: rig, scaleX: 0.85, scaleY: 1.12, duration: 60, yoyo: true, ease: 'Quad.easeOut' });
            const spr = sv.getData('spr') as Phaser.GameObjects.Image;
            if (spr) this.tweens.add({ targets: spr, y: spr.y - 6, duration: 70, yoyo: true, ease: 'Quad.easeOut' });
          }
        }
      }
      view.setPosition(
        LAYOUT.lawnX + p.row * LAYOUT.cellW + LAYOUT.cellW / 2,
        this.lawnBottom() - (p.x + 0.5) * LAYOUT.cellH,
      );
    }
    for (const [id, view] of this.projViews) {
      if (!seen.has(id)) {
        view.destroy();
        this.projViews.delete(id);
      }
    }
  }

  private syncKeyDrops(): void {
    const seen = new Set<number>();
    for (const k of this.battle.keyDrops) {
      seen.add(k.id);
      let view = this.keyViews.get(k.id);
      if (!view) {
        view = this.add.container(0, 0).setDepth(75);
        const glow = this.add.circle(0, 0, 27, 0xffd700, 0.4);
        const key = this.add.circle(0, 0, 16, 0xffd700);
        const shine = this.add.circle(-5, -5, 5, 0xfff8d0, 0.9);
        const stem = this.add.rectangle(0, 19, 6, 20, 0xffd700);
        const tooth = this.add.rectangle(6, 24, 10, 5, 0xffd700);
        view.add([glow, key, shine, stem, tooth]);
        this.tweens.add({ targets: glow, scale: 1.3, alpha: 0.15, yoyo: true, repeat: -1, duration: 700 });
        this.keyViews.set(k.id, view);
      }
      view.setPosition(
        LAYOUT.lawnX + k.row * LAYOUT.cellW + LAYOUT.cellW / 2,
        this.lawnBottom() - (k.col + 0.5) * LAYOUT.cellH,
      );
    }
    for (const [id, view] of this.keyViews) {
      if (!seen.has(id)) {
        view.destroy();
        this.keyViews.delete(id);
      }
    }
  }

  private syncHand(): void {
    const hand = this.battle.hand.hand;
    const seen = new Set<number>();
    const perRow = 5; // 2-row grid: max hand 10 = 5 x 2
    const gap = 8;
    const totalW = perRow * CARD_W + (perRow - 1) * gap;
    const startX = (this.scale.width - totalW) / 2 + CARD_W / 2;
    hand.forEach((card, i) => {
      seen.add(card.uid);
      let view = this.handViews.get(card.uid);
      if (!view) {
        view = this.makeCardView(card.cardId);
        this.handViews.set(card.uid, view);
        this.handContainer.add(view);
      }
      const r = Math.floor(i / perRow);
      const c = i % perRow;
      const selected = card.uid === this.selectedCardUid;
      view.setPosition(startX + c * (CARD_W + gap), LAYOUT.handY + r * (CARD_H + gap) + CARD_H / 2);
      view.setScale(selected ? 1.06 : 1);
      view.setRotation(0);
      view.setDepth(selected ? 500 : i);
      this.updateCardView(view, card.cardId);
    });
    for (const [uid, view] of this.handViews) {
      if (!seen.has(uid)) {
        view.destroy();
        this.handViews.delete(uid);
      }
    }
  }

  private makeCardView(cardId: string): Phaser.GameObjects.Container {
    const def = getCardDef(cardId)!;
    const isSpell = def.type === 'spell';
    const w = CARD_W;
    const h = CARD_H;
    const c = this.add.container(0, 0);

    // Card body: shadow + rounded frame, rendered face texture, inner border + plate.
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.3);
    g.fillRoundedRect(-w / 2 + 3, -h / 2 + 6, w, h, 16);
    g.fillStyle(0x4e342e, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    c.add(g);
    const face = this.add
      .image(0, 0, spriteKey(isSpell ? 'card_face_spell' : 'card_face_animal'))
      .setDisplaySize(w - 12, h - 12);
    c.add(face);
    const g2 = this.add.graphics();
    g2.lineStyle(2, isSpell ? 0xb39ddb : 0xd7ccc8, 1);
    g2.strokeRoundedRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 9);
    g2.fillStyle(isSpell ? 0x5e35b1 : 0xe6ddc9, 1);
    g2.fillRect(-w / 2 + 6, h / 2 - 26, w - 12, 20);
    c.add(g2);

    const border = this.add.graphics();
    border.lineStyle(4, 0xffff00, 1);
    border.strokeRoundedRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 18);
    border.setVisible(false);
    c.add(border);

    const costRing = this.add.circle(-w / 2 + 18, -h / 2 + 18, 16, 0, 0).setStrokeStyle(2.5, 0xffb300, 1);
    const costBg = this.add.circle(-w / 2 + 18, -h / 2 + 18, 13, 0xffd700);
    const costText = this.add
      .text(-w / 2 + 18, -h / 2 + 18, String(def.cost), {
        ...DISPLAY,
        fontSize: '16px',
        color: '#3e2723',
      })
      .setOrigin(0.5);
    const icon = this.add.image(0, -12, spriteKey(cardId)).setScale(0.45);
    const name = this.add
      .text(0, h / 2 - 16, def.name, {
        ...DISPLAY,
        fontSize: '15px',
        color: isSpell ? '#ffffff' : '#3e2723',
        wordWrap: { width: 122 },
      })
      .setOrigin(0.5);
    c.add([costRing, costBg, costText, icon, name]);
    c.setData('border', border);
    return c;
  }

  private updateCardView(view: Phaser.GameObjects.Container, cardId: string): void {
    const def = getCardDef(cardId)!;
    const affordable = this.battle.keys >= def.cost;
    view.setAlpha(affordable ? 1 : 0.55);
  }

  private updateHUD(): void {
    const keysStr = `${this.battle.keys}`;
    if (this.keysText.text !== keysStr) this.keysText.setText(keysStr);
    const ws = this.battle.wavesSpawned;
    const tw = this.battle.totalWaves;
    this.hudPanel.clear();
    this.hudPanel.fillStyle(0xf6e7c1, 0.95);
    this.hudPanel.lineStyle(2, 0x1b1b1b, 0.9);
    const kw = this.keysText.width + 68;
    this.hudPanel.fillRoundedRect(8, 8, kw, 48, 12);
    this.hudPanel.strokeRoundedRect(8, 8, kw, 48, 12);
    // wave progress bar with flag pips (replaces the old text banner)
    const bw = 200;
    const bx = this.scale.width - 8 - bw;
    this.hudPanel.fillRoundedRect(bx, 8, bw + 8, 44, 12);
    this.hudPanel.strokeRoundedRect(bx, 8, bw + 8, 44, 12);
    this.hudPanel.fillStyle(0x263238, 1);
    this.hudPanel.fillRoundedRect(bx + 10, 16, bw - 12, 12, 6);
    const waves = this.run.battleEncounter.waves;
    // continuous fill that LEADS: it arrives at a wave's marker ~2s before the wave triggers
    let wfrac = 0;
    if (tw > 0 && ws > 0) {
      const lastAt = waves[ws - 1].at;
      const nextAt = ws < tw ? waves[ws].at : lastAt + 20;
      const span = Math.max(1, nextAt - lastAt - 2);
      const within = Phaser.Math.Clamp((this.battle.time - lastAt) / span, 0, 1);
      wfrac = (ws - 1 + within) / tw;
    }
    this.hudPanel.fillStyle(0x64ffda, 1);
    this.hudPanel.fillRoundedRect(bx + 10, 16, Math.max(8, (bw - 12) * wfrac), 12, 6);
    for (let i = 0; i < waves.length; i++) {
      const px = bx + 10 + (i / Math.max(1, tw)) * (bw - 12);
      const spawned = i < ws;
      this.hudPanel.fillStyle(waves[i].big ? 0xff8a3d : spawned ? 0x263238 : 0x90a4ae, 1);
      this.hudPanel.fillCircle(px, 38, 4);
    }

    const frac = Math.max(0, this.battle.wallHp / WALL.maxHp);
    this.wallHpFill.scaleX = frac;
    this.wallHpFill.fillColor = frac > 0.5 ? 0x4caf50 : frac > 0.25 ? 0xffc107 : 0xef5350;
    this.wallHpText.setText(`${this.battle.wallHp}`);

    const full = this.battle.hand.hand.length >= HAND.maxHand;
    if (full) {
      this.drawFill.scaleX = 1;
      this.drawFill.fillColor = 0xef5350;
      this.drawLabel.setText('HAND FULL');
    } else {
      const progress = 1 - Math.max(0, this.battle.hand.drawTimer) / HAND.drawInterval;
      this.drawFill.scaleX = Phaser.Math.Clamp(progress, 0, 1);
      this.drawFill.fillColor = 0x29b6f6;
      this.drawLabel.setText('');
    }
    this.deckText.setText(
      `Deck ${this.battle.hand.deck.length} · Discard ${this.battle.hand.discard.length} · Hand ${this.battle.hand.hand.length}/${HAND.maxHand}`,
    );
  }
}