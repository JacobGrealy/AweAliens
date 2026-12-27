import { describe, it, expect } from 'vitest';
import { Run } from '../src/core/run';
import { runEncounters, runDraftPool, zoneName, ZONES } from '../src/config/zones';

const DECK = [
  'chip_chipmunk', 'scamper_monkey', 'reggy_armadillo', 'henry_groundhog', 'skunk_gas',
  'chip_chipmunk', 'scamper_monkey', 'reggy_armadillo', 'henry_groundhog', 'skunk_gas',
];

describe('zones', () => {
  it('ships two zones with three encounters each', () => {
    expect(ZONES.length).toBe(2);
    expect(runEncounters().length).toBe(6);
  });

  it('zoneName maps zone ids to display names', () => {
    expect(zoneName(1)).toBe('The Backyard Zoo');
    expect(zoneName(2)).toBe('The City Park');
  });

  it('a full run spans both zones and wins after the last encounter', () => {
    const run = new Run(runEncounters(), DECK, 7, runDraftPool());
    expect(run.encounters.length).toBe(6);
    let guard = 0;
    while (run.status === 'playing' && guard++ < 20) {
      const b = run.createBattle();
      if (run.battlesFought === run.encounters.length - 1) run.pendingNodeType = 'boss';
      const needsDraft = run.recordWin(b.wallHp);
      if (!needsDraft) break;
      run.beginDraft();
      run.pickAdd(run.draftChoices![0]);
    }
    expect(run.status).toBe('won');
    expect(run.battlesFought).toBe(5); // boss win doesn't advance the counter
    expect(run.deck.length).toBe(10 + 5); // one add per draft between the 6 encounters
  });
});