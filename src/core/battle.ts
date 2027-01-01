import { GRID, HAND, KEYS, WALL } from '../config/constants';
import { ANIMALS } from '../config/animals';
import { ALIENS } from '../config/aliens';
import { getCardDef } from '../config/registry';
import { getTier, canMerge } from './merge';
import { Grid } from './grid';
import { RNG } from './rng';
import { buildDeck, createHandState, drawCard, playFromHand, toDiscard } from './hand';
import type {
  AlienEntity,
  AnimalDef,
  AnimalEntity,
  BattleStatus,
  EncounterDef,
  GameEvent,
  HandState,
  KeyDropEntity,
  ProjectileEntity,
  SpellDef,
  TierDef,
  WaveSpawn,
} from './types';

export interface PlayCheck {
  ok: boolean;
  reason?: string;
}

/**
 * The headless game. Owns all battle state and advances it with a fixed dt.
 * Zero Phaser imports — unit-testable and simulatable. The Phaser layer
 * (BattleScene) renders this state and forwards input; it drains `events`
 * each frame for juice (particles, floats, sounds).
 */
export class Battle {
  readonly encounter: EncounterDef;
  readonly rng: RNG;
  readonly grid = new Grid();

  time = 0;
  status: BattleStatus = 'playing';
  keys: number;
  wallHp: number;
  drawInterval: number;

  animals: AnimalEntity[] = [];
  aliens: AlienEntity[] = [];
  projectiles: ProjectileEntity[] = [];
  keyDrops: KeyDropEntity[] = [];
  hand: HandState;
  events: GameEvent[] = [];

  private nextId = 1;
  private waveIndex = 0;
  private pending: { alien: string; group: WaveSpawn; index: number; time: number }[] = [];
  private lastLaneAt: number[] = [-99, -99, -99, -99, -99];
  private skyDropTimer: number;

  constructor(
    encounter: EncounterDef,
    collection: readonly string[],
    seed: number,
    initialWallHp: number = WALL.maxHp,
    artifacts: readonly string[] = [],
  ) {
    this.encounter = encounter;
    this.rng = new RNG(seed);
    this.keys = encounter.startingKeys + (artifacts.includes('tip_jar') ? 25 : 0);
    this.wallHp = initialWallHp;
    const deck = buildDeck(collection, this.rng);
    this.drawInterval = HAND.drawInterval * (artifacts.includes('coffee') ? 0.8 : 1);
    this.hand = createHandState(deck, HAND.startHand + (artifacts.includes('whistle') ? 1 : 0));
    this.hand.drawTimer = this.drawInterval; // first draw after a full interval
    this.skyDropTimer = this.rng.range(
      encounter.dropInterval[0],
      encounter.dropInterval[1],
    );
  }

  // ---------------------------------------------------------------- tick
  tick(dt: number): void {
    if (this.status !== 'playing') return;
    this.time += dt;
    this.updateDraw(dt);
    this.updateSkyDrops(dt);
    this.updateWaves();
    this.releasePending();
    this.updateAliens(dt);
    this.updateAnimals(dt);
    this.updateProjectiles(dt);
    this.updateKeyDrops(dt);
    this.cleanup();
    this.checkEnd();
  }

  /** Drain queued events for the renderer (call once per frame). */
  drainEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  get wavesSpawned(): number {
    return this.waveIndex;
  }

  get totalWaves(): number {
    return this.encounter.waves.length;
  }

  // ------------------------------------------------------------- systems
  private updateDraw(dt: number): void {
    if (this.hand.hand.length >= HAND.maxHand) return; // paused while hand full
    this.hand.drawTimer -= dt;
    if (this.hand.drawTimer <= 0) {
      const drawn = drawCard(this.hand, this.rng, HAND.maxHand);
      this.hand.drawTimer = drawn ? this.drawInterval : 0; // hold at 0 if nothing to draw
    }
  }

  private updateSkyDrops(dt: number): void {
    this.skyDropTimer -= dt;
    if (this.skyDropTimer <= 0) {
      this.spawnKeyDrop();
      this.skyDropTimer = this.rng.range(
        this.encounter.dropInterval[0],
        this.encounter.dropInterval[1],
      );
    }
  }

