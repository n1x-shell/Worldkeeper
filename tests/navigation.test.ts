/**
 * The app shell's navigation (docs/DESIGN_OVERHAUL.md, section 5): every page the old sidebar linked to still has a
 * home in a workspace or the Library menu, and every route belongs to the right workspace.
 */
import { describe, expect, it } from 'vitest';
import { LIBRARY, LIBRARY_GROUPS, WORKSPACES, activeItem, railRealms, withNextSession, withRealms, workspaceFor, type WorkspaceId } from '../client/src/components/navigation';

// The 66 links of the sidebar before the overhaul (v0.3.7), plus the style guide added then.
const OLD =
  `/ /world /atlas /realm/aetheris /realm/kaelmar /realm/ethereal /timeline /browse/cosmology /browse/pantheon /browse/cultures /browse/magic /browse/all /browse/regions /browse/landmarks /browse/npcs /browse/factions /browse/artifacts /browse/creatures /browse/events /mysteries /graph /campaigns /campaign /campaign/adventures /campaign/arcs /campaign/quests /campaign/standing /campaign/faction-web /campaign/return /campaign/treasure /campaign/handouts /campaign/bastions /campaign/sessions /campaign/calendar /campaign/regions /campaign/encounters /campaign/party /campaign/journal /campaign/party-export /dm /tracker /tracker/quick /conditions /npc-ref /names /agendas /rumours /world-events /tables /dice /rules /books /quick-reference /notes /search /publish /import /review /consistency /open-questions /broken /history /documents /backups /style-guide /settings`.split(
    ' ',
  );

// The Realms group lists the library's realms: here, the setting's.
const SETTING = [
  { id: 'aetheris', name: 'Aetheris', icon: 'mountain', archived: false },
  { id: 'kaelmar', name: 'Kaelmar', icon: 'flame', archived: false },
  { id: 'ethereal', name: 'The Ethereal Realm', icon: 'ghost', archived: false },
] as const;
const all = [...WORKSPACES.flatMap((w) => w.groups.flatMap((g) => withRealms(g, [...SETTING]).items)), ...LIBRARY.items].map((i) => i.to);

