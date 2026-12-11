/**
 * Words about the GM's books and their own items and spells (1.1.26): counts with their singulars right, what an
 * import brought in, what switching a pack off hides, and which classes can be given a spell. Pure, so it is tested.
 */

/** The kinds of rule a pack holds, in the order they are listed, with the word for one and for many. */
export const RULE_KINDS: [kind: string, one: string, many: string][] = [
  ['spell', 'spell', 'spells'],
  ['species', 'species', 'species'],
  ['class', 'class', 'classes'],
  ['subclass', 'subclass', 'subclasses'],
  ['background', 'background', 'backgrounds'],
  ['feat', 'feat', 'feats'],
  ['creature', 'creature', 'creatures'],
  ['item', 'item', 'items'],
];

/** "a, b and c". */
export const andList = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : (words[0] ?? ''));

/** "1 spell, 3 species, 12 items": the kinds there are, none of the zeros. */
export function countWords(counts: Record<string, number | undefined>, { and = false }: { and?: boolean } = {}) {
  const words = RULE_KINDS.filter(([k]) => counts[k]).map(([k, one, many]) => `${counts[k]!.toLocaleString('en')} ${counts[k] === 1 ? one : many}`);
  return and ? andList(words) : words.join(', ');
}

/** "Imported 1 book: 1 spell, 1 species." or "Imported 2 books, but they held nothing this app reads." */
export function importSummary(books: number, counts: Record<string, number | undefined>) {
  const what = countWords(counts);
  const head = `Imported ${books} book${books === 1 ? '' : 's'}`;
  return what ? `${head}: ${what}.` : `${head}, but they held nothing this app reads.`;
}

/** Under a pack just switched off: what it took away, and that sheets keep theirs. */
export function packOffNote(counts: Record<string, number | undefined>) {
  const what = countWords(counts, { and: true });
  const kinds = RULE_KINDS.filter(([k]) => counts[k]);
  const one = kinds.length === 1 && counts[kinds[0][0]] === 1;
  return what ? `Off: its ${what} ${one ? 'is' : 'are'} hidden everywhere. Sheets keep what they already have.` : 'Off. Sheets keep what they already have.';
}

/**
 * The classes a spell can be put on the list of: those that cast spells (by the 2024 rules' tables, or because the
 * books give them spells), and any the spell already has.
 */
export function spellListClasses(classes: string[], isCaster: (cls: string) => boolean, spells: { classes: string[] }[], ticked: string[]) {
  const withSpells = new Set(spells.flatMap((s) => s.classes));
  return [...new Set([...classes.filter((c) => isCaster(c) || withSpells.has(c)), ...ticked])].sort();
}

/** The item a typed name means, among the books' and the GM's own, ignoring case and spaces at the ends. */
export function itemNamed<T extends { name: string }>(items: T[], typed: string): T | undefined {
  const n = typed.trim().toLowerCase();
  return n ? items.find((i) => i.name.toLowerCase() === n) : undefined;
}

/** The party's treasure line for an item from the books or the GM's own: its name as the books write it, its rarity and worth. */
export const treasureLineFor = (item: { name: string; rarity: string; value: number | null }) => ({ name: item.name, kind: 'item' as const, rarity: item.rarity, value_gp: item.value ?? 0 });
