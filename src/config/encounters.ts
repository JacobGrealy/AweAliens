import type { EncounterDef } from '../core/types';

/** Zone 1, Encounter 1 — the scripted tutorial. */
export const TUTORIAL_ENCOUNTER: EncounterDef = {
  id: 'z1e1',
  zone: 1,
  startingKeys: 75,
  dropInterval: [8, 10],
  waves: [
    { at: 14, spawns: [{ alien: 'zookie', count: 1, lanes: [2] }] },
    { at: 38, spawns: [{ alien: 'zookie', count: 2, lanes: [1, 3] }] },
    {
      at: 64,
      spawns: [
        { alien: 'tinhead', count: 1, lanes: [2] },
        { alien: 'zookie', count: 2, lanes: [0, 4] },
      ],
    },
    {
      at: 92,
      big: true,
      spawns: [
        { alien: 'zookie', count: 3, lanes: [0, 1, 2] },
        { alien: 'tinhead', count: 2, lanes: [3, 4] },
      ],
    },
  ],
  intro:
    'The Gleep are coming! Draw cards, play animals with Keys, and merge identical pairs.',
};

export const ENCOUNTERS: Record<string, EncounterDef> = {
  z1e1: TUTORIAL_ENCOUNTER,
};