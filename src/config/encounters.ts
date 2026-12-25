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

/** Zone 1, Encounter 2 — pressure ramps: more lanes, shielded pushes. */
export const ENCOUNTER_Z1E2: EncounterDef = {
  id: 'z1e2',
  zone: 1,
  startingKeys: 100,
  dropInterval: [7, 9],
  waves: [
    { at: 12, spawns: [{ alien: 'zookie', count: 2, lanes: [1, 3] }] },
    { at: 22, spawns: [{ alien: 'skitter_gleep', count: 2, lanes: [0, 4] }] },
    {
      at: 34,
      spawns: [
        { alien: 'zookie', count: 2, lanes: [0, 4] },
        { alien: 'tinhead', count: 1, lanes: [2] },
      ],
    },
    { at: 48, spawns: [{ alien: 'skitter_gleep', count: 3, lanes: [1, 2, 3] }] },
    {
      at: 58,
      spawns: [
        { alien: 'tinhead', count: 2, lanes: [1, 3] },
        { alien: 'zookie', count: 2, lanes: [0, 4] },
      ],
    },
    { at: 70, spawns: [{ alien: 'brute_gleep', count: 1, lanes: [2] }] },
    {
      at: 84,
      big: true,
      spawns: [
        { alien: 'zookie', count: 3, lanes: [0, 2, 4] },
        { alien: 'tinhead', count: 2, lanes: [1, 3] },
        { alien: 'skitter_gleep', count: 2, lanes: [1, 3] },
      ],
    },
  ],
  intro: 'They found the fence. Hold the line.',
};

/** Zone 1, Encounter 3 — the zone finale. */
export const ENCOUNTER_Z1E3: EncounterDef = {
  id: 'z1e3',
  zone: 1,
  startingKeys: 125,
  dropInterval: [6, 8],
  waves: [
    { at: 10, spawns: [{ alien: 'zookie', count: 3, lanes: [0, 2, 4] }] },
    { at: 20, spawns: [{ alien: 'skitter_gleep', count: 3, lanes: [0, 2, 4] }] },
    {
      at: 30,
      spawns: [
        { alien: 'tinhead', count: 2, lanes: [1, 3] },
        { alien: 'zookie', count: 2, lanes: [0, 4] },
      ],
    },
    {
      at: 42,
      spawns: [
        { alien: 'brute_gleep', count: 1, lanes: [2] },
        { alien: 'skitter_gleep', count: 2, lanes: [0, 4] },
      ],
    },
    {
      at: 52,
      spawns: [
        { alien: 'zookie', count: 3, lanes: [1, 2, 3] },
        { alien: 'tinhead', count: 2, lanes: [0, 4] },
      ],
    },
    { at: 64, spawns: [{ alien: 'brute_gleep', count: 2, lanes: [1, 3] }] },
    {
      at: 76,
      big: true,
      spawns: [
        { alien: 'zookie', count: 4, lanes: [0, 1, 3, 4] },
        { alien: 'tinhead', count: 3, lanes: [1, 2, 3] },
        { alien: 'skitter_gleep', count: 3, lanes: [0, 2, 4] },
      ],
    },
  ],
  intro: 'Final push — the whole Gleep column is here.',
};

export const ENCOUNTERS: Record<string, EncounterDef> = {
  z1e1: TUTORIAL_ENCOUNTER,
  z1e2: ENCOUNTER_Z1E2,
  z1e3: ENCOUNTER_Z1E3,
};