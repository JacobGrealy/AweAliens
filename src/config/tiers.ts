import type { TierDef } from '../core/types';

/**
 * Per-species merge ladders. Phase 1 ships T1→T3; T4/T5 land with content phases.
 * Merging is free — the cost is the two played copies + the cells (GDD §3.6).
 */
export const TIERS: Record<string, TierDef[]> = {
  scamper_monkey: [
    { tier: 1, hpMult: 1, dmgMult: 1, sprite: 'monkey' },
    { tier: 2, hpMult: 2, dmgMult: 1, produceMult: 1.5, ability: 'doubleProduce', sprite: 'monkey_t2' },
    { tier: 3, hpMult: 3.5, dmgMult: 1, produceMult: 2, ability: 'tripleProduce', sprite: 'monkey_t3' },
  ],
  chip_chipmunk: [
    { tier: 1, hpMult: 1, dmgMult: 1, sprite: 'chipmunk' },
    { tier: 2, hpMult: 1.8, dmgMult: 1.6, sprite: 'chipmunk_t2' },
    { tier: 3, hpMult: 3, dmgMult: 2.6, ability: 'piercing', sprite: 'chipmunk_t3' },
  ],
  reggy_armadillo: [
    { tier: 1, hpMult: 1, dmgMult: 1, sprite: 'armadillo' },
    { tier: 2, hpMult: 2, dmgMult: 1, sprite: 'armadillo_t2' },
    { tier: 3, hpMult: 3.5, dmgMult: 1, sprite: 'armadillo_t3' },
  ],
  henry_groundhog: [
    { tier: 1, hpMult: 1, dmgMult: 1, sprite: 'groundhog' },
    { tier: 2, hpMult: 1.5, dmgMult: 1.5, sprite: 'groundhog_t2' },
    { tier: 3, hpMult: 2, dmgMult: 2.2, sprite: 'groundhog_t3' },
  ],
};