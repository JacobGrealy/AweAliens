import Phaser from 'phaser';
import type { MapNode, NodeType } from '../core/mapgen';
import { Run } from '../core/run';
import { runEncounters, runDraftPool } from '../config/zones';
import { deckToList, STARTER_DECK } from '../config/deck';

const DISPLAY = { fontFamily: '"AlfaSlab", monospace' } as const;
const MONO = { fontFamily: 'monospace' } as const;

const GLYPH: Record<NodeType, string> = {
  battle: '👽',
  elite: '💀',
  shop: '🎪',
  rest: '🛠️',
  treasure: '🎁',
  boss: '👑',
  starter: '🔒',
};
const LABEL: Record<NodeType, string> = {
  battle: 'FIGHT',
  elite: 'ELITE',
  shop: 'SHOP',
  rest: 'REST',
  treasure: 'LOST+FOUND',
  boss: 'BOSS',
  starter: 'LOCKER',
};

/**
 * MapScene — a printed zoo-guide map: parchment paper, an ink trail through
 * rows of landmark nodes, and a "you are here" pin. Tap a reachable node to
 * march there and trigger its node type.
 */
export class MapScene extends Phaser.Scene {
  constructor() {
    super('Map');
  }

  create(): void {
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
    const { width: W, height: H } = this.scale;

    // parchment paper
    this.add.rectangle(W / 2, H / 2, W, H, 0xf2e8d5).setDepth(0);
    const border = this.add.graphics().setDepth(1);
    border.lineStyle(6, 0x4e342e, 1);
    border.strokeRect(14, 14, W - 28, H - 28);
    border.lineStyle(2, 0x4e342e, 0.5);
    border.strokeRect(24, 24, W - 48, H - 48);

    this.add.text(W / 2, 70, 'ZOO MAP', { ...DISPLAY, fontSize: '52px', color: '#4e342e' }).setOrigin(0.5).setDepth(2);
    this.add
      .text(W / 2, 122, 'follow the trail — pick your path', { ...MONO, fontSize: '17px', color: '#6d4c41' })
      .setOrigin(0.5)
      .setDepth(2);

    const map = run.map;
    const pos = (n: MapNode): { x: number; y: number } => {
      const rowNodes = map.nodes.filter((m) => m.row === n.row);
      const i = rowNodes.indexOf(n);
      const x = W / 2 + (i - (rowNodes.length - 1) / 2) * 180;
      const y = H - 170 - n.row * ((H - 380) / Math.max(1, map.rows - 1));
      return { x, y };
    };

    // ink trail (dashed) along edges
    const trail = this.add.graphics().setDepth(2);
    trail.lineStyle(3, 0x4e342e, 0.55);
    for (const n of map.nodes) {
      const a = pos(n);
      for (const e of n.edges) {
        const b = pos(map.nodes.find((m) => m.id === e)!);
        const steps = 8;
        for (let s = 0; s < steps; s += 2) {
          const t0 = s / steps;
          const t1 = (s + 1) / steps;
          trail.lineBetween(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0, a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1);
        }
      }
    }

    const reachableIds = new Set(run.reachableNodes().map((n) => n.id));
    for (const n of map.nodes) {
      const { x, y } = pos(n);
      const isCur = n.id === map.currentId;
      const isReach = reachableIds.has(n.id);
      const g = this.add.graphics().setDepth(3);
      g.fillStyle(0xfaf3dc, 1);
      g.fillCircle(x, y, 36);
      g.lineStyle(isCur ? 6 : 3, isCur ? 0xff8a3d : isReach ? 0x2e8f6a : 0x8d7b64, isReach || isCur ? 1 : 0.5);
      g.strokeCircle(x, y, 36);
      const glyph = this.add
        .text(x, y - 2, GLYPH[n.type], { fontSize: '30px' })
        .setOrigin(0.5)
        .setDepth(4)
        .setAlpha(isReach || isCur ? 1 : 0.45);
      this.add
        .text(x, y + 50, LABEL[n.type], { ...MONO, fontSize: '13px', color: '#4e342e' })
        .setOrigin(0.5)
        .setDepth(4)
        .setAlpha(isReach || isCur ? 1 : 0.45);
      void glyph;
      if (isCur) {
        this.add
          .text(x, y + 84, 'YOU ARE HERE', { ...DISPLAY, fontSize: '16px', color: '#b3541e' })
          .setOrigin(0.5)
          .setDepth(4);
      }
      if (isReach) {
        const ring = this.add.graphics().setDepth(3);
        ring.lineStyle(3, 0x64ffda, 0.9);
        ring.strokeCircle(x, y, 44);
        this.tweens.add({ targets: ring, alpha: 0.25, duration: 600, yoyo: true, repeat: -1 });
        const zone = this.add.zone(x, y, 96, 96).setInteractive({ useHandCursor: true }).setDepth(5);
        zone.on('pointerdown', () => {
          if (run.chooseNode(n.id)) this.go(run.pendingNodeType!);
        });
      }
    }
  }

  private go(type: NodeType): void {
    if (type === 'battle' || type === 'elite' || type === 'boss') this.scene.start('Battle');
    else if (type === 'starter') this.scene.start('Starter');
    else if (type === 'shop') this.scene.start('Shop');
    else if (type === 'rest') this.scene.start('Rest');
    else this.scene.start('Treasure');
  }
}