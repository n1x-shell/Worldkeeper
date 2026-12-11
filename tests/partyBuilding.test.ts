/** Making a character (1.1.25, characters-6, -10, -17): the "Fill in" bar's arithmetic and the builder's honest count. */
import { describe, expect, it } from 'vitest';
import { classBasics, classBasicsList, needsClassBasics } from '../client/src/player/sheet/basics.js';
import { progress, sourceBadge, speciesLine, stepNames } from '../client/src/player/builder/progress.js';
import { buildSheet, EMPTY_BUILD, type Build } from '../client/src/player/builder/compute.js';
import spells from '../shared/srd/spells.json';
import text from '../shared/srd/text.json';
import { srdRulesView } from '../shared/rulesView.js';

const rules = srdRulesView(text, spells);
const blank = (class_name: string, level = 1, sheet: Record<string, unknown> = {}) => ({
  name: 'Brakka',
  species: '',
  class_name,
  level,
  sheet: { abilities: { STR: 10, DEX: 10, CON: 14, INT: 10, WIS: 15, CHA: 10 }, ...sheet },
});

describe('Fill in, for a class chosen on a blank sheet', () => {
  it('is offered until the basics are there', () => {
    expect(needsClassBasics(blank(''))).toBe(false);
    expect(needsClassBasics(blank('Cleric'))).toBe(true);
    expect(needsClassBasics(blank('Cleric', 1, { saves: ['WIS', 'CHA'], hitDie: 'd8' }))).toBe(false);
    // Another class's Hit Die: offered again.
    expect(needsClassBasics(blank('Fighter', 1, { saves: ['WIS', 'CHA'], hitDie: 'd8' }))).toBe(true);
  });

  it('fills in everything the class gives at the level: hit points, features and spell slots too', () => {
    const v = blank('Cleric');
    const out = classBasics(v, rules);
    expect(out).toMatchObject({ saves: ['WIS', 'CHA'], hitDie: 'd8', spellAbility: 'WIS', maxHp: 10, hp: 10, spellSlots: { 1: { max: 2, used: 0 } } });
    expect(out.classFeatures?.map((f) => f.name)).toContain('Spellcasting');
    expect(classBasicsList(v, rules)).toEqual(['saving throws', 'Hit Die', 'hit points', 'training', 'features', 'spell slots']);
    expect(classBasicsList(blank('Cleric', 2), rules)).toContain('class resources');
    // At level 3: the fixed hit points (8 + 2, then 5 + 2 twice) and the level's slots.
    expect(classBasics(blank('Cleric', 3), rules)).toMatchObject({ maxHp: 24, spellSlots: { 1: { max: 4 }, 2: { max: 2 } } });
  });

  it('keeps what is on the sheet already: hit points, slots spent, features written by hand', () => {
    const v = blank('Wizard', 2, { maxHp: 9, hp: 4, spellSlots: { 1: { max: 1, used: 1 } }, classFeatures: [{ name: 'My own', source: '', text: 'x' }] });
    const out = classBasics(v, rules);
    expect(out.maxHp).toBeUndefined();
    expect(out.spellSlots).toEqual({ 1: { max: 3, used: 1 } });
    expect(out.classFeatures?.[0].name).toBe('My own');
    expect(classBasicsList(v, rules)).not.toContain('hit points');
    // A fighter has no slots; without the rules text, no features either.
    const f = classBasics(blank('Fighter'), null);
    expect(f.spellSlots).toBeUndefined();
    expect(f.classFeatures).toBeUndefined();
    expect(f.maxHp).toBe(12);
  });
});

describe('the builder', () => {
  const sheetOf = (b: Build) => buildSheet(b, { world: [], speciesRules: b.people || null, text: rules, spells: rules.spells });

  it('ticks Equipment only once it has been looked at, and leaves the optional Ties out of the count', () => {
    const b: Build = { ...EMPTY_BUILD, people: 'Dwarf', cls: 'Fighter' };
    const before = progress(b, sheetOf(b), true);
    expect(before.done[5]).toBe(false);
    const seen = progress({ ...b, seen: [5] }, sheetOf(b), true);
    expect(seen.done[5]).toBe(true);
    expect(seen.count.of).toBe(9);
    expect(seen.count.done).toBe(before.count.done + 1);
    // Ties written in ticks the step but doesn't change the count.
    const ties = progress({ ...b, seen: [5], family: 'A sister in the hills' }, sheetOf(b), true);
    expect(ties.done[8]).toBe(true);
    expect(ties.count).toEqual(seen.count);
  });

  it('calls the first step Species when the world shows no peoples', () => {
    expect(stepNames(true)[0]).toBe('People');
    expect(stepNames(false)[0]).toBe('Species');
    const p = progress(EMPTY_BUILD, sheetOf(EMPTY_BUILD), true, false);
    expect(p.todo[0]).toEqual({ step: 0, what: 'a species', where: 'Species' });
  });

  it('describes a species from the rules on its card, with its source short', () => {
    expect(speciesLine(rules.species.Dwarf)).toBe('Medium, 30 ft. Darkvision, Dwarven Resilience, Dwarven Toughness, Stonecunning');
    expect(speciesLine(undefined)).toBe('');
    expect(sourceBadge("The Oros worldbook's rules (CC BY 4.0)")).toBe('Oros worldbook');
    expect(sourceBadge('SRD 5.2.1')).toBe('SRD 5.2.1');
    expect(sourceBadge(undefined)).toBeUndefined();
  });
});
