import { describe, it, expect } from 'vitest';
import { Run } from '../src/core/run';
import { WALL } from '../src/config/constants';
import type { EncounterDef } from '../src/core/types';

function mkEnc(id: string): EncounterDef {
  return {
    id,
    zone: 1,
    startingKeys: 100,
    dropInterval: [9999, 9999],
    waves: [{ at: 99999, spawns: [{ alien: 'zookie', count: 1, lanes: [2] }] }],
  };
}

const DECK = [
  'chip_chipmunk',
  'chip_chipmunk',
  'chip_chipmunk',
  'scamper_monkey',
  'scamper_monkey',
  'reggy_armadillo',
  'reggy_armadillo',
  'henry_groundhog',
  'henry_groundhog',
  'skunk_gas',
];
const POOL = ['chip_chipmunk', 'scamper_monkey', 'skunk_gas', 'henry_groundhog'];

describe('run', () => {
  it('starts with full wall, starter deck, encounter 0', () => {
    const run = new Run([mkEnc('a'), mkEnc('b')], DECK, 42, POOL);
    expect(run.wallHp).toBe(WALL.maxHp);
    expect(run.deck).toEqual(DECK);
    expect(run.encounterIndex).toBe(0);
    expect(run.status).toBe('playing');
    expect(run.currentEncounter.id).toBe('a');
  });

  it('createBattle carries the run wall HP across encounters', () => {
    const run = new Run([mkEnc('a'), mkEnc('b')], DECK, 42, POOL);
    const b1 = run.createBattle();
    expect(b1.wallHp).toBe(WALL.maxHp);
    expect(run.recordWin(70)).toBe(true); // more encounters -> draft
    const b2 = run.createBattle();
    expect(b2.wallHp).toBe(70); // wall persisted
  });

  it('board and hand reset each encounter (fresh battle)', () => {
    const run = new Run([mkEnc('a'), mkEnc('b')], DECK, 42, POOL);
    const b1 = run.createBattle();
    b1.playAt(b1.hand.hand[0].uid, 4, 2);
    expect(b1.animals.length).toBe(1);
    run.recordWin(100);
    const b2 = run.createBattle();
    expect(b2.animals.length).toBe(0); // board reset
    expect(b2.hand.hand.length).toBe(5); // hand reset to startHand
  });

  it('pickAdd grows the deck and advances', () => {
    const run = new Run([mkEnc('a'), mkEnc('b')], DECK, 42, POOL);
    run.beginDraft();
    run.pickAdd('skunk_gas');
    expect(run.deck).toContain('skunk_gas');
    expect(run.deck.length).toBe(DECK.length + 1);
    expect(run.encounterIndex).toBe(1);
  });

  it('pickThin removes one copy and advances', () => {
    const run = new Run([mkEnc('a'), mkEnc('b')], DECK, 42, POOL);
    run.beginDraft();
    const before = run.deck.filter((c) => c === 'chip_chipmunk').length;
    run.pickThin('chip_chipmunk');
    expect(run.deck.filter((c) => c === 'chip_chipmunk').length).toBe(before - 1);
    expect(run.encounterIndex).toBe(1);
  });

  it('winning the last encounter completes the run', () => {
    const run = new Run([mkEnc('a'), mkEnc('b')], DECK, 42, POOL);
    expect(run.recordWin(100)).toBe(true);
    expect(run.status).toBe('playing');
    run.pickAdd('skunk_gas');
    expect(run.isLastEncounter).toBe(true);
    expect(run.recordWin(80)).toBe(false);
    expect(run.status).toBe('won');
  });

  it('losing ends the run', () => {
    const run = new Run([mkEnc('a'), mkEnc('b')], DECK, 42, POOL);
    run.recordLose();
    expect(run.status).toBe('lost');
  });

  it('beginDraft offers 3 distinct pool cards', () => {
    const run = new Run([mkEnc('a')], DECK, 42, POOL);
    const choices = run.beginDraft();
    expect(choices.length).toBe(3);
    expect(new Set(choices).size).toBe(3);
    for (const c of choices) expect(POOL).toContain(c);
  });
});