# AweAliens — Technical Architecture

> Stack: **TypeScript (strict) + Phaser 3 + Vite**, tested with Vitest (logic) and Playwright (e2e), deployed as static files.

---

## 1. Stack Decision

| Option | Verdict |
|--------|---------|
| **Phaser 3 + Vite + TS** | ✅ **Chosen.** Mature 2D engine: scenes, tweens, input, particles, sound. Fast iteration, huge community, static deploy. |
| Vanilla Canvas | Rejected — we'd rebuild scene management, tweens, input, and asset loading by hand. |
| PixiJS | Rejected — renderer only; same rebuild problem as vanilla. |
| Kaplay / Excalibur | Rejected — promising but younger ecosystems; risk for a full-game ambition. |
| Unity (WebGL build) | Rejected — heavy payload, slow edit-build loop for a 2D lane game. |
| Godot (Web export) | Viable fallback, but weaker web-native tooling/CI story than a Vite app. |

**Principles:**
1. **Logic lives outside the engine.** All game rules — including the hand/deck/draw system — live in `src/core/` with zero Phaser imports → headless-testable and reusable by a balance simulator.
2. **Data drives content.** Cards, tiers, waves, decks, and runs are plain config objects. Adding content = config + sprite, not new code paths.
3. **Placeholder-first.** Code-generated textures and CC0 assets until real art exists; every placeholder tracked in a manifest.
4. **Deterministic by seed.** Every run (and every balance sim) is generated from a seed, so draws, drops, and draft offers are reproducible and shareable.

---

## 2. Project Layout

```
AweAliens/
├── docs/                    # this plan (GDD, architecture, roadmap)
├── public/
│   ├── sprites/             # per-unit + per-card PNGs (later: packed atlases)
│   ├── audio/               # music loops + sfx
│   └── fonts/
├── src/
│   ├── main.ts              # Phaser.Game bootstrap + config
│   ├── config/              # ★ data-driven balance (the heart of the game)
│   │   ├── constants.ts     # grid size, tick rate, key values, depths, HAND/WALL defaults
│   │   ├── animals.ts       # AnimalDef table (animal cards, T1 base forms)
│   │   ├── spells.ts        # SpellDef table (one-shot spell cards)
│   │   ├── tiers.ts         # per-species T1→T5 merge ladders
│   │   ├── aliens.ts        # AlienDef table
│   │   ├── deck.ts          # starter deck (card id → count) + deck rules
│   │   ├── draftPools.ts    # DraftCardDef pool (cards + thinning options)
│   │   └── runs/
│   │       ├── zone1.ts     # RunDef[] per zone (starting deck, encounters, draft pacing)
│   │       └── ...
│   ├── core/                # ⚙️ engine-agnostic rules (pure TS, unit-tested)
│   │   ├── types.ts         # shared interfaces
│   │   ├── grid.ts          # occupancy, placement validation
│   │   ├── economy.ts       # Key balance, sky drops, producer ticks
│   │   ├── hand.ts          # deck/hand/discard, draw timer, reshuffle, hand cap
│   │   ├── merge.ts         # tier-ladder resolution, merge validation
│   │   ├── waves.ts         # wave script evaluation/spawning decisions
│   │   ├── combat.ts        # damage, armor, slow/stun resolution
│   │   ├── wall.ts          # Back Wall HP, leak damage, run-over check
│   │   ├── draft.ts         # draft-offer generation (seeded, rarity-weighted) + thinning
│   │   └── run.ts           # run state, encounter progression, permadeath
│   ├── scenes/
│   │   ├── BootScene.ts     # preload + generate placeholder textures
│   │   ├── MenuScene.ts
│   │   ├── ZoneSelectScene.ts
│   │   ├── BattleScene.ts   # one encounter; orchestrates hand/grid/entities
│   │   ├── DraftScene.ts    # 1-of-3 card / thinning pick between encounters
│   │   ├── RunSummaryScene.ts # win/lose, meta-currency payout
│   │   └── overlays/        # PauseOverlay, etc.
│   ├── entities/            # Phaser-bound visuals wrapping core state
│   │   ├── Entity.ts        # base: id, lane, col, hp, state machine
│   │   ├── Animal.ts
│   │   ├── Alien.ts
│   │   ├── Projectile.ts
│   │   ├── KeyDrop.ts
│   │   └── CardView.ts      # a card rendered in the hand (draggable)
│   ├── systems/             # Phaser glue
│   │   ├── InputController.ts   # card drag→grid, merge drag, ghost preview
│   │   ├── RenderLayers.ts      # depth-sorted containers
│   │   └── Effects.ts           # particles, screen shake, hit flashes, merge glow
│   ├── ui/
│   │   ├── HandUI.ts        # the hand: cards, costs, next-draw pacer, hand-full state
│   │   ├── KeyHUD.ts        # Key counter
│   │   ├── WallHUD.ts       # Back Wall health bar
│   │   ├── DeckPile.ts      # deck + discard counts
│   │   └── WaveMeter.ts
│   ├── save/
│   │   └── saveData.ts      # localStorage + versioned migrations (meta + run)
│   └── util/
├── tests/                   # Vitest — core logic + balance sims
├── e2e/                     # Playwright — smoke tests
├── package.json  tsconfig.json  vite.config.ts
└── .github/workflows/ci.yml
```

