import type { AlienDef } from '../core/types';

export const ALIENS: Record<string, AlienDef> = {
  zookie: {
    id: 'zookie',
    name: 'Zookie',
    hp: 185,
    speed: 0.22,
    damage: 25,
    biteInterval: 0.6,
    traits: [],
    sprite: 'zookie',
  },
  tinhead: {
    id: 'tinhead',
    name: 'Tin-Head',
    hp: 185,
    shield: 165,
    speed: 0.22,
    damage: 25,
    biteInterval: 0.6,
    traits: [],
    sprite: 'tinhead',
  },
};