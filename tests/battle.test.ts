import { describe, it, expect } from 'vitest';
import { Battle } from '../src/core/battle';
import { HAND, WALL } from '../src/config/constants';
import { getCardDef } from '../src/config/registry';
import type { EncounterDef } from '../src/core/types';

/** Collections are 10 cards so the deck still has cards to draw after dealing 5. */
const tenOf = (cardId: string): string[] => Array(10).fill(cardId);
const chips = tenOf('chip_chipmunk');
const reggy = tenOf('reggy_armadillo');
const gas = tenOf('skunk_gas');

const testEncounter: EncounterDef = {
  id: 'test',
  zone: 1,
  startingKeys: 200,
  dropInterval: [100, 100],
  waves: [{ at: 1, spawns: [{ alien: 'zookie', count: 1, lanes: [2] }] }],
  intro: 'test',
};

const makeBattle = (collection: string[] = chips, seed = 123): Battle =>
  new Battle(testEncounter, collection, seed);

describe('battle — setup', () => {
  it('initializes keys, wall, and starting hand', () => {
    const b = makeBattle();
    expect(b.keys).toBe(200);
    expect(b.wallHp).toBe(WALL.maxHp);
    expect(b.hand.hand).toHaveLength(HAND.startHand);
    expect(b.status).toBe('playing');
  });
});

describe('battle — playing cards', () => {
  it('places an animal, spends Keys, and discards the card', () => {
    const b = makeBattle(); // hand is all chipmunks
    expect(b.playAt(b.hand.hand[0].uid, 3, 2)).toBe(true);
    expect(b.keys).toBe(100); // 200 - 100
    expect(b.getAnimalAt(3, 2)?.cardId).toBe('chip_chipmunk');
    expect(b.animals).toHaveLength(1);
    expect(b.hand.discard.map((c) => c.cardId)).toContain('chip_chipmunk');
  });

  it('refuses to play without enough Keys', () => {
    const b = makeBattle();
    b.keys = 10;
    expect(b.playAt(b.hand.hand[0].uid, 0, 0)).toBe(false);
    expect(b.animals).toHaveLength(0);
  });

  it('refuses to place an animal on an occupied cell', () => {
    const b = makeBattle(reggy, 11);
    b.playAt(b.hand.hand[0].uid, 1, 1);
    const second = b.hand.hand.find((c) => getCardDef(c.cardId)!.type === 'animal')!;
    expect(b.canPlayAt(second.uid, 1, 1).ok).toBe(false);
    expect(b.playAt(second.uid, 1, 1)).toBe(false);
  });

  it('casts a gas spell: damages, stuns survivors, and discards', () => {
    const enc: EncounterDef = {
      id: 'gas',
      zone: 1,
      startingKeys: 500,
      dropInterval: [9999, 9999],
      waves: [{ at: 0, spawns: [{ alien: 'zookie', count: 1, lanes: [2] }] }],
    };
    const b = new Battle(enc, gas, 21);
    // let the zookie walk far enough to be on the grid (col <= 8)
    for (let i = 0; i < 300; i++) b.tick(1 / 60); // 5s (past the land fallback)
    const alien = b.aliens[0];
    expect(alien).toBeDefined();
    // 900-damage gas one-shots a 185-hp Zookie; boost it so we can verify the
    // stun (which only applies to survivors) as well as the damage.
    alien.hp = 5000;
    alien.maxHp = 5000;
    const targetCol = Math.min(8, Math.floor(alien.x));
    const castCard = b.hand.hand.find((c) => c.cardId === 'skunk_gas')!;
    expect(b.playAt(castCard.uid, targetCol, alien.row)).toBe(true);
    expect(alien.hp).toBe(4100); // took the full 900 gas damage
    expect(alien.stunned).toBeGreaterThan(0); // survivor got stunned
    expect(b.hand.discard.map((c) => c.cardId)).toContain('skunk_gas');
  });
});

