import type { AnimalDef } from '../core/types';

/** Animal cards (T1 base forms). Higher tiers live in config/tiers.ts. */
export const ANIMALS: Record<string, AnimalDef> = {
  scamper_monkey: {
    id: 'scamper_monkey',
    name: 'Scamper',
    type: 'animal',
    role: 'producer',
    cost: 50,
    rarity: 'common',
    hp: 200,
    produce: { amount: 25, interval: 7 },
    sprite: 'monkey',
    almanac:
      'Scamper the Monkey scavenges Keys to unlock enclosures and release the menagerie.',
  },
  chip_chipmunk: {
    id: 'chip_chipmunk',
    name: 'Chip',
    type: 'animal',
    role: 'shooter',
    cost: 100,
    rarity: 'common',
    hp: 200,
    damage: 20,
    fireRate: 1.4,
    sprite: 'chipmunk',
    almanac: 'Chip the Chipmunk fires acorn pellets down his lane.',
  },
  reggy_armadillo: {
    id: 'reggy_armadillo',
    name: 'Sir Reggy',
    type: 'animal',
    role: 'wall',
    cost: 50,
    rarity: 'common',
    hp: 1500,
    sprite: 'armadillo',
    almanac:
      'Sir Reggy the Armadillo blocks the advance. At 0 HP he rolls away in a dust cloud — a gag, not a defeat.',
  },
  henry_groundhog: {
    id: 'henry_groundhog',
    name: 'Henry',
    type: 'animal',
    role: 'mine',
    cost: 25,
    rarity: 'common',
    hp: 200,
    special: 'mine',
    armTime: 12,
    explosionDamage: 900,
    sprite: 'groundhog',
    almanac:
      'Henry the Groundhog waits underground, then explodes on contact. Give him 12 seconds to arm.',
  },
};