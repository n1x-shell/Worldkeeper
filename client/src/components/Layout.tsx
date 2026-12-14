/**
 * The app shell (docs/DESIGN_OVERHAUL.md, sections 4 and 5): a top bar with the five workspaces (Codex, Campaign,
 * Characters, Atlas, Live), search, the active campaign, Player View, the theme and the Library menu; a sidebar with
 * the current workspace's pages, collapsible to an icon rail; and the page itself. URLs are unchanged: this only
 * decides where each link sits.
 */
import { reloadModules, useModules } from '../lib/modules';
import { moduleForPage } from '../../../shared/modules';
import { usePacks } from '../lib/packs';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, NavigationType, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { LibraryMenuSection } from './Libraries';
import { TableControl } from './HandbookAddress';
import { onLiveChanged } from '../lib/table';
import { UpdateIndicator, VersionLine } from './Updates';
import { helpFor } from '@shared/help';
import { WhatsNewNote } from './Help';
import {
  BookMarked,
  Check,
  ChevronDown,
  CircleHelp,
  ChevronsLeft,
  ChevronsRight,
  Compass,
  Eye,
  Globe2,
  Grid3x3,
  ImagePlus,
  Map as MapIcon,
  MapPinned,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { newMenu } from '@shared/newRecord';
import { useRecordTypes } from './recordTypes';
import { recentTypes } from '../lib/recentTypes';
import { useAppState } from '../lib/store';
import { api } from '../lib/api';
import { SearchPalette } from './SearchPalette';
import { SidebarSlotContext } from './sidebarSlot';
import {
  DEBUG_ONLY,
  FULL_BLEED,
  LIBRARY,
  LIBRARY_GROUPS,
  NEEDS_PACK,
  WORKSPACES,
  activeItem,
  matches,
  railRealms,
  withNextSession,
  withRealms,
  workspaceFor,
  type Group,
  type Item,
} from './navigation';
import { nextSession, type SessionLike } from '@shared/sessions';
import { useRealms } from './realms';
import { ConfirmHost, Empty, PageAnnouncer, SkipLink, ToastHost, toast } from './ui';
import { PeekProvider } from './peek/PeekProvider';
import { Inspector } from './peek/Inspector';
import { SplitView } from './peek/Beside';
import { InspectorButton, PeekKeys } from './peek/controls';

const I = 16;

/** A small menu that opens under its button and closes on a click outside or Escape. */
function Dropdown({ button, label, children, align = 'right', active }: { button: ReactNode; label: string; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; active?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button className={`btn-ghost ${active || open ? 'text-gold bg-gold/10' : ''}`} aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label} onClick={() => setOpen(!open)}>
        {button}
      </button>
      {open && (
        <div role="menu" className={`absolute top-full mt-1 z-1900 min-w-[220px] max-h-[calc(100dvh-60px)] overflow-y-auto panel elev-2 py-1 ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/** Help for a screen: the part of the guides about it. */
const helpPath = (pathname: string) => {
  const h = helpFor(pathname);
  return `/help/${h.slug}${h.anchor ? `#${h.anchor}` : ''}`;
};

const menuItem = 'flex items-center gap-2.5 px-3 py-1.5 text-sm text-ink hover:bg-raised hover:text-gold w-full text-left';

/** The things a GM makes for the table, each opening the page where it is made (all but a note belong to a campaign). */
const FOR_THE_TABLE: [label: string, to: string][] = [
  ['Session', '/campaign/sessions'],
  ['Encounter', '/campaign/encounters'],
  ['Character', '/campaign/party'],
  ['Quest', '/campaign/quests'],
  ['Handout', '/campaign/handouts'],
  ['Note', '/notes'],
];
/** Pages that open with the sidebar as its icon rail, whatever the window's width (the world map maker's sheet). */
const RAIL_PAGES = /^\/atlas\/world-map(\/|$)/;

const MAPS: [label: string, to: string][] = [
  ['Draw a world map', '/atlas/world-map'],
  ['Add a map picture', '/atlas?new=1'],
  ['Battle map', '/atlas/battle-map'],
];
const groupHead = 'px-2 pt-1 pb-0.5 text-[10px] uppercase tracking-[0.2em] text-dim';

/**
 * New ▸ anything (docs/OWN_WORLD_PLAN.md §2.4): first the things for the table and the maps, then every record type,
 * grouped as the Codex is, recently used first.
 */
function NewMenu({ hasCampaign }: { hasCampaign: boolean }) {
  const recordTypes = useRecordTypes();
  const nav = useNavigate();
  const [recent, setRecent] = useState<string[]>([]);
  const menu = newMenu(recordTypes.offered, recent);
  const item = (close: () => void, key: string, label: string) => (
    <button
      key={key}
      role="menuitem"
      className="block w-full truncate rounded-sm px-2 py-1 text-left text-sm text-ink hover:bg-raised hover:text-gold"
      onClick={() => {
        close();
        void nav(`/new?type=${encodeURIComponent(key)}`);
      }}
    >
      {label}
    </button>
  );
  return (
    <div onMouseDownCapture={() => setRecent(recentTypes())}>
      <Dropdown
        label="New record"
        align="right"
        button={
          <span className="flex items-center gap-1">
            <Plus size={16} /> <span className="hidden lg:inline text-sm">New</span>
          </span>
        }
      >
        {(close) => (
          <div className="w-[min(92vw,560px)] max-h-[75vh] overflow-auto px-2 py-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-2 gap-y-2 mb-2">
              <div role="group" aria-label="For the table" className="sm:col-span-2">
                <div className={groupHead}>For the table</div>
                <div className="grid sm:grid-cols-2 gap-x-2">
                  {FOR_THE_TABLE.map(([label, to]) => {
                    const off = !hasCampaign && to !== '/notes';
                    return (
                      <button
                        key={to}
                        role="menuitem"
                        disabled={off}
                        aria-disabled={off}
                        title={off ? 'Choose or start a campaign first' : undefined}
                        className="flex w-full items-baseline gap-1.5 truncate rounded-sm px-2 py-1 text-left text-sm text-ink hover:bg-raised hover:text-gold disabled:text-dim disabled:hover:bg-transparent disabled:cursor-default"
                        onClick={() => {
                          close();
                          void nav(to);
                        }}
                      >
                        {label}
                        {off && <span className="text-[11px] text-dim">needs a campaign</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div role="group" aria-label="Maps">
                <div className={groupHead}>Maps</div>
                {MAPS.map(([label, to]) => (
                  <button
                    key={to}
                    role="menuitem"
                    className="block w-full truncate rounded-sm px-2 py-1 text-left text-sm text-ink hover:bg-raised hover:text-gold"
                    onClick={() => {
                      close();
                      void nav(to);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="border-t border-line pt-2 px-2 pb-1 text-xs font-display tracking-wide text-gold">Records for the Codex</div>
            {menu.recent.length > 0 && (
              <div className="mb-2">
                <div className="px-2 pt-1 pb-0.5 text-[10px] uppercase tracking-[0.2em] text-dim">Recently used</div>
                <div className="flex flex-wrap gap-1 px-1">
                  {menu.recent.map((t) => (
                    <button
                      key={t.key}
                      role="menuitem"
                      className="rounded-md border border-line px-2 py-0.5 text-sm hover:border-gold/60 hover:text-gold"
                      onClick={() => {
                        close();
                        void nav(`/new?type=${encodeURIComponent(t.key)}`);
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-2 gap-y-2">
              {menu.groups.map((g) => (
                <div key={g.key} role="group" aria-label={g.title}>
                  <div className="px-2 pt-1 pb-0.5 text-[10px] uppercase tracking-[0.2em] text-dim">{g.title}</div>
                  {g.types.map((t) => item(close, t.key, t.label))}
                </div>
              ))}
            </div>
          </div>
        )}
      </Dropdown>
    </div>
  );
}

export function Layout() {
  const { sidebarCollapsed: collapsed, setSidebarCollapsed, sidebarNarrowOpen, setSidebarNarrowOpen, theme, setTheme, appName, debug, activeCampaignId, setActiveCampaignId } = useAppState();
  const mods = useModules();
  // A module's switches can differ by campaign.
  useEffect(() => void reloadModules(), [activeCampaignId]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const loc = useLocation();
  const navType = useNavigationType();
  const offModule = mods.loaded ? moduleForPage(loc.pathname) : undefined;
  const pageOff = offModule && !mods.has(offModule.key) ? offModule : null;
  const nav = useNavigate();
  // A page in two workspaces keeps the one the GM came from (the previous render's), so its sidebar does not change under them.
  const [lastWs, setLastWs] = useState<ReturnType<typeof workspaceFor> | undefined>(undefined);
  const ws = workspaceFor(loc.pathname, lastWs);
  if (ws !== lastWs) setLastWs(ws);
  // Below 1280px the sidebar is the icon rail unless the GM opens it, and that choice is kept across launches (nav-12,
  // firstrun-13). Until they have chosen, a library's first run (Start your world, and the pages after it in that
  // visit) shows it with its words.
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 1279px)').matches);
  const [firstRun, setFirstRun] = useState(false);
  useEffect(() => {
    if (loc.pathname === '/start' && sidebarNarrowOpen == null) setFirstRun(true);
  }, [loc.pathname, sidebarNarrowOpen]);
  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 1279px)');
    if (!mq) return;
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // The world map maker wants the width for its sheet (atlas-7, atlas-8): there the sidebar starts as the icon rail at
  // any width, and opens for the visit only.
  const railPage = RAIL_PAGES.test(loc.pathname);
  const [openOnRailPage, setOpenOnRailPage] = useState(false);
  useEffect(() => {
    if (railPage) setOpenOnRailPage(false);
  }, [loc.pathname, railPage]);
  const narrowOpen = sidebarNarrowOpen ?? firstRun;
  const compact = railPage ? !openOnRailPage : narrow ? !narrowOpen : collapsed;
  // Phones have no sidebar (the menu drawer instead), so pages keep their own controls there.
  // Split view needs room: 1024px and up (narrower, the record opens as a drawer).
  const [splitOk, setSplitOk] = useState(() => typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(min-width: 1024px)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(min-width: 1024px)');
    if (!mq) return;
    const on = () => setSplitOk(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const [wide, setWide] = useState(() => typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(min-width: 768px)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(min-width: 768px)');
    if (!mq) return;
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // On a full-view page (the map), the open sidebar is handed to the page for its own controls.
  const [slotEl, setSlotEl] = useState<HTMLElement | null>(null);
  const fullBleed = FULL_BLEED.test(loc.pathname);
  // From a map on the full view, Manage maps opens on that map (atlas-10).
  const openMap = /^\/atlas\/explore\/(\d+)/.exec(loc.pathname)?.[1];
  const manageMaps = openMap ? `/atlas/${openMap}` : '/atlas';
  const slot = fullBleed && wide && !compact ? slotEl : null;
  const toggleSidebar = () => (railPage ? setOpenOnRailPage(!openOnRailPage) : narrow ? setSidebarNarrowOpen(!narrowOpen) : setSidebarCollapsed(!collapsed));

  const packs = usePacks();
  const labelOf = (it: Item) => (it.packLabel && packs.has(it.packLabel[0]) ? it.packLabel[1] : it.label);
  const visible = (it: Item) => (debug || !DEBUG_ONLY.has(it.to)) && (!moduleForPage(it.to) || mods.has(moduleForPage(it.to)!.key)) && (!NEEDS_PACK[it.to] || packs.has(NEEDS_PACK[it.to]));

  // Campaigns, for the switcher; maps, for the Atlas sidebar; whether a session is live, for the Live tab.
  const [campaigns, setCampaigns] = useState<{ id: number; title: string }[]>([]);
  const [maps, setMaps] = useState<{ id: number; name: string }[]>([]);
  const [live, setLive] = useState(false);
  // The active campaign's sessions, for "Next session" under Overview (1.1.21, campaign-3).
  const [sessions, setSessions] = useState<{ campaignId: number; list: SessionLike[] } | null>(null);
  useEffect(() => {
    void api
      .get<{ id: number; title: string }[]>('/api/campaigns')
      .then(setCampaigns)
      .catch(() => undefined);
  }, [activeCampaignId]);
  useEffect(() => {
    if (ws !== 'atlas') return;
    const read = () =>
      void api
        .get<{ id: number; name: string }[]>('/api/maps')
        .then(setMaps)
        .catch(() => undefined);
    read();
    // Read again as the GM moves about the Atlas, so a map just kept, added, renamed or deleted is in the list, and
    // when a page says it changed the maps without moving (the world map maker keeping a map again).
    window.addEventListener('wk-maps-changed', read);
    return () => window.removeEventListener('wk-maps-changed', read);
  }, [ws, loc.pathname, loc.search]);
  useEffect(() => {
    if (ws !== 'campaign' || activeCampaignId == null) return;
    // Read again on each page, so a session prepared, renamed, started or played is named rightly.
    const read = () =>
      void api
        .get<SessionLike[]>(`/api/sessions?campaign_id=${activeCampaignId}`)
        .then((list) => setSessions({ campaignId: activeCampaignId, list }))
        .catch(() => undefined);
    read();
    return onLiveChanged(read);
  }, [ws, activeCampaignId, loc.pathname]);
  useEffect(() => {
    const check = () =>
      void api
        .get<{ live: boolean }>('/api/player/live')
        .then((r) => setLive(!!r.live))
        .catch(() => undefined);
    check();
    const t = setInterval(check, 30000);
    // A session started or ended on this page: look again now, not at the next page change.
    const stop = onLiveChanged(check);
    return () => {
      clearInterval(t);
      stop();
    };
  }, [loc.pathname]);

  // The app opens on the active campaign's overview when there is one (the app mark still goes to the dashboard).
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || activeCampaignId == null) return;
    opened.current = true;
    if (loc.pathname === '/' && !sessionStorageFlag()) void nav('/campaign', { replace: true });
  }, [activeCampaignId, loc.pathname, nav]);

  useEffect(() => setMobileNav(false), [loc.pathname]);
  // A link followed opens its page at the top; Back and Forward leave the page where it is.
  useEffect(() => {
    if (navType !== NavigationType.Pop) document.getElementById('main-scroll')?.scrollTo({ top: 0 });
    // Only a new page sets this off.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName ?? '') || (e.target as HTMLElement)?.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        // While writing, Ctrl K starts a link in the editor (which has already taken the key): not search as well.
        if (e.defaultPrevented || (e.target instanceof Element && e.target.closest('.cm-editor'))) return;
        e.preventDefault();
        setSearchOpen(true);
      } else if (!typing && e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (!typing && e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        void nav(helpPath(loc.pathname));
      } else if (!typing && e.altKey && e.key === 'd') void nav('/dm');
      else if (((e.ctrlKey || e.metaKey) && e.key === '\\') || (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === '[')) toggleSidebar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const realms = useRealms();
  const current = WORKSPACES.find((w) => w.id === ws);
  const groups: Group[] = useMemo(() => {
    if (ws === 'library') return LIBRARY_GROUPS;
    const next = ws === 'campaign' && sessions && sessions.campaignId === activeCampaignId ? nextSession(sessions.list) : null;
    const gs = (current?.groups ?? []).map((g) => withNextSession(withRealms(g, realms.list), next));
    if (ws !== 'atlas' || !maps.length) return gs;
    // On Manage maps the page has its own map chooser: this list opens each map full screen, and says so (atlas-15).
    const manage = /^\/atlas(\/\d+)?$/.test(loc.pathname);
    return [{ title: manage ? 'Open full screen' : 'Maps', items: maps.map((m) => ({ to: `/atlas/explore/${m.id}`, label: m.name, icon: MapPinned })) }, ...gs];
  }, [ws, current, maps, realms, sessions, activeCampaignId, loc.pathname]);

  const link = (it: Item, compact: boolean, lit: string | undefined) =>
    it.external ? (
      <a
        key={it.to}
        href={it.to}
        target="_blank"
        rel="noreferrer"
        title={compact ? labelOf(it) : undefined}
        className={`flex items-center gap-2.5 mx-2 px-2 py-1.5 rounded-md text-[13px] text-ink/80 hover:bg-raised hover:text-ink ${compact ? 'justify-center' : ''}`}
      >
        <span className="shrink-0 opacity-90">
          <it.icon size={I} />
        </span>
        {!compact && <span className="truncate">{labelOf(it)}</span>}
      </a>
    ) : (
      <Link
        key={it.to}
        to={it.to}
        // The whole name on hover, also for one cut short (the next session's title).
        title={compact || labelOf(it).length > 28 ? labelOf(it) : undefined}
        aria-current={it.to === lit ? 'page' : undefined}
        className={`flex items-center gap-2.5 mx-2 px-2 py-1.5 rounded-md text-[13px] transition-colors ${compact ? 'justify-center' : ''} ${it.to === lit ? 'bg-gold/10 text-gold font-medium' : 'text-ink/80 hover:bg-raised hover:text-ink'}`}
        style={!compact && it.depth ? { paddingLeft: 8 + it.depth * 16 } : undefined}
      >
        <span className="shrink-0 opacity-90">
          <it.icon size={I} />
        </span>
        {!compact && <span className="truncate">{labelOf(it)}</span>}
      </Link>
    );

  const sidebar = (compact: boolean, all = false) => {
    const shown = (all ? [...WORKSPACES.map((w) => ({ title: w.label, items: w.groups.flatMap((g) => withRealms(g, realms.list).items) })), LIBRARY] : compact ? groups.map(railRealms) : groups).map(
      (g) => ({
        ...g,
        items: g.items.filter(visible),
      }),
    );
    const lit = activeItem(
      loc.pathname,
      shown.flatMap((g) => g.items),
    );
    return (
      <nav aria-label={all ? 'All pages' : `${current?.label ?? 'Library'} pages`} className="flex flex-col h-full">
        {!compact && !all && (
          <div className="px-4 pt-4 pb-2 flex items-center gap-2 text-gold">
            {current ? <current.icon size={I} /> : <Settings size={I} />}
            <span className="font-display text-[15px] tracking-wide">{current?.label ?? 'Library'}</span>
          </div>
        )}
        <div className="flex-1 overflow-y-auto py-2">
          {shown.map(({ title, items }) => {
            if (!items.length) return null;
            return (
              <div key={title} className="mb-2">
                {!compact ? <div className="px-4 pt-2 pb-1 text-[10px] uppercase tracking-[0.2em] text-dim">{title}</div> : <div className="mx-3 my-1.5 border-t border-line" />}
                {items.map((it) => link(it, compact, lit))}
              </div>
            );
          })}
        </div>
        {!all && (
          <div className={`border-t border-line p-2 flex ${compact ? 'justify-center' : 'justify-end'}`}>
            <button className="btn-ghost" onClick={toggleSidebar} aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'} title="Collapse or expand ( [ )">
              {compact ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            </button>
          </div>
        )}
      </nav>
    );
  };

  const activeTitle = campaigns.find((c) => c.id === activeCampaignId)?.title;

  return (
    <PeekProvider live={live}>
      <PeekKeys />
      <div className="flex flex-col h-full">
        <SkipLink />
        <PageAnnouncer path={loc.pathname} app={appName} />
        <header className="h-[52px] shrink-0 flex items-center gap-1 border-b border-line bg-panel px-2 md:px-3 elev-1 relative z-1500">
          <button className="btn-ghost md:hidden" onClick={() => setMobileNav(true)} aria-label="Open navigation">
            <Menu size={18} />
          </button>
          <NavLink to="/" onClick={() => markDashboardVisited()} className="flex items-center gap-2 pr-3 mr-1 md:border-r border-line h-8" title="World Dashboard">
            <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden className="text-gold shrink-0">
              <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M16 3v26M3 16h26" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="16" cy="16" r="4" fill="currentColor" opacity=".5" />
            </svg>
            <span className="hidden 2xl:inline font-display text-gold text-[15px] whitespace-nowrap">{appName}</span>
          </NavLink>
          <nav aria-label="Workspaces" className="hidden md:flex items-stretch h-full">
            {WORKSPACES.map((w) => {
              const on = ws === w.id;
              return (
                <button
                  key={w.id}
                  onClick={() => nav(w.home)}
                  aria-current={on ? 'page' : undefined}
                  title={w.label}
                  className={`relative flex items-center gap-1.5 px-2 lg:px-3 text-sm font-display tracking-wide whitespace-nowrap transition-colors ${on ? 'text-gold' : 'text-ink/75 hover:text-ink'}`}
                >
                  <w.icon size={I} />
                  <span className="hidden lg:inline">{w.label}</span>
                  {w.id === 'live' && live && <span className="ml-0.5 h-2 w-2 rounded-full bg-danger animate-pulse" title="A session is live" />}
                  {on && <span className="absolute left-2 right-2 bottom-0 h-[2px] bg-gold rounded-full" />}
                </button>
              );
            })}
          </nav>
          <button
            onClick={() => setSearchOpen(true)}
            className="@container ml-auto md:ml-3 rounded-md border border-line bg-raised h-8 w-8 shrink-0 text-sm text-dim hover:border-gold/60 overflow-hidden min-[1150px]:w-auto min-[1150px]:min-w-8 min-[1150px]:max-w-72 min-[1150px]:flex-1 min-[1150px]:shrink"
            aria-keyshortcuts="Control+K"
            title="Search (Ctrl K)"
          >
            {/* The word is always its name, shown or not; the key beside it is said by aria-keyshortcuts. The box takes the
                room the bar has left (nav-6, live-18): the word shows only when it fits, the key only when both do, so
                nothing in the bar can print over "+ New", and the bar never runs off the window. */}
            <span className="flex h-full w-full items-center justify-center @[100px]:justify-start gap-2 @[100px]:px-2.5">
              <Search size={14} className="shrink-0" aria-hidden /> <span className="sr-only @[100px]:not-sr-only truncate">Search…</span>
              <kbd className="ml-auto hidden @[200px]:inline whitespace-nowrap text-[10px] border border-line rounded-sm px-1" aria-hidden>
                Ctrl K
              </kbd>
            </span>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <NewMenu hasCampaign={activeCampaignId != null && (!campaigns.length || campaigns.some((c) => c.id === activeCampaignId))} />
            <Dropdown
              label={activeTitle ? `${activeTitle} (the active campaign)` : 'No campaign: choose one'}
              align="right"
              button={
                <span className="flex items-center gap-1.5">
                  <Compass size={15} className="shrink-0" />
                  {/* From 1150 px the campaign is named, cut short (firstrun-13). */}
                  <span className="hidden min-[1150px]:inline max-w-[120px] 2xl:max-w-[160px] truncate text-sm">{activeTitle ?? 'No campaign'}</span>
                  <ChevronDown size={13} className="shrink-0" />
                </span>
              }
            >
              {(close) => (
                <>
                  <div className="px-3 pt-1.5 pb-1 text-[10px] uppercase tracking-[0.2em] text-dim">Active campaign</div>
                  {campaigns.map((c) => (
                    <button
                      key={c.id}
                      role="menuitemradio"
                      aria-checked={c.id === activeCampaignId}
                      className={menuItem}
                      onClick={async () => {
                        close();
                        if (c.id === activeCampaignId) return;
                        await setActiveCampaignId(c.id);
                        toast(`Now in ${c.title}`, 'ok');
                        // A page that belongs to the campaign just left (its session, adventure, fight or live screen) gives way to the new one's overview.
                        if (/^\/(session|adventure)\/|^\/tracker\/\d+|^\/campaign\/live/.test(loc.pathname)) void nav('/campaign');
                      }}
                    >
                      <span className="w-4 shrink-0">{c.id === activeCampaignId && <Check size={14} className="text-gold" />}</span>
                      <span className="truncate">{c.title}</span>
                    </button>
                  ))}
                  {!campaigns.length && <div className="px-3 py-1.5 text-sm text-dim">No campaigns yet.</div>}
                  <div className="my-1 border-t border-line" />
                  <button
                    className={menuItem}
                    onClick={() => {
                      close();
                      void nav('/campaigns');
                    }}
                  >
                    <BookMarked size={14} /> All campaigns
                  </button>
                </>
              )}
            </Dropdown>
            <TableControl />
            <UpdateIndicator />
            <NavLink to={helpPath(loc.pathname)} className="btn-ghost" title="Help for this screen (?)" aria-label="Help for this screen" data-testid="help-here">
              <CircleHelp size={16} />
            </NavLink>
            <a href="/player" target="_blank" rel="noreferrer" className="btn-ghost" title="Open the player view in a new tab" aria-label="Player View">
              <Eye size={16} /> <span className="hidden 2xl:inline whitespace-nowrap">Player View</span>
            </a>
            {/* On a phone these two make way, so the gear stays on screen. */}
            <div className="hidden md:contents">
              <InspectorButton />
              <button
                className="btn-ghost"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                aria-label={theme === 'dark' ? 'Use Warm Parchment' : 'Use Dark Codex'}
                title={theme === 'dark' ? 'Warm Parchment' : 'Dark Codex'}
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
            <Dropdown
              label="Library"
              align="right"
              active={ws === 'library'}
              button={
                <span className="flex items-center gap-1.5">
                  <Settings size={16} /> <span className="hidden 2xl:inline text-sm">Library</span>
                </span>
              }
            >
              {(close) => (
                <>
                  <LibraryMenuSection close={close} onManage={() => nav('/libraries')} itemClass={menuItem} />
                  {/* In groups by what the pages are for, each page once (1.1.32, library-4, nav-11). */}
                  {LIBRARY_GROUPS.map((g) => ({ ...g, items: g.items.filter((it) => it.menu !== false && visible(it)) }))
                    .filter((g) => g.items.length)
                    .map((g) => (
                      <div key={g.title} role="group" aria-label={g.title}>
                        <div className="px-3 pt-1.5 pb-1 text-[10px] uppercase tracking-[0.2em] text-dim">{g.title}</div>
                        {g.items.map((it) => (
                          <button
                            key={it.to}
                            role="menuitem"
                            className={`${menuItem} ${!it.to.includes('#') && matches(loc.pathname, it.to) ? 'text-gold' : ''}`}
                            onClick={() => {
                              close();
                              void nav(it.to);
                            }}
                          >
                            <it.icon size={I} /> {it.label}
                          </button>
                        ))}
                      </div>
                    ))}
                  <VersionLine
                    onOpen={() => {
                      close();
                      void nav('/settings#updates');
                    }}
                  />
                </>
              )}
            </Dropdown>
          </div>
        </header>
        <WhatsNewNote />
        <div className="flex-1 flex min-h-0">
          <aside className={`hidden md:block shrink-0 bg-panel/70 border-r border-line transition-[width] duration-150 ${compact ? 'w-14' : fullBleed ? 'w-[272px]' : 'w-[248px]'}`}>
            {fullBleed && !compact ? (
              <div className="flex flex-col h-full">
                <div ref={setSlotEl} className="flex-1 overflow-y-auto" />
                {/* Under the maps and their legend, always in sight: the ways to make a map. */}
                <div className="border-t border-line px-2 pt-2 pb-1 flex flex-col items-start" aria-label="Make a map" role="group">
                  <div className="px-2 pb-1 text-[10px] uppercase tracking-[0.2em] text-dim">Make a map</div>
                  <NavLink to="/atlas/world-map" className="btn-ghost text-xs">
                    <Globe2 size={14} /> Draw a world map
                  </NavLink>
                  <NavLink to="/atlas?new=1" className="btn-ghost text-xs">
                    <ImagePlus size={14} /> Add a map picture
                  </NavLink>
                  <NavLink to="/atlas/battle-map" className="btn-ghost text-xs">
                    <Grid3x3 size={14} /> Battle maps
                  </NavLink>
                </div>
                <div className="border-t border-line p-2 flex items-center">
                  <NavLink to={manageMaps} end className="btn-ghost text-xs" title="Add maps, put your places on them, and choose what players see">
                    <MapIcon size={14} /> Manage maps
                  </NavLink>
                  <button className="btn-ghost ml-auto" onClick={toggleSidebar} aria-label="Collapse sidebar" title="Collapse ( [ ): the map's legend floats over it instead">
                    <ChevronsLeft size={16} />
                  </button>
                </div>
              </div>
            ) : (
              sidebar(compact)
            )}
          </aside>
          {mobileNav && (
            <div className="fixed inset-0 z-1800 md:hidden bg-black/50" onClick={() => setMobileNav(false)}>
              <aside className="w-72 h-full bg-panel border-r border-line flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-3 py-2 border-b border-line">
                  <span className="font-display text-gold">{appName}</span>
                  <button className="btn-ghost" onClick={() => setMobileNav(false)} aria-label="Close navigation">
                    <X size={16} />
                  </button>
                </div>
                <div className="flex-1 min-h-0">{sidebar(false, true)}</div>
              </aside>
            </div>
          )}
          {fullBleed ? (
            <main className="flex-1 relative overflow-hidden min-w-0" id="main" tabIndex={-1}>
              <SplitView enabled={splitOk}>
                <SidebarSlotContext.Provider value={slot}>{pageOff ? <ModuleOff label={pageOff.label} /> : <Outlet />}</SidebarSlotContext.Provider>
              </SplitView>
            </main>
          ) : (
            <main className="flex-1 overflow-hidden min-w-0" id="main" tabIndex={-1}>
              <SplitView enabled={splitOk}>
                <div className="h-full overflow-y-auto" id="main-scroll">
                  <div className="mx-auto max-w-[1500px] p-4 md:p-6">{pageOff ? <ModuleOff label={pageOff.label} /> : <Outlet />}</div>
                </div>
              </SplitView>
            </main>
          )}
          {!narrow && <Inspector overlay={false} />}
        </div>
        {narrow && <Inspector overlay />}
        {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
        <ConfirmHost />
        <ToastHost />
      </div>
    </PeekProvider>
  );
}

// Once the GM has chosen the dashboard in this visit, a reload doesn't send them back to the campaign.
const FLAG = 'wk.dashboardVisited';
function sessionStorageFlag() {
  try {
    return sessionStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
}
function markDashboardVisited() {
  try {
    sessionStorage.setItem(FLAG, '1');
  } catch {
    /* preference only */
  }
}

/** A module's page while the module is off (for this campaign). */
function ModuleOff({ label }: { label: string }) {
  return (
    <Empty title={`${label} is switched off`}>
      Switch it on in{' '}
      <NavLink to="/settings#modules" className="text-arcane underline">
        Settings → Modules
      </NavLink>
      . Nothing was deleted.
    </Empty>
  );
}