---

## 3. Data-Driven Content Definitions

```ts
// src/core/types.ts (abridged)

// ---- Cards: the hand/deck currency of content ----
interface CardDef {                 // union discriminator for hand/deck/draft
  id: string;                       // 'chip_chipmunk' | 'skunk_gas'
  name: string;
  type: 'animal' | 'spell';
  cost: number;                     // Keys to play
  rarity?: 'common' | 'rare' | 'epic';
  sprite: string;
  almanac?: string;
}

interface AnimalDef extends CardDef {
  type: 'animal';
  role: 'producer' | 'shooter' | 'wall' | 'mine' | 'slower' | 'chomper' | 'antiAir' | ...;
  hp: number;
  damage?: number; fireRate?: number;
  produce?: { amount: number; interval: number };
  special?: string;                 // key into special-behavior registry ('explode','swallow','gas','slow')
}

interface SpellDef extends CardDef {
  type: 'spell';
  effect: string;                   // key into spell registry
  value?: number;
  target: 'cell' | 'lane' | 'global';
}

interface TierDef {                 // one step of a species' merge ladder
  tier: number;                     // 1..5
  hpMult: number; dmgMult: number;
  ability?: string;                 // 'piercing' | 'splash' | 'ultimate' ...
  sprite: string;
}
// A species ladder = TierDef[] in config/tiers.ts, keyed by species id.

interface AlienDef {
  id: string; name: string;
  hp: number; shield?: number;
  speed: number;                    // cells/sec, moving left
  damage: number;                   // per bite tick
  traits: AlienTrait[];             // 'flying' | 'burrower' | 'jumper' | 'vehicle' | 'beam' | 'boss'
  sprite: string;
}

interface WaveDef {
  at: number;                       // seconds into encounter
  spawns: { alien: string; count: number; lanes?: number[]; delay?: number }[];
  big?: boolean;
}

// ---- Encounter & Run ----
interface EncounterDef {            // one lane-defense stage; board/Keys/hand are fresh
  id: string;                       // 'z1e3'
  zone: number;
  startingKeys: number;
  dropInterval: [number, number];   // sky Key drops, min,max seconds
  waves: WaveDef[];
  modifiers?: string[];             // ['noRepair','goldRush','dash']
  intro?: string;
}

interface RunDef {                  // one zone's run template
  zone: number;
  startingDeck: { cardId: string; count: number }[];  // the persistent 10-card deck
  encounterCount: number;           // ~5–8
  draftPool: string[];              // DraftCardDef ids eligible (cards + thinning)
  bossEncounter: string;
}

// ---- Hand / draw (the core availability system) ----
interface DrawConfig {
  startHand: number;                // 5 — dealt at encounter start
  maxHand: number;                  // 10 — draws pause at this cap
  drawInterval: number;             // seconds between draws (TUNING TARGET)
}

interface HandState {               // per-encounter; lives in core/hand.ts
  hand: CardInstance[];
  deck: CardInstance[];
  discard: CardInstance[];
  drawTimer: number;                // counts down to next draw
}

// ---- Back Wall (the persistent safety net) ----
interface WallDef {
  maxHp: number;                    // run-long HP pool
  leakDamage: number;               // damage when an alien reaches the wall
}

// ---- Draft ----
interface DraftCardDef {
  id: string;
  name: string;
  rarity: 'common' | 'rare' | 'epic';
  category: 'card' | 'thinning' | 'relief' | 'engine';  // 'card'=add to deck, 'thinning'=remove one
  effect: string;                   // key into effect registry
  value?: number;
  requires?: string;
}

// ---- Save ----
interface MetaSaveData {            // persists between runs
  version: number;
  awe: number;                      // meta-currency
  unlockedCards: string[];
  startingBonuses: string[];
  zonesCleared: number[];
  almanacSeen: string[];
}
```

