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
  rally_call: {
    id: 'rally_call',
    name: 'Rally Call',
    type: 'spell',
    cost: 40,
    rarity: 'common',
    effect: 'draw',
    value: 2,
    target: 'global',
    sprite: 'parrot',
    almanac: 'One-shot: draw 2 cards immediately. Thin the deck, find your combo.',
  },
  wall_patch: {
    id: 'wall_patch',
    name: 'Wall Patch',
    type: 'spell',
    cost: 50,
    rarity: 'common',
    effect: 'repair',
    value: 25,
    target: 'global',
    sprite: 'beaver',
    almanac: 'One-shot: repair 25 Back Wall HP. The fence holds a little longer.',
  },
};