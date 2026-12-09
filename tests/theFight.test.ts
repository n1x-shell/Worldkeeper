/**
 * The fight (1.1.19, UX review step 6): the conditions in short, found by name in search, and the tracker's one box
 * for adding a creature or person, which looks in the GM's books and records together.
 */
import { describe, expect, it } from 'vitest';
import { CONDITIONS_2024 } from '../shared/domain';
import { CONDITION_RULES, conditionAnchor, conditionMatches, conditionRule, conditionText } from '../shared/conditions';
import { findCombatants } from '../shared/combatantSearch';
import { goToMatches } from '../shared/goTo';
import { goToEntries } from '../client/src/components/goToEntries';

describe('the conditions in short', () => {
  it('has each of the fifteen, in order, with a line and a few points', () => {
    expect(CONDITION_RULES.map((c) => c.name)).toEqual([...CONDITIONS_2024]);
    for (const c of CONDITION_RULES) {
      expect(c.short.length).toBeGreaterThan(20);
      expect(c.points.length).toBeGreaterThan(0);
      expect(c.points.join(' ').length).toBeLessThan(600);
    }
  });

  it('gives Exhaustion its six levels, as in 2024', () => {
    const t = conditionText(conditionRule('exhaustion')!);
    expect(t).toMatch(/2 times the level/);
    expect(t).toMatch(/5 feet times the level/);
    expect(t).toMatch(/level 6 it dies/);
    expect(t).toMatch(/Long Rest takes away one level/);
  });

  it('knows a name in any case, and nothing else', () => {
    expect(conditionRule('PRONE')?.name).toBe('Prone');
    expect(conditionRule(' restrained ')?.name).toBe('Restrained');
    expect(conditionRule('Bless')).toBeNull();
    expect(conditionAnchor('Prone')).toBe('prone');
  });

  it('is found in search by its name, begun or whole, with or without the word "condition"', () => {
    expect(conditionMatches('prone').map((c) => c.name)).toEqual(['Prone']);
    expect(conditionMatches('Pro').map((c) => c.name)).toEqual(['Prone']);
    expect(conditionMatches('restrained condition').map((c) => c.name)).toEqual(['Restrained']);
    expect(conditionMatches('the condition: stunned').map((c) => c.name)).toEqual([]);
    expect(conditionMatches('in').map((c) => c.name)).toEqual([]);
    expect(conditionMatches('inv').map((c) => c.name)).toEqual(['Invisible']);
    expect(conditionMatches('conditions')).toEqual([]);
    expect(conditionMatches('goblin')).toEqual([]);
  });

  it('is in the sidebar as "Conditions", which "Go to" finds by that name', () => {
    const entries = goToEntries({ visible: () => true, labelOf: (it) => it.label, realms: [], isPage: () => true });
    expect(entries.find((e) => e.to === '/conditions')?.label).toBe('Conditions');
    expect(goToMatches(entries, 'conditions')[0]?.to).toBe('/conditions');
  });
});

describe('adding a creature or person', () => {
  const books = [
    { id: 'b-gw', name: 'Goblin Warrior', cr: '1/4', source: 'SRD 5.2.1' },
    { id: 'b-gb', name: 'Goblin Boss', cr: '1', source: 'SRD 5.2.1' },
    { id: 'b-hob', name: 'Hobgoblin Warrior', cr: '1/2', source: 'SRD 5.2.1' },
    { id: 'b-wolf', name: 'Wolf', cr: '1/4', source: 'SRD 5.2.1' },
  ];
  const records = [
    { id: 'r-1', name: 'Grik the Goblin', type: 'npc' },
    { id: 'r-2', name: 'Goblin Boss', type: 'creature' },
  ];

  it('lists books and records together, the GM’s own first on an equal fit', () => {
    const found = findCombatants('goblin', books, records);
    expect(found.map((m) => `${m.from}:${m.name}`)).toEqual(['record:Goblin Boss', 'book:Goblin Boss', 'book:Goblin Warrior', 'record:Grik the Goblin', 'book:Hobgoblin Warrior']);
  });

  it('says where each comes from, and the challenge rating of a book’s creature', () => {
    const [wolf] = findCombatants('wol', books, records);
    expect(wolf).toEqual({ from: 'book', id: 'b-wolf', name: 'Wolf', cr: '1/4', source: 'SRD 5.2.1' });
    expect(findCombatants('grik', books, records)[0]).toEqual({ from: 'record', id: 'r-1', name: 'Grik the Goblin', type: 'npc' });
  });

  it('offers nothing for a letter, or for a name that fits none', () => {
    expect(findCombatants('g', books, records)).toEqual([]);
    expect(findCombatants('Bandit', books, records)).toEqual([]);
  });

  it('keeps to the limit', () => {
    expect(findCombatants('o', books, records)).toEqual([]);
    expect(findCombatants('ob', books, records, 2)).toHaveLength(2);
  });
});
