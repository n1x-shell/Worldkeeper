/** Words about the GM's books and their own items and spells (1.1.26, homebrew-5, -10, -11, -14). */
import { describe, expect, it } from 'vitest';
import { countWords, importSummary, itemNamed, packOffNote, spellListClasses, treasureLineFor } from '../client/src/lib/booksWords.js';
import { classInfo } from '../shared/rules2024.js';

describe('books words', () => {
  it('counts with singulars right and no zeros', () => {
    expect(countWords({ spell: 1, species: 1, class: 0, item: 12 })).toBe('1 spell, 1 species, 12 items');
    expect(countWords({ creature: 341, item: 656, spell: 339 }, { and: true })).toBe('339 spells, 341 creatures and 656 items');
    expect(countWords({})).toBe('');
  });

  it('says what an import brought in', () => {
    expect(importSummary(1, { spell: 1, species: 1, feat: 0 })).toBe('Imported 1 book: 1 spell, 1 species.');
    expect(importSummary(2, {})).toBe('Imported 2 books, but they held nothing this app reads.');
  });

  it('says what a pack switched off hides', () => {
    expect(packOffNote({ creature: 341, item: 656, spell: 339 })).toBe('Off: its 339 spells, 341 creatures and 656 items are hidden everywhere. Sheets keep what they already have.');
    expect(packOffNote({ creature: 1 })).toBe('Off: its 1 creature is hidden everywhere. Sheets keep what they already have.');
    expect(packOffNote({})).toBe('Off. Sheets keep what they already have.');
  });

  it('offers only classes that cast spells for a spell’s list, and keeps one already ticked', () => {
    const isCaster = (c: string) => !!classInfo(c)?.caster;
    const classes = ['Barbarian', 'Bard', 'Fighter', 'Monk', 'Rogue', 'Wizard', 'Gadgeteer'];
    expect(spellListClasses(classes, isCaster, [], [])).toEqual(['Bard', 'Wizard']);
    // A class from the books that has spells there counts; a ticked one stays so it can be unticked.
    expect(spellListClasses(classes, isCaster, [{ classes: ['Gadgeteer'] }], ['Fighter'])).toEqual(['Bard', 'Fighter', 'Gadgeteer', 'Wizard']);
  });

  it('finds the item a typed name means, and makes its treasure line', () => {
    const items = [
      { name: 'Lantern of the Drowned', rarity: 'rare', value: 2000 },
      { name: 'Rope', rarity: '', value: null },
    ];
    expect(itemNamed(items, '  lantern of the drowned ')?.name).toBe('Lantern of the Drowned');
    expect(itemNamed(items, 'Lantern of teh Drowned')).toBeUndefined();
    expect(itemNamed(items, ' ')).toBeUndefined();
    expect(treasureLineFor(items[0])).toEqual({ name: 'Lantern of the Drowned', kind: 'item', rarity: 'rare', value_gp: 2000 });
    expect(treasureLineFor(items[1]).value_gp).toBe(0);
  });
});