describe('navigation', () => {
  it('keeps every old link, once (NPC Quick Reference is in Characters and in Live on purpose)', () => {
    // Story Arcs was the Adventures page again (1.1.21, campaign-9): its address opens Adventures, grouped by arc.
    for (const to of OLD.filter((x) => x !== '/campaign/arcs')) expect(all, to).toContain(to);
    expect(all).not.toContain('/campaign/arcs');
    const twice = ['/npc-ref'];
    expect(all.filter((to) => to === '/npc-ref')).toHaveLength(2);
    expect(new Set(all).size).toBe(all.length - twice.length);
  });
  it('has the five workspaces in order', () => {
    expect(WORKSPACES.map((w) => w.label)).toEqual(['Codex', 'Campaign', 'Characters', 'Atlas', 'Live']);
  });
  it.each([
    ['/', 'codex'],
    ['/e/SET-001', 'codex'],
    ['/browse/npcs', 'codex'],
    ['/kaelmar/vaults', 'codex'],
    ['/ethereal/explorer', 'codex'],
    ['/new', 'codex'],
    ['/campaign', 'campaign'],
    ['/campaigns', 'campaign'],
    ['/adventure/4', 'campaign'],
    ['/session/2', 'campaign'],
    ['/campaign/party', 'characters'],
    ['/books', 'live'],
    ['/names', 'live'],
    ['/generators', 'live'],
    ['/tables', 'live'],
    ['/npc-ref', 'characters'],
    ['/atlas', 'atlas'],
    ['/atlas/3', 'atlas'],
    ['/atlas/explore/3', 'atlas'],
    ['/atlas/world-map', 'atlas'],
    ['/atlas/battle-map', 'atlas'],
    ['/campaign/live', 'live'],
    ['/tracker', 'live'],
    ['/tracker/12', 'live'],
    ['/dm', 'live'],
    ['/settings', 'library'],
    ['/search', 'library'],
    ['/review', 'library'],
  ])('%s belongs to %s', (path, ws) => {
    expect(workspaceFor(path)).toBe(ws);
  });

  it('keeps a page listed in two workspaces in the one the GM came from (1.1.20, live-13)', () => {
    expect(workspaceFor('/npc-ref', 'live')).toBe('live');
    expect(workspaceFor('/npc-ref', 'characters')).toBe('characters');
    expect(workspaceFor('/npc-ref', 'codex')).toBe('characters');
    expect(workspaceFor('/dm', 'characters')).toBe('live');
  });

  it('puts the reference books and the makers where a GM looks (1.1.15)', () => {
    const labels = (id: WorkspaceId) => Object.fromEntries(WORKSPACES.find((w) => w.id === id)!.groups.map((g) => [g.title, g.items.map((i) => i.label)]));
    expect(labels('characters')).toEqual({ Party: ['Party and Characters', 'Make a Character'], Reference: ['NPC Quick Reference'] });
    expect(labels('live').Reference).toContain('Creatures and Items');
    expect(labels('live').Reference).toContain('NPC Quick Reference');
    expect(labels('live')['Make it up']).toEqual(['Names', 'People and Shops', 'Random Tables']);
    expect(labels('atlas')).toEqual({ 'Make a map': ['Draw a world map', 'Add a map picture', 'Battle maps'], Manage: ['Manage maps'] });
  });

  it('groups the Campaign sidebar by what the pages do (1.1.21, campaign-8)', () => {
    const labels = Object.fromEntries(WORKSPACES.find((w) => w.id === 'campaign')!.groups.map((g) => [g.title, g.items.map((i) => i.label)]));
    expect(labels).toEqual({
      Campaign: ['Overview', 'Sessions', 'Session Journal', 'Calendar', 'All Campaigns'],
      Prepare: ['Adventures', 'Encounters', 'Quests', 'Handouts', 'Treasure', 'Rumours'],
      'The world moves': ['Faction Agendas', 'Faction Standing', 'Faction Web', 'State of the World', 'The Return', 'World Events', 'Bastions and Downtime'],
      'For players': ['Players’ handbook and links', 'What the Party Knows', 'Publish the handbook online'],
    });
  });

  it('puts the next session under Overview, to its prep (1.1.21, campaign-3)', () => {
    const g = WORKSPACES.find((w) => w.id === 'campaign')!.groups[0];
    const with2 = withNextSession(g, { id: 7, number: 2, title: 'What the Hum Wants' });
    expect(with2.items.slice(0, 3).map((i) => [i.label, i.to])).toEqual([
      ['Overview', '/campaign'],
      ['Next session: 2 · What the Hum Wants', '/session/7'],
      ['Sessions', '/campaign/sessions'],
    ]);
    expect(withNextSession(g, { id: 8, number: 3, title: '' }).items[1].label).toBe('Next session: 3');
    expect(withNextSession(g, null)).toBe(g);
    const other = WORKSPACES.find((w) => w.id === 'campaign')!.groups[1];
    expect(withNextSession(other, { id: 7, number: 2, title: 'x' })).toBe(other);
    // On its page the next session is lit, not Sessions; another session still lights Sessions.
    const items = WORKSPACES.find((w) => w.id === 'campaign')!.groups.flatMap((x) => withNextSession(x, { id: 7, number: 2, title: 'x' }).items);
    expect(activeItem('/session/7', items)).toBe('/session/7');
    expect(activeItem('/session/6', items)).toBe('/campaign/sessions');
  });
});

describe('the Library menu (1.1.32, library-4, nav-11)', () => {
  const menu = LIBRARY_GROUPS.map((g) => [g.title, g.items.filter((i) => i.menu !== false).map((i) => i.label)]);
  it('groups its pages by what they are for, each once, with Help last of the GM’s', () => {
    expect(Object.fromEntries(menu)).toEqual({
      'For players': ['Publish for Players'],
      'Bring in and share': ['Add and Share', 'Worldbooks'],
      'Tidy and check': ['Canon Review', 'Consistency Check', 'Open Questions', 'Tags', 'Find and Replace', 'Change History'],
      'Set up': ['Templates', 'Rules packs (your books)', 'Settings'],
      'Keep safe': ['Backups'],
      Help: ['Help'],
      'For developers': ['Broken References', 'Source Documents', 'Style Guide'],
    });
    const labels = menu.flatMap(([, l]) => l as string[]);
    expect(new Set(labels).size).toBe(labels.length);
  });
  it('leaves Search and Libraries out of the menu (the top bar and Manage libraries lead there), but keeps them Library pages', () => {
    expect(LIBRARY.items.filter((i) => i.menu === false).map((i) => i.to)).toEqual(['/search', '/libraries']);
    expect(workspaceFor('/search')).toBe('library');
    expect(workspaceFor('/libraries')).toBe('library');
  });
  it('leads to the books’ part of Settings, and lights Settings there, not the part', () => {
    expect(LIBRARY.items.some((i) => i.to === '/settings#rules-packs')).toBe(true);
    expect(activeItem('/settings', LIBRARY.items)).toBe('/settings');
  });
});