**Why this matters:** balance patches are config-only PRs; the sim harness can auto-play whole runs; the hand/deck/draw system is fully testable headless; modders get a clean surface.

---

## 4. Runtime Model

- **Fixed logic tick:** 60 Hz accumulator with capped `dt` (max 5 ticks/frame). Rendering interpolates.
- **Update order per tick** (deterministic — required for replays/sims/seeded runs):
  1. `Hand` — advance draw timer; draw a card when due (if hand < maxHand).
  2. `Economy` — sky Key drops, producer (monkey) intervals.
  3. `WaveSystem` — evaluate wave script, request spawns.
  4. `Aliens` — move, eat, trait behaviors (jump/dig/beam).
  5. `Animals` — target acquisition, fire, specials.
  6. `Projectiles` — lane collision, damage application.
  7. `Wall` — resolve leaks (damage the Back Wall), check run-over.
  8. `Cleanup` — deaths, removals, win/lose checks.
- **Collision:** no physics engine. Lane-based: same-lane entities compared by x-range (AABB within lane). Flying/burrowed states change hit-set rules in `combat.ts`.
- **Pooling:** projectiles, Key drops, particles, and CardViews are pooled — no GC churn mid-wave.

---

## 5. Scene Flow & State

```
BootScene ─▶ MenuScene ─▶ ZoneSelectScene ─▶ [ BattleScene ⇄ DraftScene ]×N ─▶ RunSummaryScene ─▶ Menu / ZoneSelect
```

- A **run** is a `RunSession`: `{ runDef, deck (persistent), wallHp (persistent), encounterIndex, seed }`.
- `BattleScene` runs **one encounter**: it builds a fresh `HandState` (shuffle deck, deal `startHand`), fresh Keys, and an empty grid. The **board/Keys/hand reset**; the **deck and wall persist**.
- `DraftScene` offers 1-of-3 picks (add a card / thin / relief / engine) between encounters.
- `RunSummaryScene` resolves win/lose, pays meta-currency, commits `MetaSaveData`.
- Global state (meta save, settings, active run) lives in `Phaser.Game.registry` typed via `GameState`. An in-progress run is serialized to `localStorage` (at encounter boundaries) so a refresh doesn't lose it.

---

## 6. Input Model

- **Play a card:** drag a `CardView` from the hand onto the grid. Animal → place a unit (green/red validity tint, spends Keys). Spell → apply effect to the target (cell/lane/global), then discard.
- **Merge:** drag one placed animal onto an **adjacent identical** animal (same species + tier) → fuse into the next tier at the target's cell. Valid merge pairs glow on hover.
- **Hand UI:** shows the hand, each card's Key cost + affordability, the **next-draw pacer**, and a clear **hand-full (10)** state.
- **Keyboard:** `1–0` select hand card, `Space` pause, `Esc` menu. Touch deferred (v1.1+).

---

## 7. Rendering Layers (depth map)

| Depth | Layer |
|------:|-------|
| 0 | Background (parallax sky/scenery per zone) |
| 5 | Grid highlights / ghost preview / merge glow |
| 10 | Burrows, slime, terrain decals |
| 20 + lane | Entities, sorted by lane then y |
| 60 | Projectiles |
| 70 | Effects (particles, flashes, shake container) |
| 75 | Key drops (always clickable above entities) |
| 90 | Back Wall (left edge) + wall damage feedback |
| 100 | HUD (Keys, wave meter, deck/discard piles) |
| 110 | Hand (bottom, always on top of the field) |
| 200 | Overlays (pause, draft, victory, defeat, banners) |

