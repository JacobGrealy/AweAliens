import type { CardInstance, HandState } from './types';
import type { RNG } from './rng';

/** Build a shuffled deck from a persistent collection of cardIds. */
export function buildDeck(collection: readonly string[], rng: RNG): CardInstance[] {
  const cards = collection.map((cardId, i) => ({ uid: i, cardId }));
  return rng.shuffle(cards);
}

/** Create hand state: shuffled deck, then deal `startHand` cards. */
export function createHandState(
  deck: CardInstance[],
  startHand: number,
): HandState {
  const state: HandState = { hand: [], deck: [...deck], discard: [], drawTimer: 0 };
  for (let i = 0; i < startHand && state.deck.length > 0; i++) {
    state.hand.push(state.deck.pop()!);
  }
  return state;
}

/**
 * Draw one card. Returns null if the hand is full or deck+discard are empty.
 * Reshuffles the discard back into the deck when the deck runs out.
 */
export function drawCard(
  state: HandState,
  rng: RNG,
  maxHand: number,
): CardInstance | null {
  if (state.hand.length >= maxHand) return null;
  if (state.deck.length === 0) {
    if (state.discard.length === 0) return null;
    state.deck = rng.shuffle(state.discard);
    state.discard = [];
  }
  const card = state.deck.pop()!;
  state.hand.push(card);
  return card;
}

/** Remove a card from the hand by uid; caller decides place-vs-discard. */
export function playFromHand(state: HandState, uid: number): CardInstance | null {
  const idx = state.hand.findIndex((c) => c.uid === uid);
  if (idx === -1) return null;
  return state.hand.splice(idx, 1)[0];
}

export function toDiscard(state: HandState, card: CardInstance): void {
  state.discard.push(card);
}