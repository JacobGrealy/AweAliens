import type { AnimalEntity, TierDef } from './types';
import { TIERS } from '../config/tiers';

export function getTier(cardId: string, tier: number): TierDef | undefined {
  return TIERS[cardId]?.find((t) => t.tier === tier);
}

export function maxTier(cardId: string): number {
  return TIERS[cardId]?.length ?? 1;
}

/** Orthogonal adjacency (up/down/left/right). */
export function isAdjacent(
  a: { col: number; row: number },
  b: { col: number; row: number },
): boolean {
  const dc = Math.abs(a.col - b.col);
  const dr = Math.abs(a.row - b.row);
  return (dc === 1 && dr === 0) || (dc === 0 && dr === 1);
}

/** Same species + same tier + adjacent + below max tier => mergeable. */
export function canMerge(a: AnimalEntity, b: AnimalEntity): boolean {
  return (
    a.id !== b.id &&
    a.cardId === b.cardId &&
    a.tier === b.tier &&
    a.tier < maxTier(a.cardId) &&
    isAdjacent(a, b)
  );
}