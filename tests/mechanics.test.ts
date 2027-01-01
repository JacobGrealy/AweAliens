import { describe, it, expect } from 'vitest';
import { Battle } from '../src/core/battle';
import type { EncounterDef } from '../src/core/types';

/** Collections are 10 cards so the deck still has cards to draw after dealing 5. */
const tenOf = (cardId: string): string[] => Array(10).fill(cardId);

/** One Zookie (185 hp, 0.22 c/s, lands after 4 s) walks lane 2 from t=0. */
const zookieEncounter = (): EncounterDef => ({
  id: 'mech',
  zone: 1,
  startingKeys: 1000,
  dropInterval: [9999, 9999],
  waves: [{ at: 0, spawns: [{ alien: 'zookie', count: 1, lanes: [2] }] }],
});

const countEvents = (b: Battle, type: string): number =>
  b.events.filter((e) => e.type === type).length;

describe('henry — trapdoor', () => {
  it('digs, burrows, pulls the first alien under, and closes the hole', () => {
    const b = new Battle(zookieEncounter(), tenOf('henry_groundhog'), 1);
    expect(b.playAt(b.hand.hand[0].uid, 4, 2)).toBe(true);
    const henry = b.getAnimalAt(4, 2)!;
    expect(henry.armed).toBe(false);
    expect(henry.burrowed).toBeFalsy();

    for (let i = 0; i < 60 * 6; i++) b.tick(1 / 60); // 6 s: the digging is done
    expect(henry.armed).toBe(true);
    expect(henry.burrowed).toBe(true);
    expect(henry.hp).toBe(200); // underground = untouchable

    // The Zookie lands at 4 s and steps on the hole around t≈20 s.
    let guard = 0;
    while (b.getAnimalAt(4, 2) && guard++ < 60 * 60) b.tick(1 / 60);
    expect(b.getAnimalAt(4, 2)).toBeNull(); // hole closed, Henry consumed
    expect(b.aliens).toHaveLength(0); // 900 trap damage one-shots the 185 hp Zookie
    expect(countEvents(b, 'trapdoor')).toBe(1); // exactly one pull-in, one use
  });
});

describe('reggy — hedge knight melee', () => {
  it('slashes a Zookie down before it can chew through him', () => {
    const b = new Battle(zookieEncounter(), tenOf('reggy_armadillo'), 3);
    expect(b.playAt(b.hand.hand[0].uid, 4, 2)).toBe(true);
    const reggy = b.getAnimalAt(4, 2)!;
    expect(reggy.maxHp).toBe(900);

    let spawned = false;
    for (let i = 0; i < 60 * 40; i++) {
      b.tick(1 / 60);
      if (b.aliens.length > 0) spawned = true;
      if (spawned && b.aliens.length === 0) break; // the Zookie is dead
    }
    expect(spawned).toBe(true);
    expect(b.aliens).toHaveLength(0); // ceil(185/45) = 5 slashes
    expect(countEvents(b, 'melee')).toBe(5);
    // He trades a few bites for the kill but holds the lane.
    expect(reggy.hp).toBeGreaterThan(700);
    expect(reggy.hp).toBeLessThan(900);
  });

  it('T2 reach: the first slash lands two cells ahead', () => {
    const b = new Battle(zookieEncounter(), tenOf('reggy_armadillo'), 4);
    b.playAt(b.hand.hand[0].uid, 4, 2);
    const reggy = b.getAnimalAt(4, 2)!;
    reggy.tier = 2;
    let firstHitOff = -1;
    for (let i = 0; i < 60 * 40 && firstHitOff < 0; i++) {
      const before = b.events.length;
      b.tick(1 / 60);
      if (b.events.slice(before).some((e) => e.type === 'melee')) {
        firstHitOff = Math.floor(b.aliens[0].x) - reggy.col;
      }
    }
    expect(firstHitOff).toBe(2); // T1 would have waited until it was one cell out
    expect(reggy.hp).toBe(900); // killed at range — never touched
  });

  it('T3 shield bash knocks the target back a cell and stuns it', () => {
    const b = new Battle(zookieEncounter(), tenOf('reggy_armadillo'), 5);
    b.playAt(b.hand.hand[0].uid, 4, 2);
    const reggy = b.getAnimalAt(4, 2)!;
    reggy.tier = 3;
    let knocked = false;
    for (let i = 0; i < 60 * 40 && !knocked; i++) {
      const alien = b.aliens[0];
      if (!alien) {
        b.tick(1 / 60);
        continue;
      }
      const prevX = alien.x;
      const before = b.events.length;
      b.tick(1 / 60);
      if (b.events.slice(before).some((e) => e.type === 'melee')) {
        expect(alien.x).toBeGreaterThanOrEqual(prevX + 0.9); // push beats the walk-back
        expect(alien.stunned).toBeGreaterThan(0);
        knocked = true;
      }
    }
    expect(knocked).toBe(true);
  });
});