# Slay-the-Spire Style Path Map — Plan

Goal: replace "auto-advance to next encounter" with a branching node map the player
walks to choose each round. Node types include encounters, shops, rest, treasure,
elites, and a zone boss.

## Map model (core, deterministic)
- `MapState` stored on `Run` (persists like deck / wallHp): a seeded DAG of rows.
- Each row holds 1–3 nodes; every node links to 1–2 nodes in the next row; the
  player occupies one node and may only move along edges to the next row.
- Generated from the run seed (+ zone) → reproducible and testable.
- Node types (v1): `battle`, `elite`, `shop`, `rest`, `treasure`, `boss`.
  - `battle` = next encounter from the zone pool.
  - `elite` = harder fight (later encounter in the pool) + bonus Key reward.
  - `shop` = spend Keys: buy a card, remove a card, or repair the wall.
  - `rest` = repair the wall OR thin the deck (StS rest-swap).
  - `treasure` = instant Keys / card grant.
  - `boss` = zone finale on the last row; beating it opens the next zone map.
- Shape per zone: ~10 rows; row 0 always `battle` (on-ramp); last row always `boss`;
  weighted type mix per row (more shops/elites deeper). Weights live in config.

## Flow
`Battle win → Draft (reward) → Map (pick next node) → node scene`.
Zone boss win → generate next zone map (or run win when zones exhausted).

## Scenes
- `MapScene` (new, portrait): vertical path bottom→top on a pulp night map; inked
  edges, node icons, current node ringed, reachable nodes pulsing/tappable.
  Cream/ink panels + Alfa Slab to match the rest of the UI.
- `ShopScene` / `RestScene` / `TreasureScene` (new, small): reuse card-render +
  Key HUD pieces; each is one screen with 2–3 choices and a confirm.
- `elite`/`battle` reuse `BattleScene` with `run.pendingNodeType` so it can pick a
  harder encounter / bonus reward.

## Config & tests
- `src/config/map.ts`: row count, type weights, edge rules, boss row.
- `src/core/mapgen.ts`: seeded generation.
- Tests: connectivity (every node reachable from start), row count, boss placement,
  same seed → same map.
- Run integration: `run.nextNode(id)` advances; map survives encounters; reset on new run.

## Phases
1. Core mapgen + Run wiring + tests (no UI).
2. MapScene UI + selection.
3. Shop / Rest / Treasure scenes wired to node types.
4. Elite / boss routing + zone progression.
5. Polish (icons, pulses, SFX hooks, balance pass).

## Decisions (defaults)
- Keep Draft after battle (reward), then Map pick — doesn't disturb the deckbuilder loop.
- v1 node set: battle / elite / shop / rest / treasure / boss; events deferred.
- Map length 10 rows, boss at row 10.
- Rest = wall-repair OR thin (thin removed from Draft, lives here).