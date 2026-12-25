import { describe, it, expect } from 'vitest';
import { canMerge, isAdjacent, maxTier } from '../src/core/merge';
import type { AnimalEntity } from '../src/core/types';

function animal(
  id: number,
  cardId: string,
  tier: number,
  col: number,
  row: number,
): AnimalEntity {
  return { id, cardId, tier, col, row, hp: 100, maxHp: 100 };
}

describe('merge', () => {
  it('recognizes orthogonal adjacency only', () => {
    expect(isAdjacent({ col: 0, row: 0 }, { col: 1, row: 0 })).toBe(true);
    expect(isAdjacent({ col: 0, row: 0 }, { col: 0, row: 1 })).toBe(true);
    expect(isAdjacent({ col: 0, row: 0 }, { col: 1, row: 1 })).toBe(false); // diagonal
    expect(isAdjacent({ col: 0, row: 0 }, { col: 2, row: 0 })).toBe(false); // too far
    expect(isAdjacent({ col: 0, row: 0 }, { col: 0, row: 0 })).toBe(false); // same cell
  });

  it('merges same species + same tier when adjacent', () => {
    const a = animal(1, 'chip_chipmunk', 1, 0, 0);
    const b = animal(2, 'chip_chipmunk', 1, 1, 0);
    expect(canMerge(a, b)).toBe(true);
  });

  it('rejects different species or different tiers', () => {
    const a = animal(1, 'chip_chipmunk', 1, 0, 0);
    expect(canMerge(a, animal(2, 'scamper_monkey', 1, 1, 0))).toBe(false);
    expect(canMerge(a, animal(3, 'chip_chipmunk', 2, 1, 0))).toBe(false);
  });

  it('rejects non-adjacent identical animals', () => {
    const a = animal(1, 'chip_chipmunk', 1, 0, 0);
    expect(canMerge(a, animal(2, 'chip_chipmunk', 1, 3, 0))).toBe(false);
  });

  it('rejects merging at max tier', () => {
    const mt = maxTier('chip_chipmunk'); // 3 in Phase 1
    const a = animal(1, 'chip_chipmunk', mt, 0, 0);
    expect(canMerge(a, animal(2, 'chip_chipmunk', mt, 1, 0))).toBe(false);
  });
});