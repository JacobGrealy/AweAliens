import type { EncounterDef } from '../core/types';
import { ENCOUNTERS } from './encounters';
import { ZONE1_DRAFT_POOL } from './draftPools';

export interface ZoneDef {
  id: number;
  name: string;
  encounters: EncounterDef[];
  draftPool: string[];
}

/** Zone 1 — the backyard zoo gauntlet: three escalating encounters. */
export const ZONE_1: ZoneDef = {
  id: 1,
  name: 'The Backyard Zoo',
  encounters: [ENCOUNTERS.z1e1, ENCOUNTERS.z1e2, ENCOUNTERS.z1e3],
  draftPool: ZONE1_DRAFT_POOL,
};

export const ZONES: ZoneDef[] = [ZONE_1];