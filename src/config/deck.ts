/** The persistent run deck. Starts at 10 cards; drafts add, thinning removes (GDD §3.5). */
export interface DeckEntry {
  cardId: string;
  count: number;
}

export const STARTER_DECK: DeckEntry[] = [
  { cardId: 'chip_chipmunk', count: 3 },
  { cardId: 'scamper_monkey', count: 2 },
  { cardId: 'reggy_armadillo', count: 2 },
  { cardId: 'henry_groundhog', count: 2 },
  { cardId: 'skunk_gas', count: 1 },
];

/** Flatten a deck definition into a cardId list (with duplicates). */
export function deckToList(deck: DeckEntry[]): string[] {
  const out: string[] = [];
  for (const entry of deck) {
    for (let i = 0; i < entry.count; i++) out.push(entry.cardId);
  }
  return out;
}