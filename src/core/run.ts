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
      Math.max(0, encounters.length - 2),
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
    const cur = this.currentNode;
    if (!cur.edges.includes(id)) return false;
    this.map.currentId = id;
    this.pendingNodeType = this.map.nodes.find((n) => n.id === id)!.type;
    return true;
  }

  get currentEncounter(): EncounterDef {
    return this.encounters[this.encounterIndex];
  }

  get isLastEncounter(): boolean {
    return this.encounterIndex >= this.encounters.length - 1;
  }

  get isDrafting(): boolean {
    return this.draftChoices !== null;
  }

  /** Fresh Battle for the current encounter, carrying the run's deck + wall HP. */
  createBattle(): Battle {
    const battleSeed = (this.seed + this.encounterIndex * 0x9e3779b1) >>> 0;
    return new Battle(this.currentEncounter, this.deck, battleSeed, this.wallHp);
  }

  /**
   * Record a won encounter. Returns true if a draft should follow (more
   * encounters remain); false means the run is complete (won).
   */
  recordWin(wallHp: number): boolean {
    this.wallHp = wallHp;
    if (this.isLastEncounter) {
      this.status = 'won';
      return false;
    }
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

  /** Add a drafted card to the deck and advance to the next encounter. */
  pickAdd(cardId: string): void {
    this.deck.push(cardId);
    this.draftChoices = null;
    this.encounterIndex += 1;
  }

  /** Remove one copy of a card (thinning) and advance to the next encounter. */
  pickThin(cardId: string): void {
    const i = this.deck.indexOf(cardId);
    if (i >= 0) this.deck.splice(i, 1);
    this.draftChoices = null;
    this.encounterIndex += 1;
  }
}