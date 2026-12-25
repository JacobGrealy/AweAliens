import { describe, it, expect } from 'vitest';
import { RNG } from '../src/core/rng';
import {
  buildDeck,
  createHandState,
  drawCard,
  playFromHand,
  toDiscard,
} from '../src/core/hand';

describe('hand / deck / draw', () => {
  it('builds a deck the size of the collection', () => {
    const rng = new RNG(42);
    const deck = buildDeck(['a', 'b', 'c', 'a'], rng);
    expect(deck).toHaveLength(4);
    expect(
      deck
        .map((c) => c.cardId)
        .sort()
        .join(','),
    ).toBe('a,a,b,c');
  });

  it('deals the starting hand and leaves the rest in the deck', () => {
    const rng = new RNG(1);
    const deck = buildDeck(Array(10).fill('a'), rng);
    const state = createHandState(deck, 5);
    expect(state.hand).toHaveLength(5);
    expect(state.deck).toHaveLength(5);
    expect(state.discard).toHaveLength(0);
  });

  it('draws up to maxHand, then refuses (hand full)', () => {
    const rng = new RNG(2);
    const state = createHandState(buildDeck(Array(10).fill('a'), rng), 5);
    for (let i = 0; i < 5; i++) drawCard(state, rng, 10);
    expect(state.hand).toHaveLength(10);
    expect(drawCard(state, rng, 10)).toBeNull(); // full
    expect(state.hand).toHaveLength(10);
  });

  it('reshuffles the discard back in when the deck empties', () => {
    const rng = new RNG(3);
    const state = createHandState(buildDeck(['a', 'b'], rng), 0);
    expect(state.deck).toHaveLength(2);
    drawCard(state, rng, 10);
    drawCard(state, rng, 10);
    expect(state.deck).toHaveLength(0);
    expect(state.hand).toHaveLength(2);

    const card = state.hand[0];
    playFromHand(state, card.uid);
    toDiscard(state, card);
    expect(state.discard).toHaveLength(1);

    const drawn = drawCard(state, rng, 10); // deck empty -> reshuffle discard
    expect(drawn).not.toBeNull();
    expect(state.deck).toHaveLength(0);
    expect(state.discard).toHaveLength(0);
    expect(state.hand).toHaveLength(2);
  });

  it('returns null when both deck and discard are empty', () => {
    const rng = new RNG(4);
    const state = createHandState(buildDeck(['a'], rng), 1); // deck empty, hand has it
    expect(state.deck).toHaveLength(0);
    expect(drawCard(state, rng, 10)).toBeNull();
  });
});