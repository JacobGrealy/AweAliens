import { RNG } from './rng';

export type NodeType = 'battle' | 'elite' | 'shop' | 'rest' | 'treasure' | 'boss' | 'starter';

export interface MapNode {
  id: number;
  row: number;
  col: number;
  type: NodeType;
  edges: number[]; // node ids in the next row
}

export interface MapState {
  rows: number;
  nodes: MapNode[];
  startId: number;
  currentId: number;
}

export interface MapWeights {
  battle: number;
  elite: number;
  shop: number;
  rest: number;
  treasure: number;
}

/**
 * Seeded Slay-the-Spire-style DAG: `rows` rows of 1-3 nodes, each linked to
 * 1-2 nodes in the next row. Row 0 is a battle on-ramp, the last row is the
 * boss. Middle rows hold exactly `extraBattles` battle/elite nodes (chosen by
 * weights) plus filler nodes (shop/rest/treasure). Every node is reachable
 * from the start and every node has at least one child (except the last row).
 */
export function generateMap(seed: number, rows: number, extraBattles: number, weights: MapWeights): MapState {
  const rng = new RNG(seed >>> 0);
  const nodes: MapNode[] = [];
  let id = 0;
  const rowNodes: MapNode[][] = [];

  for (let r = 0; r < rows; r++) {
    const count = r === 0 || r === rows - 1 ? 1 : 1 + rng.int(0, 2);
    const row: MapNode[] = [];
    for (let c = 0; c < count; c++) {
      const node: MapNode = { id: id++, row: r, col: c, type: 'battle', edges: [] };
      row.push(node);
      nodes.push(node);
    }
    rowNodes.push(row);
  }

  // Assign middle-row types: extraBattles battle/elite + filler.
  const middle: MapNode[] = rowNodes.slice(1, rows - 1).flat();
  const types: NodeType[] = [];
  for (let i = 0; i < extraBattles; i++) {
    const pick = rng.range(0, weights.elite + weights.battle);
    types.push(pick < weights.elite ? 'elite' : 'battle');
  }
  const filler: NodeType[] = ['shop', 'rest', 'treasure'];
  while (types.length < middle.length) {
    types.push(filler[rng.int(0, filler.length - 1)]);
  }
  // shuffle deterministically
  for (let i = types.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [types[i], types[j]] = [types[j], types[i]];
  }
  middle.forEach((n, i) => {
    n.type = types[i];
  });
  rowNodes[0][0].type = 'starter';
  rowNodes[rows - 1][0].type = 'boss';

  // Edges: guarantee every next-row node has a parent and every parent a child.
  for (let r = 0; r < rows - 1; r++) {
    const cur = rowNodes[r];
    const next = rowNodes[r + 1];
    for (let j = 0; j < next.length; j++) {
      const pi = next.length === 1 ? 0 : Math.min(cur.length - 1, Math.round((j * (cur.length - 1)) / (next.length - 1)));
      cur[pi].edges.push(next[j].id);
    }
    for (const p of cur) {
      if (p.edges.length === 0) p.edges.push(next[Math.min(next.length - 1, p.col)].id);
    }
  }

  return { rows, nodes, startId: rowNodes[0][0].id, currentId: -1 };
}

/** Nodes reachable from the player's current position (row 0 from the entry,
 *  otherwise the next row along edges). */
export function reachable(map: MapState): MapNode[] {
  if (map.currentId < 0) return map.nodes.filter((n) => n.row === 0);
  const cur = map.nodes.find((n) => n.id === map.currentId);
  if (!cur) return [];
  return cur.edges.map((id) => map.nodes.find((n) => n.id === id)!).filter(Boolean);
}