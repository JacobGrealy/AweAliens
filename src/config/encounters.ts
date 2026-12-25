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

/** Zone 2 — the city park: tougher mixes, Brutes and Skitters lead the push. */
export const ENCOUNTER_Z2E1: EncounterDef = {
  id: 'z2e1',
  zone: 2,
  startingKeys: 100,
  dropInterval: [7, 9],
  waves: [
    { at: 10, spawns: [{ alien: 'skitter_gleep', count: 3, lanes: [0, 2, 4] }] },
    { at: 26, spawns: [{ alien: 'zookie', count: 3, lanes: [1, 2, 3] }] },
    {
      at: 44,
      spawns: [
        { alien: 'tinhead', count: 2, lanes: [0, 4] },
        { alien: 'skitter_gleep', count: 2, lanes: [1, 3] },
      ],
    },
    { at: 62, spawns: [{ alien: 'brute_gleep', count: 1, lanes: [2] }] },
    {
      at: 80,
      big: true,
      spawns: [
        { alien: 'zookie', count: 3, lanes: [0, 2, 4] },
        { alien: 'tinhead', count: 2, lanes: [1, 3] },
      ],
    },
  ],
  intro: 'The Gleep found the city park. Faster legs this time.',
};

export const ENCOUNTER_Z2E2: EncounterDef = {
  id: 'z2e2',
  zone: 2,
  startingKeys: 110,
  dropInterval: [6, 9],
  waves: [
    { at: 10, spawns: [{ alien: 'skitter_gleep', count: 4, lanes: [0, 1, 3, 4] }] },
    { at: 26, spawns: [{ alien: 'tinhead', count: 3, lanes: [0, 2, 4] }] },
    {
      at: 44,
      spawns: [
        { alien: 'brute_gleep', count: 1, lanes: [1] },
        { alien: 'skitter_gleep', count: 3, lanes: [2, 3, 4] },
      ],
    },
    {
      at: 62,
      spawns: [
        { alien: 'zookie', count: 4, lanes: [0, 1, 2, 4] },
        { alien: 'tinhead', count: 2, lanes: [2, 3] },
      ],
    },
    {
      at: 82,
      big: true,
      spawns: [
        { alien: 'brute_gleep', count: 2, lanes: [1, 3] },
        { alien: 'skitter_gleep', count: 3, lanes: [0, 2, 4] },
      ],
    },
  ],
  intro: 'Brutes on the lawn. Hold every lane.',
};

export const ENCOUNTER_Z2E3: EncounterDef = {
  id: 'z2e3',
  zone: 2,
  startingKeys: 125,
  dropInterval: [6, 8],
  waves: [
    { at: 8, spawns: [{ alien: 'skitter_gleep', count: 4, lanes: [0, 1, 3, 4] }] },
    { at: 22, spawns: [{ alien: 'tinhead', count: 3, lanes: [1, 2, 3] }] },
    {
      at: 38,
      spawns: [
        { alien: 'brute_gleep', count: 1, lanes: [2] },
        { alien: 'zookie', count: 3, lanes: [0, 1, 4] },
      ],
    },
    {
      at: 54,
      spawns: [
        { alien: 'skitter_gleep', count: 4, lanes: [0, 2, 3, 4] },
        { alien: 'tinhead', count: 2, lanes: [1, 3] },
      ],
    },
    { at: 70, spawns: [{ alien: 'brute_gleep', count: 2, lanes: [0, 4] }] },
    {
      at: 86,
      big: true,
      spawns: [
        { alien: 'zookie', count: 4, lanes: [0, 1, 3, 4] },
        { alien: 'tinhead', count: 3, lanes: [1, 2, 3] },
        { alien: 'brute_gleep', count: 2, lanes: [1, 3] },
        { alien: 'skitter_gleep', count: 3, lanes: [0, 2, 4] },
      ],
    },
  ],
  intro: 'Final stand at the park — everything they have.',
};

export const ENCOUNTERS: Record<string, EncounterDef> = {
  z1e1: TUTORIAL_ENCOUNTER,
  z1e2: ENCOUNTER_Z1E2,
  z1e3: ENCOUNTER_Z1E3,
  z2e1: ENCOUNTER_Z2E1,
  z2e2: ENCOUNTER_Z2E2,
  z2e3: ENCOUNTER_Z2E3,
};