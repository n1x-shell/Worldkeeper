/**
 * Where every page sits (docs/DESIGN_OVERHAUL.md, section 5): the five workspaces and their sidebar groups, and the
 * Library menu. URLs are unchanged; tests/navigation.test.ts checks that no page lost its link.
 */
import {
  Archive,
  Atom,
  BookMarked,
  BookCopy,
  BookOpen,
  CalendarDays,
  Castle,
  FileQuestion,
  Clock,
  Compass,
  LayoutTemplate,
  Settings2,
  Crown,
  Dice5,
  Drama,
  Eclipse,
  Eye,
  Feather,
  FileWarning,
  Flag,
  Gavel,
  Gem,
  Gift,
  Globe2,
  Grid3x3,
  HeartPulse,
  History,
  Home,
  ImagePlus,
  KeyRound,
  Landmark,
  Library,
  LibraryBig,
  ListChecks,
  Map as MapIcon,
  MapPinned,
  MessageCircleQuestion,
  Network,
  Orbit,
  NotebookPen,
  Palette,
  Printer,
  Radio,
  Scale,
  ScrollText,
  Search,
  Settings,
  LifeBuoy,
  Shield,
  Replace,
  Signature,
  Store,
  Tags,
  Skull,
  Sparkles,
  Sword,
  Swords,
  Table2,
  Upload,
  UserPlus,
  UserSquare2,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { RealmIcon } from '../../../shared/realms';
import { REALM_ICON_COMPONENTS } from './realmIcons';

/** The sidebar group that lists the library's worlds, continents and planes. */
export const REALMS_GROUP = 'Worlds & Realms';
/** The Campaign workspace's first group, where the next session is listed under Overview. */
export const CAMPAIGN_GROUP = 'Campaign';

export type Item = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Opens in a new tab (outside the GM shell). */ external?: boolean;
  /** How far it's nested (a continent inside its world). */ depth?: number;
  /** Its name where a setting pack is installed: [pack, label]. */
  packLabel?: [string, string];
  /** Other addresses that light it in the sidebar (a session lights Sessions), when no item names them more closely. */
  also?: RegExp;
  /** In the sidebar, but left out of the Library menu (the menu has another way there). */
  menu?: false;
};
export type Group = { title: string; items: Item[] };
export type WorkspaceId = 'codex' | 'campaign' | 'characters' | 'atlas' | 'live';
export type Workspace = { id: WorkspaceId; label: string; icon: LucideIcon; home: string; groups: Group[] };

