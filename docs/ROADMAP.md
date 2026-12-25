# AweAliens — Build Roadmap

> Phased plan from empty repo to full game. The hook is **hand/deck + merge + roguelike**, so we **validate the draw→merge core first, then layer runs/drafts/thinning, then meta** — never all at once. Estimates assume a part-time/hobby pace — stretch or compress as life dictates. **Every phase ends with a gate: don't proceed until the acceptance criteria pass.**

---

## Phase 0 — Scaffold 🏗️ *(~half a day)*

**Goal:** a running empty game you can iterate on.

- [ ] `pnpm create vite` → TypeScript strict template
- [ ] Add Phaser 3 (pinned version), ESLint + Prettier
- [ ] Vitest wired (`pnpm test`), one trivial passing test in `tests/`
- [ ] Playwright wired with one smoke test that boots the page
- [ ] Folder skeleton per ARCHITECTURE.md §2 (empty dirs + `.gitkeep` or stub files)
- [ ] GitHub Actions CI: typecheck + lint + test on PR
- [ ] `BootScene` renders a "AweAliens — coming soon" placeholder screen

**Gate ✅:** `pnpm dev` shows the placeholder; `pnpm test`, `pnpm lint`, and the e2e smoke all pass locally and in CI.

---

## Phase 1 — Core Prototype: Hand/Deck/Draw + Merge 🌱 *(1–2 weeks part-time)*

**Goal:** the core loop — **a hand of cards, drawn on a timer, played with Keys, merged on the grid** — end to end. **This validates the hook: do you draw the pairs you need, and does merging feel great?** No runs/drafts yet; those come in Phase 2.

Content:
- [ ] 5×9 grid render + placement validation (`core/grid.ts`)
- [ ] **Hand/deck/draw system:** 10-card starter deck, deal 5, max 10, timer draw with a visible pacer, discard + reshuffle, hand-full pause (`core/hand.ts`)
- [ ] Key economy: starting Keys (reset per encounter), sky Key drops (click to collect), monkey producer ticks (`core/economy.ts`)
- [ ] **Merge system:** drag identical adjacent animals → fuse up the tier ladder (`core/merge.ts`); ladders in `config/tiers.ts`
- [ ] **Card play:** drag a card from hand → grid; animal cards place a unit, spell cards (Skunk Gas) apply an effect then discard
- [ ] MVP cards with **T1→T3 ladders**: **Scamper** (monkey producer), **Chip** (shooter), **Sir Reggy** (wall), **Henry** (mine) + **Skunk Gas** (spell)
- [ ] MVP aliens: **Zookie** (basic), **Tin-Head** (shielded) with bite behavior
- [ ] **Back Wall:** HP pool, leak damage + removal, run-over at 0 (`core/wall.ts`)
- [ ] Wave script runner + win/lose conditions (`core/waves.ts`, `core/combat.ts`)
- [ ] One tutorial **encounter** (guided first draw, first play, first merge, first leak → wall hit)
- [ ] Shovel tool (remove animal)

Code quality bar:
- [ ] All rules in `core/` with zero Phaser imports
- [ ] Vitest coverage ≥ 80% on `core/` (economy, grid, **hand/deck/draw**, combat, waves, **merge**, wall)
- [ ] Fixed 60 Hz logic tick with deterministic seeded RNG

**Gate ✅:** a friend with zero context **draws, plays, merges**, and clears the tutorial + a second encounter unaided and says the draw→merge loop is *satisfying* — and that draw RNG gave them fair pairs. If not, **iterate the deck/draw tuning + merge feel before anything else.** This gate is the whole point of the phase.

---

## Phase 2 — Roguelike: Runs + Drafts 🎲 *(1–2 weeks part-time)*

**Goal:** turn encounters into **runs** with draft-based build crafting. This is the second hook.

- [ ] **Run structure:** gauntlet of ~5–8 encounters per zone, draft break between each (`core/run.ts`, `config/runs/`)
- [ ] **Draft system:** 1-of-3 offers (add a card / thin / relief / engine) with rarity, seeded offers (`core/draft.ts`, `config/draftPools.ts`); start with ~20 draft options
- [ ] **Thinning mechanic:** draft options that remove/trash a card (or trade weak→strong) to keep the deck tight
- [ ] **Persistent deck + Back Wall:** the deck and wall HP carry across encounters; **board / Keys / hand reset each encounter**
- [ ] **Permadeath:** Back Wall reaches 0 → run over; run summary + meta-currency ("Awe") payout
- [ ] **Run save/resume:** serialize the in-progress run (deck, wall, encounter index, seed) to `localStorage` at encounter boundaries
- [ ] `DraftScene` + `RunSummaryScene` UI; draft screen shows synergy with the current deck
- [ ] **Shareable run seeds** (same seed = same draw order + draft offers)
- [ ] Playwright e2e extended: encounter → draft → encounter → run-end flow

**Gate ✅:** a full run is playable start-to-finish; two different draft/thinning paths produce meaningfully different decks; a run resumes after refresh.

---

## Phase 3 — Meta-Progression + Zone 1 Content 🗺️ *(1–2 weeks part-time)*

**Goal:** the "one more run" loop + a complete first zone.

