import type { EncounterDef } from '../core/types';
import { ENCOUNTERS } from './encounters';
import { ZONE1_DRAFT_POOL, ZONE2_DRAFT_POOL } from './draftPools';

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

/** Zone 2 — the city park gauntlet. */
export const ZONE_2: ZoneDef = {
  id: 2,
  name: 'The City Park',
  encounters: [ENCOUNTERS.z2e1, ENCOUNTERS.z2e2, ENCOUNTERS.z2e3],
  draftPool: ZONE2_DRAFT_POOL,
};

export const ZONES: ZoneDef[] = [ZONE_1, ZONE_2];

/** All encounters across every zone, in order (the full run gauntlet). */
export function runEncounters(): EncounterDef[] {
  return ZONES.flatMap((z) => z.encounters);
}

/** Union of every zone's draft pool (deduped). */
export function runDraftPool(): string[] {
  return [...new Set(ZONES.flatMap((z) => z.draftPool))];
}

export function zoneName(zoneId: number): string {
  return ZONES.find((z) => z.id === zoneId)?.name ?? '';
}