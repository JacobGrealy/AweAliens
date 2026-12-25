import { describe, it, expect } from 'vitest';
import { Battle } from '../src/core/battle';
import { getCardDef, isAnimal } from '../src/config/registry';
import { ALIENS } from '../src/config/aliens';
import { SPELLS } from '../src/config/spells';
import { TIERS } from '../src/config/tiers';
import type { EncounterDef } from '../src/core/types';

const enc = (keys = 200): EncounterDef => ({
  id: 't',
  zone: 1,
  startingKeys: keys,
  dropInterval: [9999, 9999],
  waves: [{ at: 99999, spawns: [{ alien: 'zookie', count: 1, lanes: [2] }] }],
});

const MANY = (id: string): string[] => Array(10).fill(id);

describe('content', () => {
  it('new animals + merge tiers resolve', () => {
    for (const id of ['rory_rooster', 'tortuga_tortoise']) {
      expect(isAnimal(id)).toBe(true);
      expect(getCardDef(id)).toBeDefined();
      expect(TIERS[id].length).toBe(3);
    }
  });

  it('new aliens resolve', () => {
    expect(ALIENS.skitter_gleep).toBeDefined();
    expect(ALIENS.brute_gleep).toBeDefined();
  });

  it('new spells use draw / repair effects', () => {
    expect(SPELLS.rally_call?.effect).toBe('draw');
    expect(SPELLS.wall_patch?.effect).toBe('repair');
  });

  it('rally_call draws 2 cards when played', () => {
    const b = new Battle(enc(), MANY('rally_call'), 1);
    expect(b.hand.hand.length).toBe(5);
    expect(b.hand.deck.length).toBe(5);
    expect(b.playAt(b.hand.hand[0].uid, 4, 2)).toBe(true);
    expect(b.hand.hand.length).toBe(6); // -1 played, +2 drawn
    expect(b.hand.deck.length).toBe(3);
  });

  it('wall_patch repairs the wall, capped at max', () => {
    const b = new Battle(enc(), MANY('wall_patch'), 1);
    b.wallHp = 50;
    expect(b.playAt(b.hand.hand[0].uid, 4, 2)).toBe(true);
    expect(b.wallHp).toBe(75);
  });
});