import { RNG } from './rng';
import { Battle } from './battle';
import { WALL } from '../config/constants';
import { generateMap, reachable } from './mapgen';
import type { MapNode, MapState, NodeType } from './mapgen';
import { MAP_ROWS, MAP_WEIGHTS } from '../config/map';
import type { EncounterDef } from './types';

export type RunStatus = 'playing' | 'won' | 'lost';

/**
 * A run = a seeded gauntlet of encounters. The deck and Back Wall HP persist
 * across encounters; the board / hand / Keys reset each encounter (GDD §3.5, §7).
 * Permadeath: wall at 0 ends the run; clearing the last encounter wins it.
 */
export class Run {
  readonly encounters: readonly EncounterDef[];
  readonly draftPool: readonly string[];
  readonly seed: number;

  deck: string[];
  wallHp: number;
  encounterIndex = 0;
  status: RunStatus = 'playing';
  draftChoices: string[] | null = null;
  map: MapState;
  pendingNodeType: NodeType | null = null;
  /** Battles completed (drives which encounter the next fight uses). */
  battlesFought = 0;
  /** Persistent Keys banked from leftover battle Keys, spent at shops. */
  keys = 0;
  /** Passive artifacts owned for the run. */
  artifacts: string[] = [];
  /** True once the opening 1-of-3 starter artifact has been claimed. */
  starterChosen = false;
  shopVisits = 0;

  get maxWallHp(): number {
    return WALL.maxHp + (this.artifacts.includes('plating') ? 25 : 0);
  }

  addArtifact(id: string): void {
    if (this.artifacts.includes(id)) return;
    this.artifacts.push(id);
    if (id === 'plating') this.wallHp = Math.min(this.maxWallHp, this.wallHp + 25);
  }

  private readonly rng: RNG;

  constructor(
    encounters: readonly EncounterDef[],
    deck: readonly string[],
    seed: number,
    draftPool: readonly string[],
  ) {
    this.encounters = encounters;
    this.draftPool = draftPool;
    this.deck = [...deck];
    this.wallHp = WALL.maxHp;
    this.seed = seed >>> 0;
    // Separate RNG stream from per-battle streams so drafts are reproducible.
    this.rng = new RNG((this.seed ^ 0x9e3779b9) >>> 0);
    this.map = generateMap(
      (this.seed ^ 0x51ed270b) >>> 0,
      MAP_ROWS,
      encounters.length, // row 0 is the starter node; every fight lives in rows 1..n-2
      MAP_WEIGHTS,
    );
  }

  get currentNode(): MapNode {
    return this.map.nodes.find((n) => n.id === this.map.currentId)!;
  }

  reachableNodes(): MapNode[] {
    return reachable(this.map);
  }

  /** Move the player along a map edge; returns false if not adjacent. */
  chooseNode(id: number): boolean {
    if (this.map.currentId < 0) {
      const ok = this.map.nodes.some((n) => n.row === 0 && n.id === id);
      if (!ok) return false;
    } else if (!this.currentNode.edges.includes(id)) {
      return false;
    }
    this.map.currentId = id;
    this.pendingNodeType = this.map.nodes.find((n) => n.id === id)!.type;
    return true;
  }

  get currentEncounter(): EncounterDef {
    return this.encounters[this.encounterIndex];
  }

  /** The encounter the next fight will use (boss node = zone finale). */
  get battleEncounter(): EncounterDef {
    if (this.pendingNodeType === 'boss') return this.encounters[this.encounters.length - 1];
    return this.encounters[Math.min(this.battlesFought, this.encounters.length - 1)];
  }

  get isLastEncounter(): boolean {
    return this.encounterIndex >= this.encounters.length - 1;
  }

  get isDrafting(): boolean {
    return this.draftChoices !== null;
  }

  /** Fresh Battle for the current encounter, carrying the run's deck + wall HP. */
  createBattle(): Battle {
    const battleSeed = (this.seed + this.battlesFought * 0x9e3779b1) >>> 0;
    return new Battle(this.battleEncounter, this.deck, battleSeed, this.wallHp, this.artifacts);
  }

  /**
   * Record a won encounter. Returns true if a draft should follow; false means
   * the run is complete (the boss node was just cleared).
   */
  recordWin(wallHp: number): boolean {
    this.wallHp = wallHp;
    if (this.pendingNodeType === 'boss') {
      this.status = 'won';
      return false;
    }
    this.battlesFought += 1;
    return true;
  }

  recordLose(): void {
    this.status = 'lost';
  }

  /** Deal 3 distinct draft choices and enter drafting. */
  beginDraft(): string[] {
    const pool = [...this.draftPool];
    const choices: string[] = [];
    while (choices.length < 3 && pool.length > 0) {
      const i = this.rng.int(0, pool.length - 1);
      choices.push(pool[i]);
      pool.splice(i, 1);
    }
    this.draftChoices = choices;
    return choices;
  }

  /** Add a drafted card to the deck. */
  pickAdd(cardId: string): void {
    this.deck.push(cardId);
    this.draftChoices = null;
  }

  /** Remove one copy of a card (thinning). */
  pickThin(cardId: string): void {
    const i = this.deck.indexOf(cardId);
    if (i >= 0) this.deck.splice(i, 1);
    this.draftChoices = null;
  }
}