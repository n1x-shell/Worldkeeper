/**
 * The pages the search panel's "Go to" can offer (shared/goTo.ts): every item of the sidebar's workspaces and the
 * Library menu, by the same rules as the sidebar (pages for developers only in debug mode, a setting pack's pages only
 * with the pack, a module's pages only with the module on, the library's own worlds and realms), each with its extra
 * words; then the addresses that have extra words but no sidebar item, where they are pages of the app.
 */
import { GO_TO_WORDS, type GoToEntry } from '../../../shared/goTo';
import { LIBRARY, WORKSPACES, withRealms, workspaceFor, type Item } from './navigation';
import type { RealmIcon } from '../../../shared/realms';

export interface GoToRules {
  /** Shown in the sidebar? (debug, pack and module rules) */
  visible: (it: Item) => boolean;
  /** Its name here (a setting pack may name it otherwise). */
  labelOf: (it: Item) => string;
  realms: { id: string; name: string; icon: RealmIcon; archived: boolean; parent_id?: string | null }[];
  /** Is this address a page of the app (not "no such page", and not read as a record or map id)? */
  isPage: (path: string) => boolean;
}

const LIBRARY_LABEL = 'Library';

export function goToEntries(rules: GoToRules): GoToEntry[] {
  const out: GoToEntry[] = [];
  const known = new Set<string>();
  const hidden = new Set<string>();
  const add = (it: Item, where: string) => {
    known.add(it.to);
    if (!rules.visible(it)) return hidden.add(it.to);
    const extra = GO_TO_WORDS[it.to];
    out.push({ to: it.to, label: rules.labelOf(it), where, hint: extra?.hint, words: extra?.words, external: it.external });
  };
  for (const w of WORKSPACES) for (const g of w.groups) for (const it of withRealms(g, rules.realms).items) add(it, w.label);
  for (const it of LIBRARY.items) add(it, LIBRARY_LABEL);
  for (const [to, extra] of Object.entries(GO_TO_WORDS)) {
    if (known.has(to) || !extra.label) continue;
    const path = to.split('?')[0];
    // Hidden by the same rules as the sidebar (the page it opens has a hidden item, or its module is off).
    if (hidden.has(path) || !rules.visible({ to: path, label: extra.label } as Item) || !rules.isPage(path)) continue;
    const ws = workspaceFor(path);
    out.push({ to, label: extra.label, where: ws === 'library' ? LIBRARY_LABEL : (WORKSPACES.find((w) => w.id === ws)?.label ?? ''), hint: extra.hint, words: extra.words, first: extra.first });
  }
  return out;
}
