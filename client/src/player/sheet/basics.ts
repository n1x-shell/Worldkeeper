/**
 * "Fill in" for a class chosen on a blank sheet (characters-6): everything the class gives at the sheet's level, in one
 * go. Pure functions (no browser), so tests use them too. Only fills what is missing or wrong for the class; a part
 * the player wrote by hand (hit points, features of their own) is kept.
 */
import { mod, type Feature, type Sheet, type SheetChar } from '../../../../shared/sheet';
import { backgroundInfo, classInfo, hitPointsFor, resourcesFor, spellSlotsFor } from '../../../../shared/rules2024';
import type { RulesView } from '../../../../shared/rulesView';
import { classFeaturesFor, hasClassRules } from './srd';

/** Add features that aren't there yet (by name and source), keeping the ones the player wrote or changed. */
export const mergeFeatures = (have: Feature[], add: Feature[]) => [...have, ...add.filter((a) => !have.some((h) => h.name === a.name && h.source === a.source))];

/** Whether the sheet still lacks its class's basics: no saving throws yet, or another class's Hit Die. */
export function needsClassBasics(v: SheetChar): boolean {
  const info = classInfo(v.class_name);
  return !!info && (!(v.sheet.saves ?? []).length || v.sheet.hitDie !== `d${info.hitDie}`);
}

/** What "Fill in" sets, in words, for the bar that offers it. */
export function classBasicsList(v: SheetChar, rules: RulesView | null): string[] {
  const info = classInfo(v.class_name);
  if (!info) return [];
  return [
    'saving throws',
    'Hit Die',
    ...(v.sheet.maxHp ? [] : ['hit points']),
    'training',
    ...(rules && hasClassRules(rules, info.name) ? ['features'] : []),
    ...(info.caster ? ['spell slots'] : []),
    ...(resourcesFor(info.name, v.level, v.sheet).length ? ['class resources'] : []),
  ];
}

/**
 * The sheet's changes for its class at its level: saving throws, Hit Die, armour, weapon and tool training, the
 * spellcasting ability and class resources (as before), and now the class features, the spell slots (keeping those
 * spent) and, when the sheet has none, hit points at the fixed value (the Hit Die's maximum at level 1, the average
 * after, with Constitution each level).
 */
export function classBasics(v: SheetChar, rules: RulesView | null): Partial<Sheet> {
  const info = classInfo(v.class_name);
  if (!info) return {};
  const s = v.sheet;
  const bgi = backgroundInfo(s.background);
  const out: Partial<Sheet> = {
    saves: info.saves,
    hitDie: `d${info.hitDie}`,
    armorTraining: info.armor,
    weaponProf: info.weapons,
    toolProf: [info.tools, bgi?.tool].filter(Boolean).join('; ') || s.toolProf,
    spellAbility: info.spellAbility ?? s.spellAbility,
    resources: resourcesFor(info.name, v.level, s),
  };
  if (rules && hasClassRules(rules, info.name)) out.classFeatures = mergeFeatures(s.classFeatures ?? [], classFeaturesFor(rules, info.name, v.level, s.subclass));
  if (info.caster) {
    const have = s.spellSlots ?? {};
    out.spellSlots = Object.fromEntries(Object.entries(spellSlotsFor(info.name, v.level)).map(([k, n]) => [k, { max: n, used: Math.min(n, have[k]?.used ?? 0) }]));
  }
  if (!s.maxHp) {
    const max = hitPointsFor(info.hitDie, v.level, mod(s, 'CON'));
    out.maxHp = max;
    out.hp = max;
  }
  return out;
}
