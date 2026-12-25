# AweAliens 🐒🛸

**Animals vs. Aliens** — a cute, cartoonish **merge-based roguelike lane defense** (PvZ × deckbuilder × merge).

Earth's fluffiest defense force vs. the galaxy's weirdest invaders. Play a **hand of cards**, **merge** identical animals into stronger evolved forms, and **draft** your deck through a gauntlet of encounters — while the **Back Wall** holds the line.

## Status

🕹️ **Playable prototype (Phase 1 core loop).** Hand/deck/timed draw, merge, Keys economy, alien waves, Back Wall, and win/lose are implemented and verified — headless (22 logic tests) and in-browser. Run it below.

## The hook

- **Hand of cards** — dealt 5, draw on a timer (max 10), play animals & spells with **Keys**.
- **Merge** — fuse identical adjacent animals up a T1→T5 ladder. Free, tactical, per-encounter.
- **Roguelike runs** — draft new cards (and **thin** your deck) between encounters; your deck + Back Wall persist, the board resets; permadeath; shareable seeds.

## Run the prototype

```bash
npm install
npm run dev       # start Vite; open the URL it prints (e.g. http://localhost:5173)
```

| Command | Does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm test` | Headless logic tests (hand / deck / merge / battle) |
| `npm run build` | Production bundle → `dist/` |

**Controls:** click a card, then click a grid cell to place it (or cast a spell). Click two identical **adjacent** animals to merge them up a tier. Click a glowing 🔑 to collect it. Press **R** to restart.

## Docs

| Doc | What's inside |
| --- | --- |
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | Concept, pillars, card/alien rosters, hand/deck/draw, merge, Keys, Back Wall, zones |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Tech stack, project structure, data-driven design, systems breakdown |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Phased build plan from prototype to full game, with acceptance criteria |

## Quick links

- Working title: **AweAliens**
- Target platform: Web (desktop-first, keyboard/mouse; touch later)
- Stack: TypeScript + Phaser 3 + Vite
- License: TBD