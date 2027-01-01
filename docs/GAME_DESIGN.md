# AweAliens — Game Design Document

> **Working title:** AweAliens · **Tagline:** *Earth's fluffiest defense force vs. the galaxy's weirdest invaders.*
> **Genre:** Merge-based roguelike lane defense (**PvZ × deckbuilder × merge**) · **Tone:** Cute & cartoonish · **Platform:** Web (desktop-first)
> **Session length:** 20–40 min runs (encounters of 3–8 min) · **Audience:** Casual + deckbuilder/merge/roguelike fans, PvZ nostalgia

---

## 1. High Concept

The **Gleep** — a comically incompetent alien empire — have decided Earth's greatest treasure is *critters*, which they intend to collect for the Galaxy Expo menagerie. Drop pods rain onto backyards, farms, and forests, and little green Zookies march out to round up every animal they see.

The animals — led by a scheming squirrel named **Nutty** — disagree. But they're cornered, and the only way out is through: a crew of **monkeys** scavenges **Keys** to unlock enclosures and *release* the menagerie into the fight.

The player plays a **hand of cards**. Each card is an animal (or a spell) you **release** by spending Keys. Identical animals **merge** into stronger evolved forms. You push through a gauntlet of **encounters**, drafting new cards between fights, while the invaders chip away at the **Back Wall** — your last line. Let it fall and the run is over.

### Why this works
- **PvZ × deckbuilder × merge.** The lane-defense loop is proven; a *hand of cards* replaces the seed bar and makes "the deck" the heart of the run; merge gives satisfying in-fight progression; roguelike drafting gives replayable builds. Together they *are* the differentiation (§3, §10).
- Animal vs. alien is a naturally rich matchup: endless unit ideas, broad humor, cute + goofy.
- Web target = zero-friction sharing (itch.io, browser links).

---

## 2. Design Pillars

1. **Easy to learn, tricky to master.** Draw a card, drop it on the grid, merge a pair; depth comes from economy, draw timing, build choices, and counter-picks.
2. **The deck is you.** Your card collection is the persistent thing you build across a run. Drafts, thinning, and draw engines all shape *your* deck.
3. **Merge is the reward loop.** Identical animals fuse into stronger forms. The whole run builds toward monstrous T4/T5 anchors.
4. **Cute over cool.** Chunky, expressive animals. Aliens are goofy, never scary. Humor is slapstick.
5. **Data-driven balance.** Every card, tier, and draft option lives in a config file. Balancing is a config PR, not a code change.
6. **Juice everywhere.** Squash-and-stretch, particles, and a *pop* of feedback for every action — especially draws and merges.

---

## 3. Core Loop & Signature Mechanics

The game is **PvZ × deckbuilder × merge** — several interlocking systems.

### 3.1 The build-crafting loop (how it fits together)
- **Draft (between encounters):** pick 1-of-3 cards (or thinning options) that shape your deck.
- **Draw (during encounters):** a timer feeds cards into your hand; some cards bend the timer or grant extra draws.
- **Merge (on the board):** fuse identical released animals up a tier ladder.
- **They interlock:** your deck decides *what* you can play and *how fast* you cycle to it; merge is the execution. Draft a "draw engine" → more pairs → faster merges → bigger anchors. **The deck is the build; the hand is the flow; merge is the payoff.**

### 3.2 Second-to-second (combat loop)
1. **Draw** cards on a timer into your hand (max 10).
2. **Spend Keys** to play a card from your hand — release an animal onto the grid, or cast a spell.
3. **Merge** identical adjacent animals into the next tier.
4. Animals auto-attack advancing aliens; handle leaks (→ **Back Wall** damage) and specials (→ counters).

### 3.3 Minute-to-minute (encounter loop)
Cycle your hand → build a defense → decide *spread vs. merge* → survive the big wave → clear the encounter → **draft break** (1-of-3, possibly thinning) → next encounter.

### 3.4 The run (session loop)
A **run** = a gauntlet of ~5–8 escalating **encounters** in one themed zone, with a draft break between each.
- **Resets each encounter:** the board, your hand, and your **Keys** (fresh economy every fight).
- **Persists across the run:** your **deck** (card collection) and the **Back Wall's** health.
- A run ends in **victory** (clear the zone boss) or **defeat** (Back Wall reaches 0 — permadeath). Finishing pays out **meta-currency** (§11).

