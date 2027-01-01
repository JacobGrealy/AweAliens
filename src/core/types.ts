// Shared interfaces for the engine-agnostic core (zero Phaser imports).

// ---- Cards ----
export type CardType = 'animal' | 'spell';
export type Rarity = 'common' | 'rare' | 'epic';

export interface CardBase {
  id: string;
  name: string;
  cost: number; // Keys to play
  rarity: Rarity;
  sprite: string;
  almanac?: string;
}

export type AnimalRole =
  | 'producer'
  | 'shooter'
  | 'wall'
  | 'mine'
  | 'slower'
  | 'chomper'
  | 'antiAir';

export interface AnimalDef extends CardBase {
  type: 'animal';
  role: AnimalRole;
  hp: number;
  damage?: number;
  fireRate?: number; // shots per second
  produce?: { amount: number; interval: number };
  special?: 'mine' | 'gas';
  armTime?: number; // mines: seconds to dig before Henry goes under
  trapDamage?: number; // mines: trapdoor pull-in damage (single target)
  meleeDamage?: number; // melee walls: damage per swing
  meleeInterval?: number; // melee walls: seconds between swings
  meleeRange?: number; // melee walls: cells ahead targeted (0 = his own cell)
}

export type SpellEffect = 'gas' | 'draw' | 'repair';

export interface SpellDef extends CardBase {
  type: 'spell';
  effect: SpellEffect;
  value?: number;
  target: 'cell' | 'lane' | 'global';
  radius?: number; // gas, in cells
  stun?: number; // seconds
}

export type CardDef = AnimalDef | SpellDef;

// ---- Merge tiers ----
export interface TierDef {
  tier: number; // 1..5
  hpMult: number;
  dmgMult: number;
  fireRateMult?: number;
  produceMult?: number;
  ability?: 'piercing' | 'doubleProduce' | 'tripleProduce' | 'splash' | 'knockback';
  reach?: boolean; // melee walls: +1 cell of attack range
  sprite: string;
}

// ---- Aliens ----
export type AlienTrait =
  | 'flying'
  | 'burrower'
  | 'jumper'
  | 'vehicle'
  | 'beam'
  | 'boss';

export interface AlienDef {
  id: string;
  name: string;
  hp: number;
  shield?: number;
  speed: number; // cells per second, moving left
  damage: number; // per bite
  biteInterval?: number; // seconds between bites
  traits: AlienTrait[];
  sprite: string;
}

// ---- Waves / encounters ----
export interface WaveSpawn {
  alien: string;
  count: number;
  lanes?: number[]; // omitted = random lanes
  gap?: number; // seconds between consecutive members (staggered trickle)
}
export interface WaveDef {
  at: number; // seconds into the encounter
  spawns: WaveSpawn[];
  big?: boolean;
}
export interface EncounterDef {
  id: string;
  zone: number;
  startingKeys: number;
  dropInterval: [number, number]; // sky Key drops, min,max seconds
  waves: WaveDef[];
  intro?: string;
}

// ---- Hand / deck ----
export interface CardInstance {
  uid: number; // unique per card instance within a run
  cardId: string;
}
export interface HandState {
  hand: CardInstance[];
  deck: CardInstance[];
  discard: CardInstance[];
  drawTimer: number; // seconds until next draw
}

// ---- Core entities (engine-agnostic data) ----
export interface AnimalEntity {
  id: number;
  cardId: string;
  tier: number;
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  produceTimer?: number;
  fireTimer?: number;
  meleeTimer?: number;
  armTimer?: number;
  armed?: boolean;
  burrowed?: boolean; // mines: underground in the trapdoor hole, untargetable
  stunned?: number;
}

export interface AlienEntity {
  id: number;
  alienId: string;
  x: number; // float column position, moves left
  row: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  biteTimer: number;
  eating: number; // animal id being eaten, 0 if none
  stunned: number;
  landed: boolean; // false while riding the saucer beam: no move, no damage
  landTimer: number; // fallback auto-land seconds (headless/tests)
}

export interface ProjectileEntity {
  id: number;
  x: number;
  row: number;
  fromCol: number;
  fromRow: number;
  damage: number;
  speed: number; // cells/sec, moving right
  piercing: boolean;
  hit: number[]; // alien ids already hit (piercing)
  dead: boolean;
}

export interface KeyDropEntity {
  id: number;
  col: number; // float
  row: number;
  amount: number;
  life: number; // seconds until it disappears
}

// ---- Events (core -> renderer, drained each frame) ----
export type GameEvent =
  | { type: 'cardPlayed'; cardId: string }
  | { type: 'animalPlaced'; col: number; row: number; cardId: string }
  | { type: 'merged'; col: number; row: number; tier: number; cardId: string }
  | { type: 'keyCollected'; amount: number; col: number; row: number }
  | { type: 'keyProduced'; amount: number; col: number; row: number }
  | { type: 'trapdoor'; col: number; row: number }
  | { type: 'melee'; col: number; row: number; targetId: number }
  | { type: 'gas'; col: number; row: number; radius: number }
  | { type: 'leak'; row: number }
  | { type: 'alienDied'; alienId: string; row: number }
  | { type: 'animalDied'; col: number; row: number }
  | { type: 'won' }
  | { type: 'lost' };

export type BattleStatus = 'playing' | 'won' | 'lost';