describe('the lit sidebar item', () => {
  const items = (id: WorkspaceId) => WORKSPACES.find((w) => w.id === id)!.groups.flatMap((g) => withRealms(g, [...SETTING]).items);
  it.each([
    ['campaign', '/campaign', '/campaign'],
    ['campaign', '/campaign/sessions', '/campaign/sessions'],
    ['campaign', '/session/2', '/campaign/sessions'],
    ['campaign', '/adventure/4', '/campaign/adventures'],
    ['campaign', '/campaign/arcs', '/campaign/adventures'],
    ['live', '/tracker', '/tracker'],
    ['live', '/tracker/12', '/tracker'],
    ['live', '/tracker/quick', '/tracker/quick'],
    ['atlas', '/atlas', '/atlas'],
    ['atlas', '/atlas/3', '/atlas'],
    ['atlas', '/atlas/world-map', '/atlas/world-map'],
    ['atlas', '/atlas/battle-map', '/atlas/battle-map'],
    ['codex', '/e/SET-001', '/browse/all'],
    ['codex', '/e/SET-001/plan', '/browse/all'],
    ['codex', '/new', '/browse/all'],
    ['codex', '/browse/npcs', '/browse/npcs'],
    ['codex', '/realm/aetheris', '/realm/aetheris'],
    ['codex', '/', '/'],
  ] as const)('in %s, %s lights %s', (ws, path, to) => {
    expect(activeItem(path, items(ws))).toBe(to);
  });
  it('lights nothing for a page with no item, and never the item that opens a form (/atlas?new=1)', () => {
    expect(activeItem('/campaign/live', items('campaign'))).toBeUndefined();
    expect(activeItem('/atlas/explore/3', items('atlas'))).toBeUndefined();
    expect(activeItem('/atlas', items('atlas'))).toBe('/atlas');
    expect(items('atlas').some((i) => i.to === '/atlas?new=1')).toBe(true);
  });

  it("has the players' handbook and links in Campaign's For players group, pointing at the overview's card, never lit (1.1.17)", () => {
    const forPlayers = WORKSPACES.find((w) => w.id === 'campaign')!.groups.find((g) => g.title === 'For players')!;
    expect(forPlayers.items.map((i) => [i.label, i.to])).toEqual([
      ['Players’ handbook and links', '/campaign?show=table'],
      ['What the Party Knows', '/campaign/party-export'],
      // Putting the handbook online, where the GM thinks of the players (jobs-15).
      ['Publish the handbook online', '/publish?from=campaign'],
    ]);
    expect(activeItem('/campaign', items('campaign'))).toBe('/campaign');
    expect(workspaceFor('/campaign')).toBe('campaign');
  });
});

describe('the icon rail (nav-12)', () => {
  const realmsGroup = () => withRealms(WORKSPACES.find((w) => w.id === 'codex')!.groups.find((g) => g.title === 'Worlds & Realms')!, [...SETTING]);

  it('shows one icon for all the realms, to the page that lists them, lit on any realm', () => {
    expect(realmsGroup().items.length).toBe(SETTING.length + 1);
    const rail = railRealms(realmsGroup());
    expect(rail.items.map((i) => i.to)).toEqual(['/realms']);
    expect(activeItem('/realm/kaelmar', rail.items)).toBe('/realms');
    expect(activeItem('/realms', rail.items)).toBe('/realms');
  });

  it('leaves every other group as it is', () => {
    const g = WORKSPACES.find((w) => w.id === 'campaign')!.groups[0];
    expect(railRealms(g)).toBe(g);
  });

  it('gives the encounter pages an icon of their own, not the live session’s', () => {
    const icon = (to: string) => WORKSPACES.flatMap((w) => w.groups.flatMap((g) => g.items)).find((i) => i.to === to)!.icon;
    expect(icon('/tracker')).not.toBe(icon('/campaign/live'));
    expect(icon('/campaign/encounters')).not.toBe(icon('/campaign/live'));
  });
});
