import { describe, expect, it } from 'vitest';
import { generateMap, reachable } from '../src/core/mapgen';
import { MAP_ROWS, MAP_WEIGHTS } from '../src/config/map';
import { Run } from '../src/core/run';
import { runEncounters, runDraftPool } from '../src/config/zones';
import { deckToList } from '../src/config/deck';
import { STARTER_DECK } from '../src/config/deck';

describe('mapgen', () => {
  it('is deterministic for a seed', () => {
    const a = generateMap(1234, MAP_ROWS, 4, MAP_WEIGHTS);
    const b = generateMap(1234, MAP_ROWS, 4, MAP_WEIGHTS);
    expect(a.nodes.map((n) => n.type)).toEqual(b.nodes.map((n) => n.type));
    expect(a.nodes.map((n) => n.edges)).toEqual(b.nodes.map((n) => n.edges));
  });

  it('has battle on-ramp, boss finale, and the right battle count', () => {
    const m = generateMap(7, MAP_ROWS, 4, MAP_WEIGHTS);
    expect(m.rows).toBe(MAP_ROWS);
    const first = m.nodes.find((n) => n.row === 0)!;
    const last = m.nodes.find((n) => n.row === MAP_ROWS - 1)!;
    expect(first.type).toBe('battle');
    expect(last.type).toBe('boss');
    const battles = m.nodes.filter((n) => n.type === 'battle' || n.type === 'elite').length;
    expect(battles).toBe(1 + 4);
    expect(m.nodes.filter((n) => n.type === 'boss').length).toBe(1);
  });

  it('is fully connected from the start and every node has a child', () => {
    const m = generateMap(99, MAP_ROWS, 4, MAP_WEIGHTS);
    // forward reachability from start
    const seen = new Set<number>([m.startId]);
    const queue = [m.startId];
    while (queue.length) {
      const id = queue.shift()!;
      for (const e of m.nodes.find((n) => n.id === id)!.edges) {
        if (!seen.has(e)) {
          seen.add(e);
          queue.push(e);
        }
      }
    }
    expect(seen.size).toBe(m.nodes.length);
    for (const n of m.nodes) {
      if (n.row < m.rows - 1) expect(n.edges.length).toBeGreaterThan(0);
    }
    expect(reachable(m).length).toBeGreaterThan(0);
  });
});

describe('run map integration', () => {
  const mk = (): Run => new Run(runEncounters(), deckToList(STARTER_DECK), 42, runDraftPool());

  it('rejects non-adjacent picks and accepts edges', () => {
    const r = mk();
    const cur = r.currentNode;
    const bad = r.map.nodes.find((n) => !cur.edges.includes(n.id))!;
    expect(r.chooseNode(bad.id)).toBe(false);
    const good = r.map.nodes.find((n) => cur.edges.includes(n.id))!;
    expect(r.chooseNode(good.id)).toBe(true);
    expect(r.map.currentId).toBe(good.id);
    expect(r.pendingNodeType).toBe(good.type);
  });
});