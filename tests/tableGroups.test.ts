/** Random Tables folded under headings, with the tables for where the party is first (1.1.30, plans-14). */
import { describe, expect, it } from 'vitest';
import { groupTables, splitTableName } from '../client/src/lib/tableGroups';

const tables = [
  { id: 1, name: 'Treasure: very rare magic items, The Marches' },
  { id: 2, name: 'Encounters: The Marches, levels 1 to 4' },
  { id: 3, name: 'Tavern rumours' },
  { id: 4, name: 'Encounters: The Ash Barrens, levels 11 to 20' },
  { id: 5, name: 'Hooks from the residents: Thornbury' },
];

describe('Random Tables under headings', () => {
  it('splits a name at its heading', () => {
    expect(splitTableName('Encounters: The Marches, levels 1 to 4')).toEqual(['Encounters', 'The Marches, levels 1 to 4']);
    expect(splitTableName('Tavern rumours')).toEqual([null, 'Tavern rumours']);
  });

  it('puts the tables for where the party is first, then the GM’s own, then each heading in order', () => {
    const g = groupTables(tables, [2]);
    expect(g.map((x) => x.title)).toEqual(['For where the party is', 'Your own tables', 'Encounters', 'Hooks from the residents', 'Treasure']);
    expect(g[0].rows).toEqual([{ id: 2, name: 'Encounters: The Marches, levels 1 to 4', short: 'Encounters: The Marches, levels 1 to 4' }]);
    expect(g[2].rows.map((r) => r.short)).toEqual(['The Ash Barrens, levels 11 to 20', 'The Marches, levels 1 to 4']);
  });

  it('keeps only the tables a filter names, and no empty headings', () => {
    const g = groupTables(tables, [2], 'ash');
    expect(g.map((x) => x.title)).toEqual(['Encounters']);
    expect(groupTables(tables, [], 'nothing like it')).toEqual([]);
    expect(groupTables(tables, []).map((x) => x.title)).toEqual(['Your own tables', 'Encounters', 'Hooks from the residents', 'Treasure']);
  });
});