### 3.5 The hand: deck, draw, and cards
- **Deck:** start with a basic **10-card** deck. No max size, no copy limit — drafts keep adding (and thinning removes). When the deck empties, shuffle the discard back in.
- **Hand:** dealt **5** at the start of each encounter; the hand can grow to a **max of 10**. **Timer draw:** ~1 card every few seconds (**tuning target**), *paused while the hand is at 10*.
- **Card types:**
  - **Animal cards** — played onto the grid; the animal is a **persistent unit** you can merge.
  - **Spell cards** — one-shot effects (damage, stun, draw, repair); played → effect → **discard**.
- **Playing costs Keys** (the card's cost). The hand is *availability*; Keys are *affordability* — mirroring PvZ's cooldown + sun.
- **Draw-bending cards:** some cards alter the timer or grant draws — *Burst* ("draw 2 now"), *Tempo* ("draw interval −25% this encounter"), *Engine* ("whenever you play an animal, draw 1"). These create draw-engine builds and help guarantee merge pairs.
- **Thinning:** some draft options let you **remove/trash** a card (or trade a weak card for a strong one), keeping the deck tight so merge pairs stay reliable as the run progresses.

### 3.6 The Merge system (in-fight progression)
- **Tier ladder:** each species has **T1→T5**. Two identical units (same species, same tier, adjacent) → merge into the next tier.
- **Cost:** merging is **free** — the cost is the two played copies (Keys) + the cells. A T5 ≈ 16× T1's worth of copies, so it must be worth far more.
- **What merging gives:** better stats + a **signature ability** at key tiers (T3 = piercing, T4 = AoE, T5 = ultimate). Tiers are escalating gear/effects on one base character, not five whole new designs.
- **Fodder vs. anchors:** cheap T1/T2 units plug leaks and serve as merge material; T4/T5 are expensive, high-risk anchors.
- **Death:** a merged unit is gone (no refund) — big units carry real risk. Draft cards can soften this ("refund on death").
- **Core tension:** *spam* (early, broad, fragile) vs. *merge* (late, concentrated, powerful). Swarms punish over-merging; armor punishes spam. Merging is how you pivot mid-encounter.

### 3.7 The Back Wall (the persistent safety net)
- The **Back Wall** is your last line at the left edge — the heart of the zoo. It has a **health pool that persists across the whole run** (like a roguelike HP bar).
- A **leak** (an alien reaching the wall) deals damage and is removed. **Wall = 0 → run over.**
- **One shared pool** (not per-lane) — every leak stings equally.
- **No natural regen**, but some draft/spell cards offer **"repair the wall"** as a relief valve + defensive pick.
- The wall is your **error budget**: you can play loose early ("I can afford to leak a little") but must tighten up as it chips down. This is what makes the run a *run*, not just a series of isolated levels.
- *(This replaces the old hedgehog/lawnmower lane-save.)*

### 3.8 Meta (long-term loop)
Spend meta-currency to unlock new cards/species lines, new draft options, and starting bonuses → each new run opens different builds → "one more run." (Detail in §11.)

---

## 4. Worlds & Story Arc (Run Zones)

> **Reframed for runs:** each "world" is a **run zone/biome**. A run takes place entirely within one zone; different zones = different encounter pools, card flavors, and difficulty. "Levels" become *encounters within a run*.

Light story told through encounter intro cards and the Almanac. The Gleep are stealing animals; later zones let you win them back.

| # | Zone | Time/Biome | New content | Encounters |
|---|------|-----------|-------------|------------|
| 1 | **Backyard** | Day | Core roster, tutorial | ~8 + boss |
| 2 | **Farmstead** | Dusk/fog | Abduction twist, Sugar Rush | ~8 + boss |
| 3 | **Deep Woods** | Night | Day/night cycle, nocturnal animals | ~8 + boss |
| 4 | **Pondside** | Water lanes | Aquatic animals, boat aliens | ~8 + boss |
| 5 | **Frostpeak** | Snow/ice | Slippery ice lanes, frozen mechanics | ~8 + boss |
| 6 | **The Mothership** | Inside the alien ship | Finale; rescue; unlock *Reverse Mode* | ~8 + boss |

Total v1.0 ambition: **6 run zones**, each with a pool of handcrafted encounters + a zone boss.

---

## 5. The Battlefield

- **Grid:** 5 lanes × 9 columns. Aliens spawn past column 9 and walk **left**; animals are placed on the grid.
- **Cell:** 96×96 px logical; playfield ≈ 864×480 plus HUD.
- **Back Wall:** the left edge. Leaks damage it (§3.7); it does *not* reset between encounters.
- **Placement rules:** one animal per cell; occupied cells invalid; some terrain (burrows, slime) has placement rules.
- **Merge rule:** drag one animal onto an *adjacent* identical animal (same species + same tier) to fuse them into the next tier at the target's cell. Merging is free.

---

## 6. Economy — Keys 🔑

Single currency, **Keys** — the monkeys scavenge them to unlock enclosures and release animals.

| Source | Amount | Notes |
|--------|--------|-------|
| Encounter start | 75 (varies) | **Resets every encounter** |
| Sky Key drop | 25 | Every ~8–10 s, falls at random x, clickable |
| Monkey (producer) | 25 / 7 s | The Key-generating unit |

- Card costs range 25–300; power scales with cost.
- **Keys reset each encounter** — your *deck* and *wall* persist, but your economy is fresh every fight (no hoarding snowball).
- **Merging is free** — the economic decision is *which cards to play now vs. bank Keys for a merge or an expensive anchor.*
- Economy pressure is a difficulty dial: fewer monkeys allowed / lower starting Keys = harder encounter.

> ⚙️ **Tuning targets:** Key income rates (monkey/sky) and the draw interval are starting values — tuned *together* in prototyping so neither starves nor drowns the player.

---

## 7. Card Roster (the Defense)

> Every animal is a **species line** with a **T1→T5 merge ladder** (§3.6). Cards below are the **T1 base form**; higher tiers escalate stats + gain signature abilities (defined in `config/tiers.ts`). The starter deck is ~10 cards; drafts add more.

### MVP cards (Zone 1)

| Card | Role | Cost | HP | Behavior | PvZ analogue |
|------|------|-----:|---:|----------|--------------|
| **Scamper the Monkey** | Producer | 50 | 200 | +25 Keys every 7 s | Sunflower |
| **Chip the Chipmunk** | Shooter | 100 | 200 | Acorn pellet, 20 dmg / 1.4 s | Peashooter |
| **Sir Reggy the Armadillo** | Wall/melee | 50 | 900 | Slow sword slashes (45 dmg / 1.6 s) at anything within a cell; T2 reach extends to 2 cells; T3 shield bash knocks invaders back a cell + stuns; at 0 HP rolls away in a dust cloud (gag) | Wall-nut + hedge knight |
| **Henry the Groundhog** | Mine/trapdoor | 25 | 200 | Digs for 5 s, hops in, then yanks the first alien onto his cell underground for 900 dmg — the hole closes behind him (one use) | Potato Mine + trapdoor |
| **Skunk Gas** *(spell)* | Spell | 75 | — | 3×3 gas: 900 dmg + 3 s stun | Cherry Bomb / Jalapeño |

### Zone 1+ additions

| Card | Role | Cost | Behavior | Analogue |
|------|------|-----:|----------|----------|
| **Penny the Penguin** | Slower | 175 | Ice pellet, 50% slow 4 s | Snow Pea |
| **Pecks the Woodpecker** | Repeater | 200 | Double shot | Repeater |
| **Monty the Python** | Chomper | 150 | Swallows one non-boss alien; 30 s digestion | Chomper |
| **Ol' Beaky the Hawk** | Anti-air | 125 | Only unit that hits floaters | Cactus |
| **Quick Scavenge** *(spell)* | Draw | 25 | Draw 2 cards | — |
| **Second Wind** *(spell)* | Relief | 50 | Repair the Back Wall +15 | — |

### Later-zone cards (sketches, one line each)

- **Night (Z3):** *Ora the Owl* (long range, any lane), *Baron Bat* (cheap swarm flyer-blocker).
- **Water (Z4):** *Ollie the Otter* (fights in water lanes), *Captain Cluck the Rooster* (buff: neighbors attack 20% faster).
- **Snow (Z5):** *Yak & Son* (tank + summons a cub).
- **Heavy hitters:** *Bruin the Bear* (melee burst), *Goliath the Elephant* (expensive siege unit).
- **Support:** *Rocket the Raccoon* (steals an alien's shield every 10 s).
- **Draw/merge enablers:** *Rumor Mill* (engine: play-animal → draw 1), *Catalyst* (next merge is free / +1 tier chance).

### Signature power-up: Sugar Rush 🍬 (Zone 2+)
Spend Keys to empower a placed animal for 8 s (Chip → triple-shot; Reggy → charging ball; Sly → double blast). Limited charges per encounter. *(May be folded into spell cards / merge tiers — TBD in prototyping.)*

---

## 8. Alien Roster (the Gleep)

| Alien | Role | HP | Speed | Gimmick | PvZ analogue |
|-------|------|---:|-------|---------|--------------|
| **Zookie** | Basic | 185 | Slow | Bites animals (25 dmg/s) | Basic Zombie |
| **Tin-Head** | Armored | 350 (165 shield) | Slow | Hubcap helmet, degrades in 3 visual stages | Conehead |
| **Mecha-Bucket** | Heavy armor | 650 (465 shield) | Slow | Scrap-bucket mech suit | Buckethead |
| **Zoomie** | Jumper | 300 | Medium | Jetpack-hops over the first animal it touches | Pole Vaulting Zombie |
| **Saucer Rider** | Fast charge | 700 | Fast | Hovers a mini-saucer; ignores slow effects | Football Zombie |
| **Tractor Ted** | Vehicle | 900 | Slow | Flattens animals; leaves slime that blocks placement | Zomboni |
| **Balloon Bob** | Floater | 250 | Medium | Invulnerable to ground attacks; needs anti-air | Balloon Zombie |
| **Borebot** | Digger | 250 | Medium | Dives underground at col 3, resurfaces behind the line | Digger Zombie |
| **Abductor** | Special (Z2+) | 400 | Slow | Tractor beam grabs an animal; 6 s to kill it or the animal is stolen | — |
| **Commander Gleepzilla** | **Boss** | 8000 | — | Phases: rotating shield → saucer summons → desperation beam | Giant Zombie Boss |

**Armor rules:** shields absorb damage before HP and degrade visually (full → cracked → gone). Stun/slow don't stack; strongest applies. Bosses are immune to swallow/stun.

---

## 9. Encounters & Runs

- **Encounter:** a single lane-defense stage, ~3–8 min, ~6–10 timer-driven waves of escalating composition. A run strings several encounters together with draft breaks between.
- **Fresh each encounter:** board, hand (draw to 5), Keys. **Persistent:** deck, Back Wall.
- **Big waves:** final 1–2 waves get a banner ("**THE MOTHERSHIP HOVERS… INCOMING!**"), a music sting, and 2–3× density.
- **Wave meter:** progress bar showing wave positions and the final-wave marker.
- **Encounter modifiers:** Standard · Defend-the-Treasure · Gold Rush (double Keys, fewer aliens) · No Wall Repair · Dash (survive 90 s). These can also appear as *draft cards*.
- **Zone pacing:** the first encounter is a scripted tutorial → one new mechanic/card flavor per encounter → zone boss at the end.

---

## 10. Signature Twists (differentiation from PvZ)

**The primary differentiation is structural: a hand of cards + merge + roguelike runs (§3).** That's what makes this *play* differently from PvZ. The twists below are *secondary flavor* layered on top per zone:

1. **Abduction & Rescue (Zone 2):** Abductors steal animals mid-battle; stolen animals appear in bonus rescue mini-levels.
2. **Sugar Rush (Zone 2):** spend-Keys empowerment above.
3. **Day/Night cycle (Zone 3):** producers weaken at night, nocturnal animals buffed.
4. **Terrain (Zones 4–5):** water lanes, ice (aliens slip and overshoot), slime.

**Recommendation:** MVP ships with none of these flavor twists (hand + merge + runs carry the differentiation). Sugar Rush + Abduction land in Zone 2; night in Zone 3.

---

## 11. Meta Progression (between runs)

The roguelike meta-loop gives runs long-term stakes and variety.

- **Meta-currency ("Awe"):** earned every run — more for deeper runs and victories. Spend in the meta shop.
- **Permanent unlocks:**
  - **New cards / species lines** (each with its own T1→T5 merge ladder) → expand what you can draft and play.
  - **New draft options** (including thinning and draw-engine cards) → more build variety.
  - **Starting bonuses** (extra starting Keys, a free T1, +wall HP).
- **Zone progression:** clearing a zone's boss unlocks the next zone (and its encounter/draft pool).
- **Almanac:** codex with silly bios + stats for every animal, alien, and card; unlocked on first encounter.
- **Post-launch:** daily/weekly seeded challenges (same draft pool for everyone), achievements, cosmetic card sleeves.

---

## 12. Mini-Games (post-launch backlog)

- **Armadillo Roll:** bowl armored Reggy variants down lanes to knock over alien pin-structures.
- **Invasion!:** endless survival run, rotating draft loadouts, leaderboard.
- **Bee Mine:** tap Keys before Zookie bees steal them (whack-a-mole).
- **Gleep & Peel:** between-zone slot machine flavor break (pure comedy).

---

## 13. UI / UX

- **Flow:** Title → Zone Select → **Run** (encounter → draft break → encounter → … → zone boss) → Run Summary (win/lose, meta-currency) → meta shop.
- **Battle HUD:** Keys counter (top-left) · **hand of cards along the bottom** (drag to play) · Back Wall health bar (left edge / prominent) · wave meter (bottom-right) · deck + discard counts · pause.
- **Input:** **drag a card from hand onto the grid** to release an animal (green/red validity tint) or cast a spell. Valid merge pairs glow when you hover. Keyboard: `1–5` select hand card, `Space` pause, `Esc` menu.
- **Draw feedback:** a visible "next draw" timer/pacer so the player can plan around it; hand-full state is obvious.
- **Draft screen:** 1-of-3 cards with rarity colors, hover for detail, click to pick; shows synergy with your current deck; **thinning options** clearly marked.
- **Tutorial:** first encounter fully scripted; tooltips for draw, merge, Keys, and the wall; Almanac cross-references.
- **Accessibility:** shield tiers distinguished by shape **and** color; card art readable at small size; UI scale; text-size; remappable keys; no timing-critical QTEs.

---

## 14. Audio Direction

- **Music:** one loop per zone — backyard bluegrass, spooky-swing woods, synthwave mothership. Big-wave stings. A distinct low-key loop for the draft screen. Duck music under SFX.
- **SFX:** a crisp **card-draw flick**, a satisfying **merge chime/tier-up flourish**, chunky *pop* on release, *boing* on bounces, comical zap/deflate on alien deaths, a **wall-thud** when a leak lands, alien gibberish ("gleep glee!"), a **draft-pick** click.
- All mutable in settings; SFX and music separate toggles.

---

## 15. Art Direction

- **Style:** chunky cartoon, thick outlines, saturated palette, squash-and-stretch everywhere.
- **Animals:** big expressive eyes, rounded silhouettes readable at 96 px. **Aliens:** gooey pastel greens/purples, silly retro-tech (hubcaps, ray guns, bucket mechs).
- **Cards:** trading-card frames; animal cards show the T1 form; merge tiers escalate gear/silhouette (bigger, fancier, more ridiculous) so progression reads at a glance. Spells get distinct iconography.
- **Spec:** 96×96 base sprite; 2–4 frame idle/walk/attack loops; feet-anchored; separate ellipse shadow sprite.
- **Pipeline:** grey-box code-generated placeholders → CC0 packs (Kenney et al.) for prototype → custom/AI-assisted final art per zone. Every placeholder is tagged in an asset manifest.
- **UI diegesis:** backyard-craft aesthetic (wood, cardboard, tin cans); the hand and draft cards look like trading cards; the Back Wall looks like a rickety zoo fence.

---

## 16. Scope Guardrails — NOT in v1.0

- ❌ Multiplayer / co-op
- ❌ Real-money monetization (free on itch.io; pay-what-you-want)
- ❌ Procedural *encounter* generation (encounters are handcrafted; only draft *offers*, sky drops, and draws are randomized from handcrafted pools, seeded per run)
- ❌ 3D anything
- ❌ Mobile touch controls (v1.1+, desktop-first)
- ❌ Accounts / servers / analytics beyond optional privacy-friendly page hits

---

## 17. Success Metrics

- **Prototype gate (draw + merge is the hook):** a new player draws, plays, **merges**, and clears the first 2–3 encounters unaided and calls merging *satisfying* **and** feels they drew the pairs they needed often enough. If draw RNG makes merge feel unfair, fix the deck/draw tuning before anything else.
- **Public demo (itch.io):** ≥ 25% day-1 retention, ≥ 20 min average session, < 5% crash reports.
- **v1.0:** all 6 zones cleared by at least one dedicated tester; ≥ 2 distinct viable builds per zone; zero blocker bugs at launch.