  private updateWaves(): void {
    if (this.waveIndex >= this.encounter.waves.length) return;
    const wave = this.encounter.waves[this.waveIndex];
    if (this.time < wave.at) return;
    // Queue members for staggered release instead of popping the whole wave at once.
    for (const spawn of wave.spawns) {
      const gap = spawn.gap ?? (wave.big ? 0.45 : spawn.count > 1 ? 0.9 : 0);
      for (let i = 0; i < spawn.count; i++) {
        this.pending.push({ alien: spawn.alien, group: spawn, index: i, time: wave.at + i * gap });
      }
    }
    this.waveIndex++;
  }

  private releasePending(): void {
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i];
      if (this.time < p.time) continue;
      this.pending.splice(i, 1);
      this.spawnAlien(p.alien, this.chooseLane(p.group, p.index));
    }
  }

  // Pick a lane, avoiding one that just released so a wave spreads across columns.
  private chooseLane(group: WaveSpawn, index: number): number {
    let lane: number;
    if (group.lanes && group.lanes.length) lane = group.lanes[index % group.lanes.length];
    else lane = this.rng.int(0, GRID.rows - 1);
    if (this.time - this.lastLaneAt[lane] < 0.5) {
      for (let k = 0; k < GRID.rows; k++) {
        const alt = (lane + 1 + k) % GRID.rows;
        if (this.time - this.lastLaneAt[alt] >= 0.5) {
          lane = alt;
          break;
        }
      }
    }
    this.lastLaneAt[lane] = this.time;
    return lane;
  }

  private updateAliens(dt: number): void {
    for (const alien of this.aliens) {
      if (!alien.landed) {
        alien.landTimer -= dt;
        if (alien.landTimer <= 0) alien.landed = true;
        else continue; // still in the saucer: hold position, take no damage
      }
      if (alien.stunned > 0) {
        alien.stunned -= dt;
        continue;
      }
      const def = ALIENS[alien.alienId];
      const col = Math.floor(alien.x);
      const target = this.grid.at(col, alien.row);

      if (target && target.hp > 0) {
        const tdef = ANIMALS[target.cardId];
        if (tdef.special === 'mine' && target.burrowed) {
          this.triggerTrap(target, alien);
          continue; // alien got pulled under; skip move/eat this tick
        }
        // eat
        alien.eating = target.id;
        alien.biteTimer -= dt;
        if (alien.biteTimer <= 0) {
          this.damageAnimal(target, def.damage);
          alien.biteTimer = def.biteInterval ?? 0.6;
        }
      } else {
        alien.eating = 0;
        alien.x -= def.speed * dt;
        if (alien.x < -0.5) this.leak(alien);
      }
    }
  }

  private updateAnimals(dt: number): void {
    for (const a of this.animals) {
      if (a.stunned && a.stunned > 0) {
        a.stunned -= dt;
        continue;
      }
      const def = ANIMALS[a.cardId];
      const tier = getTier(a.cardId, a.tier);

      if (def.role === 'producer' && def.produce) {
        a.produceTimer = (a.produceTimer ?? def.produce.interval) - dt;
        if (a.produceTimer <= 0) {
          const amount = Math.round(def.produce.amount * (tier?.produceMult ?? 1));
          // Don't stack a second found-Key on a tile that already has one.
          const occupied = this.keyDrops.some(
            (k) => k.row === a.row && Math.floor(k.col) === a.col,
          );
          if (occupied) {
            a.produceTimer = 1; // retry soon once the tile is cleared
          } else {
            // The monkey "finds" a Key and drops it on its own tile; it never
            // expires, it just blocks further spawns until collected.
            this.keyDrops.push({
              id: this.nextId++,
              col: a.col + 0.5,
              row: a.row,
              amount,
              life: Infinity,
            });
            this.events.push({ type: 'keyProduced', amount, col: a.col, row: a.row });
            a.produceTimer = def.produce.interval;
          }
        }
      }

      if (def.role === 'shooter' && def.damage) {
        const hasTarget = this.aliens.some(
          (al) => al.row === a.row && al.hp > 0 && al.x > a.col,
        );
        if (hasTarget) {
          a.fireTimer = (a.fireTimer ?? 0) - dt;
          if (a.fireTimer <= 0) {
            this.spawnProjectile(a, def, tier);
            const rate = (def.fireRate ?? 1) * (tier?.fireRateMult ?? 1);
            a.fireTimer = 1 / rate;
          }
        } else {
          a.fireTimer = 0; // ready to fire the moment a target appears
        }
      }

      if (def.special === 'mine' && !a.armed) {
        a.armTimer = (a.armTimer ?? def.armTime ?? 12) - dt;
        if (a.armTimer <= 0) {
          a.armed = true;
          a.burrowed = true; // dug it: Henry hops into his hole
        }
      }

      if (def.meleeDamage) {
        // Hedge-knight wall: slow slashes at the nearest alien in his cell or
        // the cells ahead of it (T2 reach extends the arc by one more cell).
        const range = (def.meleeRange ?? 1) + (tier?.reach ? 1 : 0);
        let target: AlienEntity | null = null;
        for (const al of this.aliens) {
          if (al.row !== a.row || al.hp <= 0 || !al.landed) continue;
          const off = Math.floor(al.x) - a.col;
          if (off < 0 || off > range) continue;
          if (!target || al.x < target.x) target = al;
        }
        a.meleeTimer = (a.meleeTimer ?? 0) - dt;
        if (target) {
          if (a.meleeTimer <= 0) {
            this.meleeHit(a, target, tier);
            a.meleeTimer = def.meleeInterval ?? 1.6;
          }
        } else {
          a.meleeTimer = 0; // ready to swing the moment a target steps in
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      p.x += p.speed * dt;
      for (const al of this.aliens) {
        if (al.row === p.row && al.hp > 0 && !p.hit.includes(al.id)) {
          if (p.x >= al.x - 0.25 && p.x <= al.x + 0.35) {
            this.damageAlien(al, p.damage);
            p.hit.push(al.id);
            if (!p.piercing) {
              p.dead = true;
              break;
            }
          }
        }
      }
      if (p.x > GRID.cols + 1) p.dead = true;
    }
  }

  private updateKeyDrops(dt: number): void {
    for (const k of this.keyDrops) k.life -= dt;
    this.keyDrops = this.keyDrops.filter((k) => k.life > 0);
  }

  private cleanup(): void {
    this.aliens = this.aliens.filter((a) => a.hp > 0);
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  private checkEnd(): void {
    if (this.status !== 'playing') return;
    if (this.wallHp <= 0) {
      this.status = 'lost';
      this.events.push({ type: 'lost' });
      return;
    }
    const allWavesSpawned = this.waveIndex >= this.encounter.waves.length;
    if (allWavesSpawned && this.aliens.length === 0) {
      this.status = 'won';
      this.events.push({ type: 'won' });
    }
  }

  // ------------------------------------------------------------- actions
  private spawnAlien(alienId: string, row: number): void {
    const def = ALIENS[alienId];
    this.aliens.push({
      id: this.nextId++,
      alienId,
      x: GRID.cols - 0.5,
      row,
      hp: def.hp,
      maxHp: def.hp,
      shield: def.shield ?? 0,
      maxShield: def.shield ?? 0,
      biteTimer: 0,
      eating: 0,
      stunned: 0,
      landed: false,
      landTimer: 4,
    });
  }

  // Called by the renderer when the saucer beam fires; until then the alien
  // is held (no move, no damage) so it can't be shot while still in transit.
  landAlien(id: number): void {
    const a = this.aliens.find((x) => x.id === id);
    if (a) a.landed = true;
  }

  private randomLanes(count: number): number[] {
    const lanes: number[] = [];
    for (let i = 0; i < count; i++) lanes.push(this.rng.int(0, GRID.rows - 1));
    return lanes;
  }

  private spawnKeyDrop(): void {
    this.keyDrops.push({
      id: this.nextId++,
      col: this.rng.int(0, GRID.cols - 1) + 0.5, // snapped to a cell center
      row: this.rng.int(0, GRID.rows - 1),
      amount: KEYS.skyDropAmount,
      life: KEYS.skyDropLife,
    });
  }

  private spawnProjectile(
    a: AnimalEntity,
    def: AnimalDef,
    tier: TierDef | undefined,
  ): void {
    this.projectiles.push({
      id: this.nextId++,
      x: a.col + 0.6,
      row: a.row,
      fromCol: a.col,
      fromRow: a.row,
      damage: (def.damage ?? 20) * (tier?.dmgMult ?? 1),
      speed: 7,
      piercing: tier?.ability === 'piercing',
      hit: [],
      dead: false,
    });
  }

  /** Henry's trapdoor: the alien standing on the hole gets pulled under and
   *  Henry burrows away deep — the hole closes behind him. One trap, one use. */
  private triggerTrap(henry: AnimalEntity, alien: AlienEntity): void {
    const def = ANIMALS[henry.cardId];
    const tier = getTier(henry.cardId, henry.tier);
    const dmg = (def.trapDamage ?? 900) * (tier?.dmgMult ?? 1);
    this.events.push({ type: 'trapdoor', col: henry.col, row: henry.row });
    this.damageAlien(alien, dmg);
    this.removeAnimal(henry);
  }

  /** Sir Reggy's sword slash: damage the target; T3 shield bash also knocks
   *  it back a cell and stuns it briefly (clamped so nobody leaves the board). */
  private meleeHit(wielder: AnimalEntity, al: AlienEntity, tier: TierDef | undefined): void {
    const def = ANIMALS[wielder.cardId];
    const dmg = (def.meleeDamage ?? 45) * (tier?.dmgMult ?? 1);
    this.events.push({ type: 'melee', col: wielder.col, row: wielder.row, targetId: al.id });
    if (tier?.ability === 'knockback' && al.landed) {
      al.x = Math.min(al.x + 1, GRID.cols - 0.5);
      al.stunned = Math.max(al.stunned, 0.5);
      al.eating = 0;
    }
    this.damageAlien(al, dmg);
  }

  private damageAlien(alien: AlienEntity, dmg: number): void {
    if (alien.hp <= 0) return;
    if (!alien.landed) return; // can't be shot mid-drop
    if (alien.shield > 0) {
      const absorbed = Math.min(alien.shield, dmg);
      alien.shield -= absorbed;
      dmg -= absorbed;
    }
    if (dmg > 0) alien.hp -= dmg;
    if (alien.hp <= 0) {
      alien.hp = 0;
      this.events.push({ type: 'alienDied', alienId: alien.alienId, row: alien.row });
    }
  }

  private damageAnimal(animal: AnimalEntity, dmg: number): void {
    if (animal.hp <= 0) return;
    animal.hp -= dmg;
    if (animal.hp <= 0) {
      animal.hp = 0;
      this.events.push({ type: 'animalDied', col: animal.col, row: animal.row });
      this.removeAnimal(animal);
    }
  }

  private removeAnimal(animal: AnimalEntity): void {
    this.grid.remove(animal.col, animal.row);
    const idx = this.animals.indexOf(animal);
    if (idx !== -1) this.animals.splice(idx, 1);
  }

  private leak(alien: AlienEntity): void {
    this.wallHp = Math.max(0, this.wallHp - WALL.leakDamage);
    this.events.push({ type: 'leak', row: alien.row });
    alien.hp = 0; // cleanup removes it
  }

  // ------------------------------------------------------- input / queries
  getAnimalAt(col: number, row: number): AnimalEntity | null {
    return this.grid.at(col, row);
  }

  canPlayAt(uid: number, col: number, row: number): PlayCheck {
    const card = this.hand.hand.find((c) => c.uid === uid);
    if (!card) return { ok: false, reason: 'Card not in hand' };
    const def = getCardDef(card.cardId);
    if (!def) return { ok: false, reason: 'Unknown card' };
    if (this.keys < def.cost) return { ok: false, reason: 'Not enough Keys' };
    if (!this.grid.inBounds(col, row)) return { ok: false, reason: 'Off the grid' };
    if (def.type === 'animal' && !this.grid.isEmpty(col, row)) {
      return { ok: false, reason: 'Cell occupied' };
    }
    return { ok: true };
  }

  /** Play a card from hand onto (col,row). Spends Keys; animal→board, spell→effect. */
  playAt(uid: number, col: number, row: number): boolean {
    if (!this.canPlayAt(uid, col, row).ok) return false;
    const card = this.hand.hand.find((c) => c.uid === uid)!;
    const def = getCardDef(card.cardId)!;
    this.keys -= def.cost;
    playFromHand(this.hand, uid);
    this.events.push({ type: 'cardPlayed', cardId: card.cardId });
    if (def.type === 'animal') this.placeAnimal(card.cardId, col, row);
    else this.castSpell(def, col, row);
    toDiscard(this.hand, card);
    return true;
  }

  private placeAnimal(cardId: string, col: number, row: number): void {
    const def = ANIMALS[cardId];
    const animal: AnimalEntity = {
      id: this.nextId++,
      cardId,
      tier: 1,
      col,
      row,
      hp: def.hp,
      maxHp: def.hp,
      produceTimer: def.produce ? def.produce.interval : undefined,
      fireTimer: 0,
      armTimer: def.special === 'mine' ? def.armTime : undefined,
      armed: false,
      stunned: 0,
    };
    this.grid.place(animal);
    this.animals.push(animal);
    this.events.push({ type: 'animalPlaced', col, row, cardId });
  }

  private castSpell(def: SpellDef, col: number, row: number): void {
    if (def.effect === 'gas') {
      const r = def.radius ?? 1;
      const dmg = def.value ?? 900;
      const stun = def.stun ?? 3;
      this.events.push({ type: 'gas', col, row, radius: r });
      for (const al of this.aliens) {
        const ac = Math.floor(al.x);
        if (Math.abs(ac - col) <= r && Math.abs(al.row - row) <= r) {
          this.damageAlien(al, dmg);
          if (al.hp > 0) al.stunned = stun;
        }
      }
    } else if (def.effect === 'draw') {
      const n = def.value ?? 1;
      for (let i = 0; i < n; i++) drawCard(this.hand, this.rng, HAND.maxHand);
    } else if (def.effect === 'repair') {
      this.wallHp = Math.min(WALL.maxHp, this.wallHp + (def.value ?? 20));
    }
  }

  canMergeAt(fromCol: number, fromRow: number, toCol: number, toRow: number): boolean {
    const a = this.grid.at(fromCol, fromRow);
    const b = this.grid.at(toCol, toRow);
    return !!a && !!b && canMerge(a, b);
  }

  /** Fuse `from` into adjacent identical `to`; the result lands on `to`'s cell. */
  mergeAt(fromCol: number, fromRow: number, toCol: number, toRow: number): boolean {
    if (!this.canMergeAt(fromCol, fromRow, toCol, toRow)) return false;
    const a = this.grid.at(fromCol, fromRow)!;
    const b = this.grid.at(toCol, toRow)!;
    this.removeAnimal(a);
    b.tier += 1;
    const def = ANIMALS[b.cardId];
    const tier = getTier(b.cardId, b.tier);
    b.maxHp = Math.round(def.hp * (tier?.hpMult ?? 1));
    b.hp = b.maxHp; // merging fully heals the evolved form
    this.events.push({
      type: 'merged',
      col: toCol,
      row: toRow,
      tier: b.tier,
      cardId: b.cardId,
    });
    return true;
  }

  /** Collect a sky Key drop sitting in (col,row). Returns true if one was there. */
  tryCollectKeyAt(col: number, row: number): boolean {
    // Generous pickup: grab the nearest drop within ~1.2 cells of the tap.
    let idx = -1;
    let best = 1.2;
    for (let i = 0; i < this.keyDrops.length; i++) {
      const d = Math.hypot(this.keyDrops[i].col - col, this.keyDrops[i].row - row);
      if (d < best) {
        best = d;
        idx = i;
      }
    }
    if (idx === -1) return false;
    const k = this.keyDrops[idx];
    this.keys += k.amount;
    this.events.push({ type: 'keyCollected', amount: k.amount, col: k.col, row: k.row });
    this.keyDrops.splice(idx, 1);
    return true;
  }
}