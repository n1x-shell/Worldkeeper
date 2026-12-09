/**
 * What each of the fifteen conditions does, in short (1.1.19, UX review live-5): shown on the Conditions page, behind a
 * condition on a combatant in the tracker, on the GM screen and in search.
 *
 * Short summaries in our own words of the conditions in the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards
 * of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons
 * Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
 */
import { CONDITIONS_2024 } from './domain';

export type ConditionName = (typeof CONDITIONS_2024)[number];

export interface ConditionRule {
  name: ConditionName;
  /** One line: what matters most at the table. */
  short: string;
  /** The rule in a few short points. */
  points: string[];
}

/** Said wherever the summaries are shown in full. */
export const CONDITIONS_SOURCE = 'Summarised from the SRD 5.2.1 (CC BY 4.0).';

const RULES: Record<ConditionName, Omit<ConditionRule, 'name'>> = {
  Blinded: {
    short: 'Cannot see; attacks against it have Advantage, its own attacks have Disadvantage.',
    points: ['It cannot see, and fails any ability check that needs sight.', 'Attack rolls against it have Advantage; its attack rolls have Disadvantage.'],
  },
  Charmed: {
    short: 'Cannot attack the charmer; the charmer has Advantage on social checks against it.',
    points: ['It cannot attack the charmer, or target the charmer with damaging abilities or magical effects.', 'The charmer has Advantage on any ability check to deal with it socially.'],
  },
  Deafened: {
    short: 'Cannot hear; fails any check that needs hearing.',
    points: ['It cannot hear, and fails any ability check that needs hearing.'],
  },
  Exhaustion: {
    short: 'Levels 1 to 6: each level takes 2 from every d20 test and 5 feet from Speed; level 6 is death.',
    points: [
      'It has a level of exhaustion from 1 to 6; gaining it again adds a level.',
      'Each d20 Test (ability check, attack roll, saving throw) takes a penalty of 2 times the level.',
      'Its Speed drops by 5 feet times the level.',
      'At level 6 it dies.',
      'A Long Rest takes away one level; at level 0 the condition ends.',
    ],
  },
  Frightened: {
    short: 'Disadvantage on checks and attacks while it can see the source; cannot willingly move closer to it.',
    points: ['While the source of its fear is in sight, it has Disadvantage on ability checks and attack rolls.', 'It cannot willingly move closer to the source of its fear.'],
  },
  Grappled: {
    short: 'Speed 0; Disadvantage on attacks against anyone but the grappler, who can drag it along.',
    points: [
      'Its Speed is 0 and cannot be increased.',
      'It has Disadvantage on attack rolls against any target other than the grappler.',
      'The grappler can drag or carry it when moving, at 1 extra foot of movement for every foot, unless it is Tiny or two or more sizes smaller.',
      'It can use its action to try to escape (against the grapple’s escape DC).',
    ],
  },
  Incapacitated: {
    short: 'No actions, Bonus Actions or Reactions; Concentration breaks; cannot speak.',
    points: [
      'It cannot take any action, Bonus Action or Reaction.',
      'Its Concentration is broken.',
      'It cannot speak.',
      'If it is Incapacitated when Initiative is rolled, it rolls with Disadvantage.',
    ],
  },
  Invisible: {
    short: 'Cannot be seen; attacks against it have Disadvantage, its own attacks have Advantage.',
    points: [
      'If it is Invisible when Initiative is rolled, it rolls with Advantage.',
      'Effects that need their target to be seen do not affect it, unless their maker can somehow see it. What it wears or carries is hidden too.',
      'Attack rolls against it have Disadvantage; its attack rolls have Advantage. A creature that can somehow see it gets no such edge against it.',
    ],
  },
  Paralyzed: {
    short: 'Incapacitated and Speed 0; fails Strength and Dexterity saves; a hit from within 5 feet is a Critical Hit.',
    points: [
      'It is Incapacitated.',
      'Its Speed is 0 and cannot be increased.',
      'It fails Strength and Dexterity saving throws.',
      'Attack rolls against it have Advantage.',
      'Any attack roll that hits it from within 5 feet is a Critical Hit.',
    ],
  },
  Petrified: {
    short: 'Turned to stone: Incapacitated, Speed 0, Resistance to all damage, fails Strength and Dexterity saves.',
    points: [
      'It and what it wears or carries (not magic items) turn to a solid substance, usually stone; it weighs ten times as much and stops ageing.',
      'It is Incapacitated, and its Speed is 0 and cannot be increased.',
      'Attack rolls against it have Advantage.',
      'It fails Strength and Dexterity saving throws.',
      'It has Resistance to all damage, and Immunity to the Poisoned condition.',
    ],
  },
  Poisoned: {
    short: 'Disadvantage on attack rolls and ability checks.',
    points: ['It has Disadvantage on attack rolls and ability checks.'],
  },
  Prone: {
    short: 'Crawls or stands up (half its Speed); Disadvantage on attacks; attacks from within 5 feet have Advantage, from farther Disadvantage.',
    points: [
      'It can only crawl, or spend half its Speed to stand up and end the condition (not with a Speed of 0).',
      'It has Disadvantage on attack rolls.',
      'An attack roll against it has Advantage from within 5 feet, and Disadvantage from farther away.',
    ],
  },
  Restrained: {
    short: 'Speed 0; attacks against it have Advantage, its attacks and Dexterity saves have Disadvantage.',
    points: ['Its Speed is 0 and cannot be increased.', 'Attack rolls against it have Advantage; its attack rolls have Disadvantage.', 'It has Disadvantage on Dexterity saving throws.'],
  },
  Stunned: {
    short: 'Incapacitated; fails Strength and Dexterity saves; attacks against it have Advantage.',
    points: ['It is Incapacitated.', 'It fails Strength and Dexterity saving throws.', 'Attack rolls against it have Advantage.'],
  },
  Unconscious: {
    short: 'Incapacitated and Prone, drops what it holds; fails Strength and Dexterity saves; a hit from within 5 feet is a Critical Hit.',
    points: [
      'It is Incapacitated and Prone, and drops whatever it is holding; when the condition ends it is still Prone.',
      'Its Speed is 0 and cannot be increased.',
      'Attack rolls against it have Advantage.',
      'It fails Strength and Dexterity saving throws.',
      'Any attack roll that hits it from within 5 feet is a Critical Hit.',
      'It is unaware of its surroundings.',
    ],
  },
};

