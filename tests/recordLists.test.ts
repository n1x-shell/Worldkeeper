/**
 * Record lists, the new-record form and the Relationships graph (1.1.23, UX review step 10): the Codex sidebar puts the
 * record lists before the realm tree, a list keeps its filters in the address, the name-clash note puts the exact name
 * first, Inside fills the where-facts without overwriting, and the graph's first ring groups by link to the focus.
 */
import { describe, expect, it } from 'vitest';
import { REALMS_GROUP, WORKSPACES } from '../client/src/components/navigation';
import { DEFAULT_SORT, readListFilters, writeListFilters } from '../client/src/lib/listFilters';
import { relationToFocus, ringGroups } from '../client/src/lib/graphRing';
import { factsForInside, isWhereFact, rankSimilar } from '../shared/newRecord';

describe('the Codex sidebar (codex-5, layout-9)', () => {
  it('lists the records and secrets before the worlds and realms, which come last', () => {
    const titles = WORKSPACES.find((w) => w.id === 'codex')!.groups.map((g) => g.title);
    expect(titles).toEqual(['World', 'Records', 'Secrets and links', REALMS_GROUP]);
  });
});

describe('a list in the address (codex-6, codex-7)', () => {
  it('reads an empty address as no filters, by name', () => {
    expect(readListFilters(new URLSearchParams())).toEqual({ q: '', realm: '', type: '', canon: '', archived: '', sort: DEFAULT_SORT });
  });

  it('writes the filters and reads them back, keeping other parameters', () => {
    const sp = writeListFilters(new URLSearchParams('peek=X'), { q: 'hesk', realm: 'kaelmar', archived: 'only', sort: { key: 'realm', dir: 'desc' } });
    expect(sp.toString()).toBe('peek=X&q=hesk&realm=kaelmar&archived=only&sort=-realm');
    const back = readListFilters(sp);
    expect(back).toMatchObject({ q: 'hesk', realm: 'kaelmar', archived: 'only', sort: { key: 'realm', dir: 'desc' } });
  });

  it('leaves out what is empty or the default, and says "none" for the filed order', () => {
    const sp = writeListFilters(new URLSearchParams('q=hesk&realm=kaelmar&archived=1&sort=-realm'), { q: '', realm: '', archived: '', sort: { key: 'name', dir: 'asc' } });
    expect(sp.toString()).toBe('');
    const none = writeListFilters(sp, { sort: null });
    expect(none.toString()).toBe('sort=none');
    expect(readListFilters(none).sort).toBeNull();
  });

  it('reads which records are shown: current, archived only or both (an old "archived=1" is both)', () => {
    expect(readListFilters(new URLSearchParams('archived=1')).archived).toBe('both');
    expect(readListFilters(new URLSearchParams('archived=both')).archived).toBe('both');
    expect(readListFilters(new URLSearchParams('archived=only')).archived).toBe('only');
    expect(readListFilters(new URLSearchParams('archived=nonsense')).archived).toBe('');
  });
});

describe('the new-record form (codex-8, codex-9, jobs-16)', () => {
  it('puts a record of exactly the typed name first, then names that start with it', () => {
    const server = ['The Hesks of Ashvale', 'Ashvale Waygate', 'The Rift', 'ashvale'].map((name) => ({ name }));
    expect(rankSimilar('Ashvale ', server).map((e) => e.name)).toEqual(['ashvale', 'Ashvale Waygate', 'The Hesks of Ashvale', 'The Rift']);
  });

  it('fills the where-facts from Inside, follows a change of Inside, and keeps what the GM typed', () => {
    const town = { facts: [{ name: 'Region' }, { name: 'Population' }] };
    expect(isWhereFact('Region') && isWhereFact('Home') && !isWhereFact('Population')).toBe(true);
    const first = factsForInside(town, { Population: '400' }, '', 'The Central Bloom');
    expect(first).toEqual({ Population: '400', Region: 'The Central Bloom' });
    expect(factsForInside(town, first, 'The Central Bloom', 'The Downs')).toEqual({ Population: '400', Region: 'The Downs' });
    expect(factsForInside(town, first, 'The Central Bloom', '')).toEqual({ Population: '400' });
    expect(factsForInside(town, { Region: 'the old kingdom' }, 'The Central Bloom', 'The Downs')).toEqual({ Region: 'the old kingdom' });
  });
});

describe('the Relationships graph (codex-14)', () => {
  const edges = [
    { source_id: 'NPC-1', target_id: 'SET-1', type: 'lives_in' },
    { source_id: 'NPC-1', target_id: 'SET-1', type: 'references' },
    { source_id: 'SET-1', target_id: 'LMK-1', type: 'contains' },
    { source_id: 'NPC-2', target_id: 'SET-1', type: 'lives_in' },
    { source_id: 'EVT-1', target_id: 'SET-1', type: 'references' },
  ];

  it('names each link as the focus reads it, a structured one before a mention', () => {
    expect(relationToFocus('SET-1', 'NPC-1', edges)).toBe('Home of');
    expect(relationToFocus('SET-1', 'LMK-1', edges)).toBe('Contains');
    expect(relationToFocus('SET-1', 'EVT-1', edges)).toBe('Mentioned in');
    expect(relationToFocus('SET-1', 'NOT-1', edges)).toBe('');
  });

  it('groups the first ring by link, the largest group first, each by name', () => {
    const ring = [
      { id: 'NPC-2', name: 'Wren' },
      { id: 'LMK-1', name: 'The Mill' },
      { id: 'NPC-1', name: 'Aldo' },
      { id: 'EVT-1', name: 'The Flood' },
    ];
    expect(ringGroups('SET-1', ring, edges).map((g) => [g.label, g.nodes.map((n) => n.name)])).toEqual([
      ['Home of', ['Aldo', 'Wren']],
      ['Contains', ['The Mill']],
      ['Mentioned in', ['The Flood']],
    ]);
  });
});
