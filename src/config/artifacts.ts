/** Passive artifacts bought at shops; persist for the run and hook into Battle. */
export interface ArtifactDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  glyph: string;
}

export const ARTIFACTS: ArtifactDef[] = [
  { id: 'tip_jar', name: 'Tip Jar', desc: '+25 Keys at the start of each fight.', cost: 80, glyph: '🫙' },
  { id: 'whistle', name: 'Keeper Whistle', desc: '+1 starting hand size.', cost: 90, glyph: '🎺' },
  { id: 'coffee', name: 'Cold Brew', desc: 'Draw a card 20% faster.', cost: 100, glyph: '☕' },
  { id: 'plating', name: 'Wall Plating', desc: '+25 max Back Wall HP.', cost: 110, glyph: '🛡️' },
];

export const getArtifact = (id: string): ArtifactDef | undefined => ARTIFACTS.find((a) => a.id === id);