describe('battle — merge', () => {
  it('fuses two adjacent identical animals into the next tier', () => {
    const b = makeBattle(chips, 7);
    b.playAt(b.hand.hand[0].uid, 2, 2);
    b.playAt(b.hand.hand[1].uid, 3, 2);
    expect(b.getAnimalAt(2, 2)!.tier).toBe(1);
    expect(b.getAnimalAt(3, 2)!.tier).toBe(1);

    expect(b.mergeAt(2, 2, 3, 2)).toBe(true);
    expect(b.getAnimalAt(2, 2)).toBeNull(); // source consumed
    const merged = b.getAnimalAt(3, 2)!;
    expect(merged.tier).toBe(2);
    expect(merged.hp).toBe(merged.maxHp); // fully healed
    expect(merged.maxHp).toBeGreaterThan(200); // scaled by tier hpMult
  });

  it('refuses to merge non-adjacent animals', () => {
    const b = makeBattle(chips, 8);
    b.playAt(b.hand.hand[0].uid, 0, 0);
    b.playAt(b.hand.hand[1].uid, 5, 4); // far apart
    expect(b.mergeAt(0, 0, 5, 4)).toBe(false);
  });
});

describe('battle — draw timer', () => {
  it('draws a card after the draw interval elapses', () => {
    const b = makeBattle(); // 10-card deck: 5 dealt, 5 left
    const start = b.hand.hand.length;
    const ticks = Math.ceil(HAND.drawInterval * 60) + 2;
    for (let i = 0; i < ticks; i++) b.tick(1 / 60);
    expect(b.hand.hand.length).toBe(start + 1);
  });

  it('pauses the draw while the hand is full', () => {
    const b = makeBattle();
    // force draws until the hand hits the cap
    let guard = 0;
    while (b.hand.hand.length < HAND.maxHand && guard++ < 50) {
      b.hand.drawTimer = 0;
      b.tick(1 / 60);
      if (b.hand.deck.length === 0 && b.hand.discard.length === 0) break;
    }
    expect(b.hand.hand.length).toBe(HAND.maxHand);
    const atFull = b.hand.hand.length;
    b.hand.drawTimer = 0;
    b.tick(1 / 60);
    expect(b.hand.hand.length).toBe(atFull); // no draw while full
  });
});

describe('battle — aliens, wall, end conditions', () => {
  it('damages the Back Wall when an alien leaks past the last column', () => {
    const enc: EncounterDef = {
      id: 'leak',
      zone: 1,
      startingKeys: 0,
      dropInterval: [9999, 9999],
      waves: [{ at: 0, spawns: [{ alien: 'zookie', count: 1, lanes: [2] }] }],
    };
    const b = new Battle(enc, reggy, 5);
    let leaked = false;
    for (let i = 0; i < 60 * 60 && !leaked; i++) {
      b.tick(1 / 60);
      if (b.wallHp < WALL.maxHp) leaked = true;
    }
    expect(leaked).toBe(true);
    expect(b.wallHp).toBe(WALL.maxHp - WALL.leakDamage);
  });

  it('wins when every wave is spawned and no aliens remain', () => {
    const enc: EncounterDef = {
      id: 'win',
      zone: 1,
      startingKeys: 1000,
      dropInterval: [9999, 9999],
      waves: [{ at: 0, spawns: [{ alien: 'zookie', count: 1, lanes: [2] }] }],
    };
    const b = new Battle(enc, chips, 9);
    b.playAt(b.hand.hand[0].uid, 0, 2); // shooter in the alien's lane
    for (let i = 0; i < 60 * 60 && b.status === 'playing'; i++) b.tick(1 / 60);
    expect(b.status).toBe('won');
  });

  it('loses when the wall reaches 0', () => {
    const enc: EncounterDef = {
      id: 'lose',
      zone: 1,
      startingKeys: 0,
      dropInterval: [9999, 9999],
      waves: Array.from({ length: 12 }, (_, i) => ({
        at: i * 0.5,
        spawns: [{ alien: 'zookie', count: 1, lanes: [i % 5] }],
      })),
    };
    const b = new Battle(enc, reggy, 3); // no Keys -> nothing can be played
    for (let i = 0; i < 60 * 200 && b.status === 'playing'; i++) b.tick(1 / 60);
    expect(b.status).toBe('lost');
    expect(b.wallHp).toBe(0);
  });
});