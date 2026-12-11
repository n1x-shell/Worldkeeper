/**
 * The character builder's steps and how far a build has come: pure functions (no browser), so tests use them too.
 */
import { classInfo, masteryCount, spellCounts } from '../../../../shared/rules2024';
import { expertiseCount, placedScores, type Build, type buildSheet } from './compute';

export const STEPS = ['People', 'Class', 'Background', 'Abilities', 'Skills', 'Equipment', 'Spells', 'Details', 'Ties', 'Sheet'] as const;
/** The step that is optional: shown so, and left out of the count (characters-17). */
export const OPTIONAL_STEP = 8;
/** The steps' names: the first is "Species" when the world shows no peoples (characters-10). */
export const stepNames = (peoples: boolean): string[] => (peoples ? [...STEPS] : ['Species', ...STEPS.slice(1)]);

/**
 * A species from the rules alone, in a line for its card (characters-10): "Medium, 30 ft. Darkvision, Dwarven
 * Resilience, Stonecunning", so the choice isn't made blind.
 */
export function speciesLine(r: { size?: string[]; speed?: number; traits?: { name: string }[] } | undefined): string {
  if (!r) return '';
  const head = [(r.size ?? []).join(' or '), r.speed ? `${r.speed} ft` : ''].filter(Boolean).join(', ');
  const traits = (r.traits ?? []).map((t) => t.name).join(', ');
  return [head, traits].filter(Boolean).join('. ');
}
/** Where a species' rules come from, short enough for a badge: "The Oros worldbook's rules (CC BY 4.0)" is "Oros worldbook". */
export const sourceBadge = (source: string | undefined) =>
  (source ?? '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/^The\s+/, '')
    .replace(/[’']s rules$/, '')
    .trim() || undefined;

export interface StepTodo {
  step: number;
  what: string;
  /** The step's name, as the stepper shows it. */
  where: string;
}

/**
 * What's still to choose, by step: the same list the finished sheet checks. A step is done when nothing in it is
 * left (Equipment once there's a class to equip and the step has been looked at, Ties once anything is written there,
 * the sheet once all is done). Ties is optional, so the count leaves it out: a finished character is "9 of 9".
 */
export function progress(b: Build, sheet: ReturnType<typeof buildSheet>, bgFixed: boolean, peoples = true) {
  const info = classInfo(b.cls);
  const counts = spellCounts(b.cls, b.level);
  const items: [number, boolean, string][] = [
    [0, !!b.people, peoples ? 'a people' : 'a species'],
    [1, !!info, 'a class'],
    [1, b.level < 3 || !!b.subclass, 'a subclass'],
    [2, !!b.background, 'a background'],
    [2, !b.background || bgFixed || b.bgAbilities.length === 3, 'the three abilities your background raises'],
    [3, placedScores(b) === 6, 'all six ability scores'],
    [3, b.bonusMode === '1-1-1' ? b.bgAbilities.length === 3 : !!b.plusTwo && !!b.plusOne, "your background's increases"],
    [4, !info || b.classSkills.length >= info.skillCount, `${info?.skillCount ?? 0} class skills`],
    [4, b.expertise.length >= expertiseCount(b.cls, b.level), 'Expertise'],
    [4, b.languages.length >= 2, 'two languages'],
    [4, b.masteries.length >= masteryCount(b.cls, b.level), 'weapon masteries'],
    [6, !info?.caster || info.outsideSrd || (sheet.sheet.spells?.length ?? 0) >= counts.cantrips + counts.prepared, 'spells'],
    [7, !!b.name, 'a name'],
  ];
  const names = stepNames(peoples);
  const todo: StepTodo[] = items.filter(([, ok]) => !ok).map(([step, , what]) => ({ step, what, where: names[step] }));
  const ties = !!(b.start || b.hometown || b.faction || b.family || b.rival || b.debt || b.notes);
  const done = STEPS.map((_, i) => {
    if (i === 5) return !!info && (b.seen ?? []).includes(5);
    if (i === 8) return ties;
    if (i === 9) return todo.length === 0;
    if (i === 6 && !info) return false;
    if (i === 4 && !info) return false;
    return !todo.some((t) => t.step === i);
  });
  const counted = done.filter((_, i) => i !== OPTIONAL_STEP);
  return { todo, done, count: { done: counted.filter(Boolean).length, of: counted.length } };
}