Camera is fixed (no scrolling in v1.0); screen shake applies to a world container only, never the HUD/hand.

---

## 8. Save System

- Keys: `awealiens_meta_v1` (persistent meta) + `awealiens_run_v1` (in-progress run) in `localStorage`.
- **Meta save** = `MetaSaveData`: `{ version, awe, unlockedCards, startingBonuses, zonesCleared, almanacSeen }`.
- **Run save** = `{ version, runDef, deck, wallHp, encounterIndex, seed }` — saved at **encounter boundaries**. The hand/board/Keys are transient per-encounter, so a mid-encounter refresh restarts that encounter from its beginning (deck + wall preserved).
- `saveData.ts` runs forward migrations on load (`version` field); never crashes on corrupt data — falls back to a fresh save and logs.
- Settings (volume, UI scale, colorblind mode) stored separately so they survive save wipes.

---

## 9. Testing Strategy

| Layer | Tool | What |
|-------|------|------|
| Unit | **Vitest** | `core/` — economy (Keys), grid, **hand/deck/draw** (deal, draw timer, hand cap, reshuffle, discard), **merge**, combat, waves, wall, draft, run. Target ≥ 80% on `core/`. |
| Balance sim | **Vitest harness** | Headless fast-forward: run seeded runs with scripted strategies; assert win/loss margins and **draw-vs-Key balance** (never starved, never drowning). Runs in CI. |
| E2E | **Playwright** | Boot → menu → start run → draw → play a card → merge → leak hits wall → (mock) win. Runs on PRs. |
| Perf | Chrome profiling | Budget: 60 fps with 200 concurrent entities + a full hand on a mid-range laptop. |

Determinism note: `core/` uses injected RNG (seeded). Each **run is generated from a seed** — draw order, sky drops, and draft offers all derive from it — so runs are reproducible, simulatable, and **shareable** ("seed XYZ").

---

## 10. Asset Pipeline

- **Sprites:** individual PNGs under `public/sprites/<unit|card>.png` for prototype simplicity; migrate to a packed atlas only if draw calls demand it.
- **Card art:** trading-card frames; animal cards show the T1 form, merge tiers escalate gear/silhouette; spells get distinct iconography.
- **Placeholder policy:** `BootScene` generates textures via `Graphics.generateTexture()` for anything missing; `public/sprites/MANIFEST.json` maps every unit/card → {placeholder | cc0 | custom, source, license}.
- **Audio:** `.ogg` + `.mp3` fallback pairs; card-draw flick, merge chime, wall thud, draft-pick click are high-priority SFX. Menu theme preloaded, zone themes lazy-loaded.
- **Fonts:** one display font (title/banners) + one UI font; both CC0/OFL.

---

## 11. Build, CI & Deployment

- `pnpm dev` → Vite dev server with HMR; `pnpm build` → static `dist/`.
- **CI (GitHub Actions):** on PR — typecheck, lint, Vitest, balance sims, Playwright smoke. On tag — build + deploy to GitHub Pages (itch.io upload is a manual zip for now).
- Versioning: semver for the app; **save-data version is independent** and migratable.
- No backend, no accounts. Optional privacy-friendly hit counter at launch.

---

## 12. Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Art becomes the bottleneck | Placeholder-first policy; small per-zone rosters (≤ 8 new cards/zone); CC0 packs bridge the gap. |
| Scope creep kills momentum | Roadmap gates (see ROADMAP.md); the GDD's "NOT in v1.0" list is a contract. |
| **Draw RNG undermines the merge hook** | Tuned starter deck (multiple copies), draw-rate/Key tuning as a pair, draw-engine cards, and **thinning** to keep pairs reliable. Prototype tests this first. |
| **Hand management = cognitive load** | Clear hand UI, a visible next-draw pacer, obvious hand-full state, and a scripted tutorial. |
| Balance rabbit hole | Data-driven configs + sim harness; ship when it *feels* right, tune post-launch. |
| Phaser API drift | Pin exact versions; lockfile committed; no engine upgrades mid-milestone. |
| Three interlocking systems (hand/deck + merge + roguelike + meta) | Sequence via ROADMAP gates: core loop + merge (Ph1) → runs/drafts/thinning (Ph2) → meta (Ph3). Don't build all at once. |