/** The fifteen, in the order of CONDITIONS_2024. */
export const CONDITION_RULES: ConditionRule[] = CONDITIONS_2024.map((name) => ({ name, ...RULES[name] }));

/** A condition's rule by its name (any case), or null for a name that is not one of the fifteen. */
export function conditionRule(name: string): ConditionRule | null {
  const n = name.trim().toLowerCase();
  return CONDITION_RULES.find((c) => c.name.toLowerCase() === n) ?? null;
}

/** The rule as one block of text, for a tooltip. */
export const conditionText = (c: ConditionRule) => `${c.name}: ${c.points.join(' ')}`;

/** The anchor of a condition's card on the Conditions page (/conditions#prone). */
export const conditionAnchor = (name: string) => name.toLowerCase();

/**
 * The conditions that fit what was typed in search: a name begun ("pro" for Prone), or the word "condition" with or
 * without one ("prone condition", "conditions"). Up to `limit`, best first.
 */
export function conditionMatches(query: string, limit = 3): ConditionRule[] {
  const words = query
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .filter((w) => !/^conditions?$/.test(w));
  if (!words.length) return [];
  const word = words.join(' ');
  if (word.length < 3) return [];
  return CONDITION_RULES.filter((c) => c.name.toLowerCase().startsWith(word)).slice(0, limit);
}