export const WORKSPACES: Workspace[] = [
  {
    id: 'codex',
    label: 'Codex',
    icon: BookOpen,
    home: '/',
    groups: [
      {
        title: 'World',
        items: [
          { to: '/', label: 'World Dashboard', icon: Home },
          { to: '/world', label: 'World Overview', icon: Globe2 },
          { to: '/timeline', label: 'World Timeline', icon: Clock },
          { to: '/browse/cosmology', label: 'Cosmology', icon: Atom },
          { to: '/browse/pantheon', label: 'Pantheon', icon: Crown },
          { to: '/browse/cultures', label: 'Cultures and Peoples', icon: Users },
          { to: '/browse/magic', label: 'Magic Systems', icon: Sparkles },
        ],
      },
      {
        title: 'Records',
        items: [
          { to: '/browse/all', label: 'All Lore', icon: Library, also: /^\/(e|new)(\/|$)/ },
          { to: '/browse/regions', label: 'Regions and Settlements', icon: Castle },
          { to: '/browse/landmarks', label: 'Landmarks and Buildings', icon: Landmark },
          { to: '/browse/npcs', label: 'NPCs', icon: UserSquare2 },
          { to: '/browse/factions', label: 'Factions and Cults', icon: Flag },
          { to: '/browse/artifacts', label: 'Artifacts and Items', icon: Gem, packLabel: ['worldkeeper', 'Shards and Artifacts'] },
          { to: '/browse/creatures', label: 'Creatures', icon: Skull },
          { to: '/browse/events', label: 'Historical Events', icon: ScrollText },
        ],
      },
      {
        title: 'Secrets and links',
        items: [
          { to: '/mysteries', label: 'Mysteries and Secrets', icon: Eye },
          { to: '/graph', label: 'Relationships', icon: Network },
        ],
      },
      {
        // Last (1.1.23, codex-5 / layout-9): the realm tree is the group that grows, so the record lists come first.
        // Filled from the library's realms (withRealms), nested, then the page to manage them.
        title: REALMS_GROUP,
        items: [{ to: '/realms', label: 'Manage worlds & realms', icon: Settings2 }],
      },
    ],
  },
  {
    id: 'campaign',
    label: 'Campaign',
    icon: Compass,
    home: '/campaign',
    groups: [
      {
        // Grouped by what the pages do (1.1.21, UX review campaign-8): the campaign and its sessions; what is prepared
        // for a session; what moves in the world between sessions; what goes to the players. The next session is put
        // under Overview by the shell (withNextSession).
        title: CAMPAIGN_GROUP,
        items: [
          { to: '/campaign', label: 'Overview', icon: Compass },
          { to: '/campaign/sessions', label: 'Sessions', icon: BookOpen, also: /^\/session\// },
          { to: '/campaign/journal', label: 'Session Journal', icon: Feather },
          { to: '/campaign/calendar', label: 'Calendar', icon: CalendarDays },
          { to: '/campaigns', label: 'All Campaigns', icon: BookMarked },
        ],
      },
      {
        title: 'Prepare',
        items: [
          // Story Arcs was this page again (campaign-9): /campaign/arcs now opens it, grouped by arc.
          { to: '/campaign/adventures', label: 'Adventures', icon: MapPinned, also: /^\/(adventure\/|campaign\/arcs$)/ },
          { to: '/campaign/encounters', label: 'Encounters', icon: Sword },
          { to: '/campaign/quests', label: 'Quests', icon: ListChecks },
          { to: '/campaign/handouts', label: 'Handouts', icon: Gift },
          { to: '/campaign/treasure', label: 'Treasure', icon: Gem },
          { to: '/rumours', label: 'Rumours', icon: MessageCircleQuestion },
        ],
      },
      {
        title: 'The world moves',
        items: [
          { to: '/agendas', label: 'Faction Agendas', icon: Flag },
          { to: '/campaign/standing', label: 'Faction Standing', icon: Scale },
          { to: '/campaign/faction-web', label: 'Faction Web', icon: Network },
          { to: '/campaign/regions', label: 'State of the World', icon: Globe2 },
          { to: '/campaign/return', label: 'The Return', icon: Eclipse },
          { to: '/world-events', label: 'World Events', icon: Sparkles },
          { to: '/campaign/bastions', label: 'Bastions and Downtime', icon: Castle },
        ],
      },
      {
        title: 'For players',
        items: [
          { to: '/campaign?show=table', label: 'Players’ handbook and links', icon: Radio },
          { to: '/campaign/party-export', label: 'What the Party Knows', icon: Printer },
          // The way to put the handbook online, from where the GM thinks of the players (jobs-15). The page stays the
          // Library's (the address with a question is never lit, and doesn't move the page to this workspace).
          { to: '/publish?from=campaign', label: 'Publish the handbook online', icon: Globe2 },
        ],
      },
    ],
  },
  {
    id: 'characters',
    label: 'Characters',
    icon: Shield,
    home: '/campaign/party',
    groups: [
      {
        title: 'Party',
        items: [
          { to: '/campaign/party', label: 'Party and Characters', icon: Shield },
          // The builder opens in the same window, with a way back to the party (characters-3).
          { to: '/player/builder', label: 'Make a Character', icon: UserPlus },
        ],
      },
      {
        title: 'Reference',
        items: [{ to: '/npc-ref', label: 'NPC Quick Reference', icon: UserSquare2 }],
      },
    ],
  },
  {
    id: 'atlas',
    label: 'Atlas',
    icon: MapIcon,
    // The full map view is the Atlas's home. The sidebar lists each map (added by the shell) and, on the map
    // itself, holds its legend; the makers come next, and Manage maps is where maps are added and pins are listed.
    home: '/atlas/explore',
    groups: [
      {
        title: 'Make a map',
        items: [
          { to: '/atlas/world-map', label: 'Draw a world map', icon: Globe2 },
          { to: '/atlas?new=1', label: 'Add a map picture', icon: ImagePlus },
          { to: '/atlas/battle-map', label: 'Battle maps', icon: Grid3x3 },
        ],
      },
      {
        title: 'Manage',
        items: [{ to: '/atlas', label: 'Manage maps', icon: MapIcon, also: /^\/atlas\/\d+$/ }],
      },
    ],
  },
  {
    id: 'live',
    label: 'Live',
    icon: Swords,
    home: '/campaign/live',
    groups: [
      {
        title: 'Session',
        items: [
          { to: '/campaign/live', label: 'Live Session', icon: Swords },
          { to: '/dm', label: 'DM Screen', icon: Drama },
          { to: '/notes', label: 'Notes and Scratchpad', icon: NotebookPen },
        ],
      },
      {
        title: 'Combat',
        items: [
          { to: '/tracker', label: 'Encounter Tracker', icon: Sword, also: /^\/tracker\/\d+$/ },
          { to: '/tracker/quick', label: 'Quick initiative', icon: HeartPulse },
          { to: '/conditions', label: 'Conditions', icon: Scale },
          { to: '/dice', label: 'Dice Roller', icon: Dice5 },
        ],
      },
      {
        title: 'Reference',
        items: [
          { to: '/rules', label: 'Rules Reference', icon: Gavel },
          { to: '/quick-reference', label: 'Quick Reference', icon: ScrollText },
          { to: '/books', label: 'Creatures and Items', icon: LibraryBig },
          // Also under Characters (1.1.20, live-13): the cast pinned for tonight, a click from the live page.
          { to: '/npc-ref', label: 'NPC Quick Reference', icon: UserSquare2 },
        ],
      },
      {
        title: 'Make it up',
        items: [
          { to: '/names', label: 'Names', icon: Signature },
          { to: '/generators', label: 'People and Shops', icon: Store },
          { to: '/tables', label: 'Random Tables', icon: Table2 },
        ],
      },
    ],
  },
];

/**
 * The Library menu (top right) and the sidebar of its pages: looking after the library itself, in groups by what the
 * pages are for (1.1.32, UX review library-4, nav-11). Search and Libraries stay in the sidebar but not in the menu:
 * the top bar has Search, and the menu's top block has "Manage libraries".
 */
export const LIBRARY_GROUPS: Group[] = [
  { title: 'For players', items: [{ to: '/publish', label: 'Publish for Players', icon: Globe2 }] },
  {
    title: 'Bring in and share',
    items: [
      { to: '/import', label: 'Add and Share', icon: Upload },
      { to: '/worldbooks', label: 'Worldbooks', icon: BookCopy },
    ],
  },
  {
    title: 'Tidy and check',
    items: [
      { to: '/search', label: 'Search', icon: Search, menu: false },
      { to: '/review', label: 'Canon Review', icon: KeyRound },
      { to: '/consistency', label: 'Consistency Check', icon: ListChecks },
      { to: '/open-questions', label: 'Open Questions', icon: FileQuestion },
      { to: '/tags', label: 'Tags', icon: Tags },
      { to: '/find-replace', label: 'Find and Replace', icon: Replace },
      { to: '/history', label: 'Change History', icon: History },
    ],
  },
  {
    title: 'Set up',
    items: [
      { to: '/templates', label: 'Templates', icon: LayoutTemplate },
      { to: '/settings#rules-packs', label: 'Rules packs (your books)', icon: LibraryBig },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
  {
    title: 'Keep safe',
    items: [
      { to: '/backups', label: 'Backups', icon: Archive },
      { to: '/libraries', label: 'Libraries', icon: Library, menu: false },
    ],
  },
  { title: 'Help', items: [{ to: '/help', label: 'Help', icon: LifeBuoy }] },
  {
    title: 'For developers',
    items: [
      { to: '/broken', label: 'Broken References', icon: FileWarning },
      { to: '/documents', label: 'Source Documents', icon: BookOpen },
      { to: '/style-guide', label: 'Style Guide', icon: Palette },
    ],
  },
];
/** Every page of the Library, in one list (for the search panel's Go to, and to tell which pages are the Library's). */
export const LIBRARY: Group = { title: 'Library', items: LIBRARY_GROUPS.flatMap((g) => g.items) };

/** Pages for developers (the source files themselves, the style guide); shown in debug mode only. */
export const DEBUG_ONLY = new Set(['/documents', '/broken', '/style-guide']);
/** Menu items for a setting pack's own pages, shown only in a library that has the pack. */
export const NEEDS_PACK: Record<string, string> = {
  '/open-questions': 'worldkeeper',
};
/** Pages with no menu item of their own, by the workspace they belong to. */
const FALLBACK: [RegExp, WorkspaceId | 'library'][] = [
  [/^\/(e|new|aetheris|kaelmar|ethereal|realm|browse)(\/|$)/, 'codex'],
  [/^\/(adventure|session)\//, 'campaign'],
  [/^\/campaign\/live(\/|$)/, 'live'],
  [/^\/tracker(\/|$)/, 'live'],
  [/^\/atlas(\/|$)/, 'atlas'],
  [/^\/campaigns?(\/|$)/, 'campaign'],
];
export const matches = (path: string, to: string) => (to === '/' ? path === '/' : path === to || path.startsWith(to + '/'));

/** Items lit only on their own address, not on the pages under it. */
const EXACT = new Set(['/', '/campaign', '/tracker', '/atlas', '/atlas/explore']);
/**
 * The one sidebar item to light for a path: the item whose address holds it most closely, else one that names it among
 * its other addresses. An item that opens a page with something already set (/atlas?new=1) is never lit.
 */
export function activeItem(path: string, items: Item[]): string | undefined {
  let best: { to: string; len: number } | undefined;
  for (const it of items) {
    if (it.external || it.to.includes('?')) continue;
    const own = EXACT.has(it.to) ? path === it.to : matches(path, it.to);
    const len = own ? it.to.length : it.also?.test(path) ? 0 : -1;
    if (len >= 0 && (!best || len > best.len)) best = { to: it.to, len };
  }
  return best?.to;
}

/**
 * Which workspace a path belongs to ('library' for the Library menu's pages). A page listed in two workspaces (NPC Quick
 * Reference) stays in `prefer`, the workspace the GM came from, when that is one of them; else the first.
 */
export function workspaceFor(path: string, prefer?: WorkspaceId | 'library'): WorkspaceId | 'library' {
  let best: { ws: WorkspaceId | 'library'; len: number } | null = null;
  const consider = (ws: WorkspaceId | 'library', to: string) => {
    if (matches(path, to) && (!best || to.length > best.len || (to.length === best.len && ws === prefer))) best = { ws, len: to.length };
  };
  for (const w of WORKSPACES) for (const g of w.groups) for (const it of g.items) if (!it.external && !it.to.includes('?')) consider(w.id, it.to);
  for (const it of LIBRARY.items) consider('library', it.to);
  if (best) return (best as { ws: WorkspaceId | 'library' }).ws;
  return FALLBACK.find(([re]) => re.test(path))?.[1] ?? 'codex';
}

/** Pages that fill the main view edge to edge, with no page margins (the map explorer). */
export const FULL_BLEED = /^\/atlas\/explore(\/|$)/;

/**
 * The Worlds & Realms group: a page for each of the library's realms (not archived ones), each nested under what holds
 * it (Aetheris and Kaelmar under The World), before the page that manages them. `realms` comes in tree order.
 */
export function withRealms(g: Group, realms: { id: string; name: string; icon: RealmIcon; archived: boolean; parent_id?: string | null }[]): Group {
  if (g.title !== REALMS_GROUP) return g;
  const byId = new Map(realms.map((r) => [r.id, r]));
  const depth = (r: (typeof realms)[number], seen = 0): number => {
    const p = r.parent_id ? byId.get(r.parent_id) : undefined;
    return p && !p.archived && seen < 8 ? 1 + depth(p, seen + 1) : 0;
  };
  const items = realms.filter((r) => !r.archived).map((r) => ({ to: `/realm/${r.id}`, label: r.name, icon: REALM_ICON_COMPONENTS[r.icon] ?? Compass, depth: depth(r) }));
  return { ...g, items: [...items, ...g.items] };
}

/**
 * The Worlds & Realms group as the icon rail shows it (nav-12): one icon for all the realms, to the page that lists them,
 * lit on any realm's page, instead of a column of look-alike icons with no names.
 */
export function railRealms(g: Group): Group {
  if (g.title !== REALMS_GROUP) return g;
  return { ...g, items: [{ to: '/realms', label: REALMS_GROUP, icon: Orbit, also: /^\/realm\// }] };
}

/**
 * The Campaign group with the next session under Overview (1.1.21, campaign-3): "Next session: 2 · What the Hum Wants",
 * to its prep. `next` is the session `nextSession` (shared/sessions.ts) names, or null for none.
 */
export function withNextSession(g: Group, next: { id: number; number: number; title: string } | null): Group {
  if (g.title !== CAMPAIGN_GROUP || !next) return g;
  const item: Item = { to: `/session/${next.id}`, label: `Next session: ${next.number}${next.title.trim() ? ` · ${next.title.trim()}` : ''}`, icon: NotebookPen };
  const at = g.items.findIndex((i) => i.to === '/campaign') + 1;
  return { ...g, items: [...g.items.slice(0, at), item, ...g.items.slice(at)] };
}
