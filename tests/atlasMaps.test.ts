/** Which map the Atlas opens on, and the maps as one list (1.1.28: atlas-10, layout-11, nav-15, atlas-15). */
import { describe, expect, it } from 'vitest';
import { mapTree, playersSee, possibleParents, startMap } from '../client/src/lib/atlasMaps';

const map = (id: number, parent_map_id: number | null = null, realm_id: string | null = null) => ({ id, name: `Map ${id}`, parent_map_id, realm_id });

describe('the map the Atlas opens on', () => {
  // The server lists top-level maps first, then by name: "The Ethereal Realm" before "The World".
  const maps = [map(2, null, 'ethereal'), map(1, null, 'world'), map(3, 1, 'world')];

  it('opens on the map last opened on this device', () => {
    expect(startMap(maps, 3, 'world')).toBe(3);
    expect(startMap(maps, 2, 'world')).toBe(2);
  });

  it('forgets a remembered map that is gone', () => {
    expect(startMap(maps, 99, null)).toBe(2);
  });

  it("else opens on the active campaign's world, a top-level map of it first", () => {
    expect(startMap(maps, null, 'world')).toBe(1);
    expect(startMap([map(2, null, 'ethereal'), map(3, 2, 'world')], null, 'world')).toBe(3);
  });

  it('else opens on the first top-level map', () => {
    expect(startMap(maps, null, null)).toBe(2);
    expect(startMap(maps, null, 'elsewhere')).toBe(2);
    expect(startMap([], null, 'world')).toBeUndefined();
  });
});

describe('the maps as one list', () => {
  it('puts each part of a larger map under it, in the order given', () => {
    const tree = mapTree([map(2), map(1), map(4, 1), map(3, 1), map(5, 4)]);
    expect(tree.map((t) => [t.map.id, t.depth])).toEqual([
      [2, 0],
      [1, 0],
      [4, 1],
      [5, 2],
      [3, 1],
    ]);
  });

  it('lists a map whose larger map is missing at the top level, and each map once even in a loop', () => {
    expect(mapTree([map(1), map(2, 9)]).map((t) => [t.map.id, t.depth])).toEqual([
      [1, 0],
      [2, 0],
    ]);
    const loop = mapTree([map(1, 2), map(2, 1), map(3)]);
    expect(loop.map((t) => t.map.id).sort((a, b) => a - b)).toEqual([1, 2, 3]);
  });
});

describe('a map in its settings (1.1.29)', () => {
  it('says what players get of it', () => {
    expect(playersSee({ visible: false, shown: 0, total: 5 })).toBe('Players cannot see this map yet.');
    expect(playersSee({ visible: true, shown: 0, total: 5 })).toBe('Players see this map with 0 of 5 pins.');
    expect(playersSee({ visible: true, shown: 5, total: 5 })).toBe('Players see this map with all 5 pins.');
    expect(playersSee({ visible: true, shown: 1, total: 1 })).toBe('Players see this map with its one pin.');
    expect(playersSee({ visible: true, shown: 0, total: 0 })).toBe('Players see this map. It has no pins yet.');
    expect(playersSee({ visible: false, some: true, shown: 2, total: 5 })).toBe('Players in some campaigns see this map with 2 of 5 pins.');
  });

  it('offers as its larger map neither itself nor any of its own local maps', () => {
    const maps = [map(1), map(2, 1), map(3, 2), map(4)];
    expect(possibleParents(maps, 1).map((m) => m.id)).toEqual([4]);
    expect(possibleParents(maps, 2).map((m) => m.id)).toEqual([1, 4]);
    expect(possibleParents(maps, 4).map((m) => m.id)).toEqual([1, 2, 3]);
  });
});
