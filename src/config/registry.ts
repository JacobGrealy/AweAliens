import { ANIMALS } from './animals';
import { SPELLS } from './spells';
import type { CardDef } from '../core/types';

/** Look up any card (animal or spell) by id. */
export function getCardDef(id: string): CardDef | undefined {
  return ANIMALS[id] ?? SPELLS[id];
}

export function isAnimal(id: string): boolean {
  return id in ANIMALS;
}

export function getAnimal(id: string) {
  return ANIMALS[id];
}

export function getSpell(id: string) {
  return SPELLS[id];
}