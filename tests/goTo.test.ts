/**
 * "Go to" in the search panel (1.1.15; UX review nav-1, jobs-7, atlas-2, plans-1, characters-14): typing a page's
 * name, or an everyday word for it, offers the page itself, by the sidebar's own rules.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GO_TO_WORDS, goToMatches, goToText } from '../shared/goTo';
import { goToEntries, type GoToRules } from '../client/src/components/goToEntries';
import { DEBUG_ONLY, LIBRARY, NEEDS_PACK, WORKSPACES } from '../client/src/components/navigation';

const root = path.resolve(__dirname, '..');
// The app's pages with an address of their own (no ":" or "*"), as App.tsx lists them.
const routes = new Set([...fs.readFileSync(path.join(root, 'client/src/App.tsx'), 'utf8').matchAll(/path="([a-z][^"]*)"/g)].map((m) => `/${m[1]}`).filter((p) => !/[:*]/.test(p)));
const menu = new Set([...WORKSPACES.flatMap((w) => w.groups.flatMap((g) => g.items)), ...LIBRARY.items].map((i) => i.to));

const rules = (o: Partial<GoToRules> & { debug?: boolean; packs?: string[] } = {}): GoToRules => ({
  visible: (it) => (o.debug || !DEBUG_ONLY.has(it.to)) && (!NEEDS_PACK[it.to] || (o.packs ?? []).includes(NEEDS_PACK[it.to])),
  labelOf: (it) => it.label,
  realms: [{ id: 'oros', name: 'Oros', icon: 'compass', archived: false }],
  isPage: (p) => routes.has(p) || p === '/atlas/battle-map',
  ...o,
});
const go = (q: string, r = rules()) => goToMatches(goToEntries(r), q).map((e) => e.to);

describe('the extra words', () => {
  it('cover the pages a GM could not find', () => {
    for (const to of [
      '/atlas/battle-map',
      '/atlas/world-map',
      '/atlas?new=1',
      '/atlas',
      '/settings',
      '/campaign',
      '/campaign/sessions',
      '/dice',
      '/backups',
      '/books',
      '/generators',
      '/names',
      '/tables',
      '/campaign/handouts',
      '/tracker',
    ])
      expect(GO_TO_WORDS[to]?.words.length, to).toBeGreaterThan(0);
    expect(GO_TO_WORDS['/atlas/battle-map'].words).toEqual(expect.arrayContaining(['battle map', 'plan', 'floor plan', 'dungeon map', 'tavern map', 'grid']));
  });

  it('lead to pages of the app: each address is a sidebar item or a page of its own (or the battle map maker, coming)', () => {
    for (const to of Object.keys(GO_TO_WORDS)) {
      const p = to.split('?')[0];
      expect(menu.has(to) || menu.has(p) || routes.has(p) || p === '/atlas/battle-map', to).toBe(true);
      // One with no sidebar item of its own needs a name to be shown by.
      if (!menu.has(to)) expect(GO_TO_WORDS[to].label, to).toBeTruthy();
    }
  });
});

describe('Go to', () => {
  it('finds the page for what the GM typed, first', () => {
    expect(go('battle map')[0]).toBe('/atlas/battle-map');
    expect(go('battlemap')[0]).toBe('/atlas/battle-map');
    expect(go('Battle-Map')[0]).toBe('/atlas/battle-map');
    expect(go('floor plan')[0]).toBe('/atlas/battle-map');
    expect(go('dice')[0]).toBe('/dice');
    expect(go('backup')[0]).toBe('/backups');
    expect(go('restore')[0]).toBe('/backups');
    expect(go('settings')[0]).toBe('/settings');
    expect(go('version')[0]).toBe('/settings');
    expect(go('world map')[0]).toBe('/atlas/world-map');
    expect(go('draw a world map')[0]).toBe('/atlas/world-map');
    expect(go('handout')[0]).toBe('/campaign/handouts');
    expect(go('qr')[0]).toBe('/campaign');
    expect(go('upload map')[0]).toBe('/atlas?new=1');
    // A way to make one first (homebrew-1), then the page that lists them.
    expect(go('monster').slice(0, 2)).toEqual(['/books?tab=own&new=creature', '/books']);
    expect(go('random table')[0]).toBe('/tables');
    expect(go('fight')[0]).toBe('/tracker');
    expect(go('prep')).toContain('/campaign/sessions');
    // A sentence that holds the words.
    expect(go('make a battle map for tonight')[0]).toBe('/atlas/battle-map');
  });

  it('says where each page sits, and why it was found', () => {
    const [qr] = goToMatches(goToEntries(rules()), 'qr');
    expect(qr).toMatchObject({ where: 'Campaign', byName: false });
    expect(qr.hint).toMatch(/table/i);
    const [maker] = goToMatches(goToEntries(rules()), 'world map');
    expect(maker).toMatchObject({ label: 'Draw a world map', where: 'Atlas' });
    expect(goToMatches(goToEntries(rules()), 'backups')[0]).toMatchObject({ where: 'Library', byName: true });
  });

  it('lists the library’s own worlds and realms', () => {
    expect(go('oros')[0]).toBe('/realm/oros');
  });

  it('keeps to the sidebar’s rules: pages for developers in debug mode only, a pack’s pages with the pack only', () => {
    expect(go('style guide')).not.toContain('/style-guide');
    expect(go('style guide', rules({ debug: true }))[0]).toBe('/style-guide');
    expect(go('open questions')).not.toContain('/open-questions');
    expect(go('open questions', rules({ packs: ['worldkeeper'] }))[0]).toBe('/open-questions');
    // A page the sidebar hides (its module off) is not offered by its extra words either.
    const noDice = rules({ visible: (it) => it.to !== '/dice' });
    expect(go('dice', noDice)).not.toContain('/dice');
  });

  it('offers a page that has no sidebar item only where it is a page of the app', () => {
    // Every address in the table has a sidebar item today; a later one without would be offered only as a real page.
    GO_TO_WORDS['/zz-sketch'] = { label: 'Sketchbook', words: ['sketchbook'] };
    try {
      expect(go('sketchbook', rules({ isPage: () => false }))).not.toContain('/zz-sketch');
      expect(go('sketchbook', rules({ isPage: (p) => p === '/zz-sketch' }))).toContain('/zz-sketch');
    } finally {
      delete GO_TO_WORDS['/zz-sketch'];
    }
  });

  it('lists each page once, and nothing for a letter or for nonsense', () => {
    const found = go('map');
    expect(new Set(found).size).toBe(found.length);
    expect(go('m')).toEqual([]);
    expect(go('zzqx')).toEqual([]);
    expect(goToText(' Battle-Maps! ')).toBe('battle maps');
  });
});