- [ ] **Meta-currency ("Awe")** + meta shop (`MetaSaveData`, ARCHITECTURE §3/§8)
- [ ] **Permanent unlocks:** new species lines (each with a T1→T5 ladder), new draft cards, starting bonuses
- [ ] **Zone progression:** clearing a zone boss unlocks the next zone (and its encounter/draft pool)
- [ ] Zone 1 (Backyard) content: full roster (+ **Penny**, **Pecks**, **Monty**, **Ol' Beaky**, **Skunk Gas** spell), alien variety (+ **Zoomie**, **Saucer Rider**, **Balloon Bob**, **Tractor Ted**), ~8 encounters + boss
- [ ] Shield degradation visuals (3 stages) + armor resolution in `core/combat.ts`
- [ ] Wave meter UI + big-wave banner + music sting
- [ ] Almanac v1 (animals, aliens, draft cards)
- [ ] Expand draft pool to ~40 cards; enable distinct archetype builds
- [ ] Playwright e2e extended: run → zone boss → unlock flow

**Gate ✅:** Zone 1 beatable start-to-finish; unlocks persist across runs; ≥ 2 distinct viable builds per zone; save survives refresh; e2e green in CI.

---

## Phase 4 — Juice & Polish ✨ *(~1 week part-time)*

**Goal:** it *feels* like a game, not a prototype.

- [ ] Animation pass: idle/walk/attack loops (tweens if sprites are static), squash-and-stretch on placement and deaths
- [ ] **Merge juice:** fuse animation, tier-up flash, satisfying pop; valid-pair glow
- [ ] Particle pass: acorn impacts, gas clouds, explosion pops, dust clouds, Key sparkles
- [ ] Screen shake (world container only), hit flashes, damage number toggle
- [ ] SFX pass: placement pops, **merge chime**, bite chomps, alien zaps/deaths, wall thud, wave sting, **card draw**, **draft pick**
- [ ] Music: zone loop + menu theme + draft theme; volume settings (separate SFX/music)
- [ ] UI polish: hand card hover states, draft card hover/rarity, tooltips, pause overlay, run-summary reveal
- [ ] Accessibility pass: colorblind-safe shield shapes + tier colors, UI scale, text size, key remapping

**Gate ✅:** playtest checklist — "every action has feedback" (especially merges); mute/unmute works; a colorblind tester can distinguish shield stages and merge tiers.

---

## Phase 5 — Public Demo 🚀 *(~1 week part-time)*

**Goal:** ship something real.

- [ ] Difficulty tuning via balance-sim harness (auto-play runs with 3 strategy archetypes; fix any run that's unwinnable or trivial)
- [ ] Title screen, zone-select art pass, favicon, page metadata
- [ ] Deploy: GitHub Pages + itch.io HTML5 zip (free, pay-what-you-want)
- [ ] Privacy-friendly hit counter (optional); feedback button → GitHub issues
- [ ] Known-issues list published honestly

**Gate ✅:** a full run from zero to the zone boss with zero crashes; public page live and playable in a phone-sized browser window (scaled, not touch-optimized).

---

## Phase 6 — Expansion Zones 🌍 *(ongoing, ~2–4 weeks per zone)*

Each zone is its own mini-project with the same shape: config + sprites + encounter pool + boss + gate.

- [ ] **Zone 2 — Farmstead:** fog terrain, **Abductor** alien (theft → rescue mini-level), **Sugar Rush** power-up, new species
- [ ] **Zone 3 — Deep Woods:** day→night transition within encounters, nocturnal animals (Ora, Baron Bat)
- [ ] **Zone 4 — Pondside:** water lanes (2-column lake), aquatic animals (Ollie), boat aliens
- [ ] **Zone 5 — Frostpeak:** ice lanes (slip overshoot mechanic), Yak & Son, frozen-Key variants
- [ ] **Zone 6 — The Mothership:** finale, Commander Gleepzilla boss fight, animal rescue payoff, unlock **Reverse Mode** (play as the aliens invading — the full-circle gimmick)
- [ ] Mini-games batch: Armadillo Roll, Invasion! endless, Bee Mine
- [ ] Daily/weekly seeded challenges, achievements

**Per-zone gate ✅:** zone beatable start-to-finish by a fresh tester; sim harness passes; no regression in earlier zones (run their sims in CI).

---

## Phase 7 — v1.0 "Full Game" 🏆

**Definition of done for v1.0:**
- [ ] 6 zones, each with an encounter pool + boss
- [ ] 20+ species (each with a T1→T5 merge ladder), 12+ aliens, 6 zone bosses
- [ ] 60+ draft cards, ≥ 2 viable builds per zone
- [ ] 4 mini-games, Almanac complete, achievements, seeded challenges
- [ ] All localization-ready strings externalized (translate later, not now)
- [ ] Performance: 60 fps on a mid-range laptop with 200 entities
- [ ] Zero open blocker/critical bugs; save migration tested from v1 forward
- [ ] Launch: itch.io page polish, trailer GIFs, announcement posts

---

## Working agreements

- **Branches:** `main` is always shippable; feature branches `phase-N/topic`; merge via PR with green CI.
- **Commits:** small and frequent; `feat/fix/docs/chore` prefixes.
- **Balance changes** go through config files only — if a balance fix needs engine code, the architecture gets a look-first comment in the PR.
- **Placeholder debt** is tracked in `public/sprites/MANIFEST.json`; no unit ships to Phase 5+ with an untracked placeholder.
- **Every phase ends with a playtest**, even a 5-minute one with yourself on a fresh save.

## First five tasks after this plan

1. Execute **Phase 0** (scaffold + CI). ← *next up*
2. Write `config/animals.ts` + `config/spells.ts` + `config/tiers.ts` (T1→T3 ladders) + `config/aliens.ts` + `config/deck.ts` with the MVP stats from the GDD.
3. Implement `core/grid.ts` + `core/economy.ts` + `core/hand.ts` + `core/merge.ts` + `core/wall.ts` with Vitest tests.
4. Build the hand UI + draw pacer + merge drag UI in `BattleScene`.
5. Script the tutorial encounter and playtest the draw→merge feel.