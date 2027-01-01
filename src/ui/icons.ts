// Placeholder "art" until real sprites land: emoji glyphs per card / alien.
// Kept in one place so BattleScene and DraftScene stay in sync.

export const ANIMAL_EMOJI: Record<string, string> = {
  scamper_monkey: '🐒',
  chip_chipmunk: '🐿️',
  reggy_armadillo: '🦔',
  henry_groundhog: '🦫',
  rory_rooster: '🐓',
  tortuga_tortoise: '🐢',
};

export const SPELL_EMOJI: Record<string, string> = {
  skunk_gas: '💨',
  rally_call: '🦜',
  wall_patch: '🧱',
};

export const ALIEN_EMOJI: Record<string, string> = {
  zookie: '👽',
  tinhead: '🤖',
  skitter_gleep: '👾',
  brute_gleep: '👹',
};

export function cardGlyph(cardId: string): string {
  return SPELL_EMOJI[cardId] ?? ANIMAL_EMOJI[cardId] ?? '?';
}

export function alienGlyph(alienId: string): string {
  return ALIEN_EMOJI[alienId] ?? '👾';
}

// Generated sprite PNGs live in public/sprites/ (rendered by ComfyUI FLUX.2 +
// the 32-colour Bayer retro post-pass; see /mnt/ai/comfyui/scripts/
// batch_game_stills.py). 128x128 sources, displayed at ~74px on the board.
export const SPRITE_IDS: string[] = [
  'scamper_monkey',
  'chip_chipmunk',
  'reggy_armadillo',
  'henry_groundhog',
  'rory_rooster',
  'tortuga_tortoise',
  'zookie',
  'tinhead',
  'skitter_gleep',
  'brute_gleep',
  'skunk_gas',
  'rally_call',
  'wall_patch',
];

// Merge-tier variants (T2/T3 per species); BattleScene shows these for tier>1.
export const TIER_SPRITE_IDS: string[] = SPRITE_IDS.slice(0, 6).flatMap((id) => [
  `${id}_t2`,
  `${id}_t3`,
]);

// HUD / artifact / map-node icons + card face textures.
export const ICON_IDS: string[] = [
  'icon_key',
  'icon_tip_jar',
  'icon_whistle',
  'icon_coffee',
  'icon_plating',
  'icon_node_battle',
  'icon_node_elite',
  'icon_node_shop',
  'icon_node_rest',
  'icon_node_treasure',
  'icon_node_boss',
  'icon_node_starter',
  'card_face_animal',
  'card_face_spell',
];

// Full-canvas scene backdrops (720x1560 sources posted at half grid).
export const BG_IDS: string[] = [
  'bg_title',
  'bg_battle_sky',
  'bg_map',
  'bg_shop',
  'bg_rest',
  'bg_locker',
  'bg_lostfound',
];

// Idle-animation sprite sheets (written by the clip post-pass; optional -
// BattleScene falls back to the still sprite when a sheet is missing).
export const ANIM_IDS: string[] = [
  'scamper_monkey',
  'chip_chipmunk',
  'reggy_armadillo',
  'henry_groundhog',
  'rory_rooster',
  'tortuga_tortoise',
  'zookie',
  'tinhead',
  'skitter_gleep',
  'brute_gleep',
];

// Aliens with a dedicated walk-cycle sheet (anim_<id>_walk.png + manifest).
// BattleScene plays walk while an alien marches and idle while it is planted;
// a missing walk sheet simply falls back to the idle anim.
export const WALK_IDS: string[] = ['zookie', 'tinhead', 'skitter_gleep', 'brute_gleep'];

// Back-facing lawn variants: board units face the incoming aliens (top of the
// board), so BattleScene prefers <id>_back stills and anim_<id>_back idle clips
// when they exist; cards, hand and almanac keep the viewer-facing art.
export const ANIMAL_IDS: string[] = [
  'scamper_monkey',
  'chip_chipmunk',
  'reggy_armadillo',
  'henry_groundhog',
  'rory_rooster',
  'tortuga_tortoise',
];
export const ANIM_BACK_IDS: string[] = [...ANIMAL_IDS];
export const BACK_IDS: string[] = ANIMAL_IDS.flatMap((id) => [
  `${id}_back`,
  `${id}_t2_back`,
  `${id}_t3_back`,
]);

// Board props: Henry's trapdoor hole marker (BattleScene falls back to a
// flat ellipse when the texture is missing).
export const PROP_IDS: string[] = ['prop_hole'];

export const ALL_ASSET_IDS: string[] = [
  ...SPRITE_IDS,
  ...TIER_SPRITE_IDS,
  ...ICON_IDS,
  ...BG_IDS,
  ...PROP_IDS,
  ...BACK_IDS,
];

/** Sprite id for an animal entity: T1 uses the card id, T2+ the tier variant. */
export const tierSprite = (cardId: string, tier: number): string =>
  tier > 1 ? `${cardId}_t${tier}` : cardId;

export const spriteKey = (id: string): string => `spr_${id}`;