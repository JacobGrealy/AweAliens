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

// Generated sprite PNGs live in public/sprites/ (see tools/gen_sprites.py).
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

export const spriteKey = (id: string): string => `spr_${id}`;