import type { SpellDef } from '../core/types';

/** Spell cards — one-shot effects, played then discarded. */
export const SPELLS: Record<string, SpellDef> = {
  skunk_gas: {
    id: 'skunk_gas',
    name: 'Skunk Gas',
    type: 'spell',
    cost: 75,
    rarity: 'common',
    effect: 'gas',
    value: 900,
    target: 'cell',
    radius: 1,
    stun: 3,
    sprite: 'skunk',
    almanac:
      'One-shot: a 3×3 stink cloud deals 900 damage and stuns for 3s. Play it, then discard it.',
  },
};