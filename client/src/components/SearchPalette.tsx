import { useContext, useEffect, useMemo, useState } from 'react';
import { UNSAFE_RouteContext, matchRoutes, useNavigate, type RouteObject } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { api, qs } from '../lib/api';
import { Badge, RealmBadge, TypeBadge, CanonBadge, useOverlay } from './ui';
import { useAppState } from '../lib/store';
import { findInHelp } from '../lib/helpDocs';
import { goToMatches } from '../../../shared/goTo';
import { conditionAnchor, conditionMatches } from '../../../shared/conditions';
import { goToEntries } from './goToEntries';
import { DEBUG_ONLY, NEEDS_PACK, type Item } from './navigation';
import { usePacks } from '../lib/packs';
import { useModules } from '../lib/modules';
import { moduleForPage } from '../../../shared/modules';
import { useRealms } from './realms';

export interface Hit {
  kind: string;
  ref: string;
  title: string;
  snippet: string;
  type?: string;
  realm?: string;
  canon_status?: string;
}

export function hitPath(h: Hit): string {
  switch (h.kind) {
    case 'entity':
      return `/e/${encodeURIComponent(h.ref)}`;
    case 'doc':
      return `/documents?path=${encodeURIComponent(h.ref)}`;
    case 'session':
      return `/session/${h.ref}`;
    case 'quest':
      return `/campaign/quests?quest=${h.ref}`;
    case 'note':
      return `/notes?note=${h.ref}`;
    case 'adventure':
      return `/adventure/${h.ref}`;
    case 'profile':
      return `/e/${encodeURIComponent(h.ref.split(':')[0])}`;
    case 'help':
      return `/help/${h.ref}`;
    default:
      return '/';
  }
}

/** Renders FTS snippets: `[[match]]` markers become highlights; everything else is plain text (no HTML injection). */
export function Snippet({ text }: { text: string }) {
  const parts = text.split(/(\[\[.*?\]\])/g);
  return (
    <span>
      {parts.map((p, i) =>
        p.startsWith('[[') ? (
          <mark key={i} className="bg-gold/25 text-ink rounded-sm px-0.5">
            {p.slice(2, -2)}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </span>
  );
}

const KIND_LABEL: Record<string, string> = { doc: 'Source document', session: 'Session', quest: 'Quest', note: 'Note', adventure: 'Adventure', profile: 'Profile notes', help: 'Help' };

/**
 * Is an address one of the app's own pages? Asked of the app's routes: a page with an address of its own, not the
 * "no such page" one, nor one that reads the last part as a record's or a map's id (/atlas/<a map>).
 */
function usePageCheck(): (path: string) => boolean {
  const { matches } = useContext(UNSAFE_RouteContext);
  const root = matches[0]?.route as RouteObject | undefined;
  return (path) => {
    if (!root) return false;
    const found = matchRoutes([root], path);
    const leaf = found?.[found.length - 1]?.route;
    return !!leaf && (leaf.index || (!!leaf.path && !/[:*]/.test(leaf.path)));
  };
}

export function SearchPalette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [hi, setHi] = useState(0);
  const nav = useNavigate();
  const { debug } = useAppState();
  // "Go to": the app's own pages that fit what is typed, above the records (shared/goTo.ts), by the sidebar's rules.
  const packs = usePacks();
  const mods = useModules();
  const realms = useRealms();
  const isPage = usePageCheck();
  const pages = useMemo(
    () =>
      goToEntries({
        visible: (it: Item) => (debug || !DEBUG_ONLY.has(it.to)) && (!moduleForPage(it.to) || mods.has(moduleForPage(it.to)!.key)) && (!NEEDS_PACK[it.to] || packs.has(NEEDS_PACK[it.to])),
        labelOf: (it: Item) => (it.packLabel && packs.has(it.packLabel[0]) ? it.packLabel[1] : it.label),
        realms: realms.list,
        isPage,
      }),
    // isPage asks the routes, which do not change while the panel is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [debug, mods, packs, realms.list],
  );
  const goTo = useMemo(() => goToMatches(pages, q), [pages, q]);
  // The fifteen conditions, by name ("prone"), with what each does (shared/conditions.ts; 1.1.19, live-5).
  const conds = useMemo(() => conditionMatches(q), [q]);
  // The last row, once something is typed: the full search page with its filters (1.1.32, nav-11), which the Library
  // menu no longer lists.
  const total = goTo.length + conds.length + hits.length + (q.trim() ? 1 : 0);
  // Esc closes it from anywhere inside, Tab stays inside, and the focus goes back to where it was.
  const box = useOverlay(onClose);
  useEffect(() => {
    if (!q.trim()) return setHits([]);
    const t = setTimeout(async () => {
      try {
        const found = await api.get<Hit[]>(`/api/search${qs({ q, limit: 15, kinds: debug ? undefined : 'entity,session,quest,note,adventure,profile' })}`);
        // The guides too: the world's own things first, then up to three parts of the help.
        const help = await findInHelp(q, 3).catch(() => []);
        setHits([...found, ...help.map((h) => ({ kind: 'help', ref: `${h.slug}#${h.id}`, title: h.title, snippet: h.snippet }))]);
        setHi(0);
      } catch {
        setHits([]);
      }
    }, 120);
    return () => clearTimeout(t);
  }, [q, debug]);
  const go = (h: Hit) => {
    void nav(hitPath(h));
    onClose();
  };
  const goCondition = (name: string) => {
    void nav(`/conditions#${conditionAnchor(name)}`);
    onClose();
  };
  const goPage = (p: (typeof goTo)[number]) => {
    if (p.external) window.open(p.to, '_blank', 'noopener');
    else void nav(p.to);
    onClose();
  };
  return (
    <div className="fixed inset-0 z-2500 bg-black/60 flex justify-center pt-[10vh] px-3" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} data-overlay className="panel elev-3 w-full max-w-2xl h-fit max-h-[75vh] flex flex-col" role="dialog" aria-modal="true" aria-label="Search">
        <div className="flex items-center gap-2 px-3 border-b border-line">
          <Search size={16} className="text-dim" />
          <input
            data-autofocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setHi(0);
            }}
            onKeyDown={(e) => {
              // Up and down go through "Go to" and then the records, as one list.
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setHi((h) => Math.max(0, Math.min(h + 1, total - 1)));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setHi((h) => Math.max(h - 1, 0));
              } else if (e.key === 'Enter') {
                // The panel closes and the focus goes back to the Search button: unhandled, this same key press would press it and open an empty search again.
                e.preventDefault();
                if (goTo[hi]) goPage(goTo[hi]);
                else if (conds[hi - goTo.length]) goCondition(conds[hi - goTo.length].name);
                else if (hits[hi - goTo.length - conds.length]) go(hits[hi - goTo.length - conds.length]);
                else if (q.trim()) {
                  void nav(`/search?q=${encodeURIComponent(q)}`);
                  onClose();
                }
              }
            }}
            className="flex-1 bg-transparent py-3 text-base outline-hidden"
            placeholder="Records, pages and tools…"
            aria-label="Search query"
          />
          <kbd className="text-[10px] text-dim border border-line rounded-sm px-1">Esc</kbd>
        </div>
        <ul className="overflow-y-auto" aria-label="Found">
          {goTo.length > 0 && (
            <li className="px-4 pt-2 pb-1 text-[11px] uppercase tracking-wide text-dim" aria-hidden="true">
              Go to
            </li>
          )}
          {goTo.map((p, i) => (
            <li key={`go:${p.to}`}>
              <button
                onMouseEnter={() => setHi(i)}
                onClick={() => goPage(p)}
                className={`w-full text-left px-4 py-2 border-b border-line/50 ${i === hi ? 'bg-raised' : ''}`}
                data-testid="search-go-to"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <ArrowRight size={14} className="text-gold shrink-0" aria-hidden="true" />
                  <span className="font-medium text-ink">{p.label}</span>
                  {p.where && <Badge>{p.where}</Badge>}
                </div>
                {p.hint && !p.byName && <div className="text-xs text-dim mt-0.5 ml-[22px]">{p.hint}</div>}
              </button>
            </li>
          ))}
          {conds.length > 0 && (
            <li className="px-4 pt-2 pb-1 text-[11px] uppercase tracking-wide text-dim" aria-hidden="true">
              Conditions
            </li>
          )}
          {conds.map((c, j) => {
            const i = goTo.length + j;
            return (
              <li key={`condition:${c.name}`}>
                <button
                  onMouseEnter={() => setHi(i)}
                  onClick={() => goCondition(c.name)}
                  className={`w-full text-left px-4 py-2.5 border-b border-line/50 ${i === hi ? 'bg-raised' : ''}`}
                  data-testid="search-condition"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-ink">{c.name}</span>
                    <Badge>Condition</Badge>
                  </div>
                  <div className="text-xs text-dim mt-0.5">{c.short}</div>
                </button>
              </li>
            );
          })}
          {goTo.length + conds.length > 0 && hits.length > 0 && (
            <li className="px-4 pt-2 pb-1 text-[11px] uppercase tracking-wide text-dim" aria-hidden="true">
              In your library
            </li>
          )}
          {hits.map((h, j) => {
            const i = goTo.length + conds.length + j;
            return (
              <li key={h.kind + h.ref}>
                <button onMouseEnter={() => setHi(i)} onClick={() => go(h)} className={`w-full text-left px-4 py-2.5 border-b border-line/50 ${i === hi ? 'bg-raised' : ''}`}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-ink">{h.title}</span>
                    {h.kind === 'entity' ? (
                      <>
                        {debug && <span className="text-xs text-dim">{h.ref}</span>}
                        {h.type && <TypeBadge type={h.type} />}
                        {h.realm && <RealmBadge realm={h.realm} />}
                        {h.canon_status && h.canon_status !== 'CANON' && <CanonBadge status={h.canon_status} />}
                      </>
                    ) : (
                      <Badge>{KIND_LABEL[h.kind] ?? h.kind}</Badge>
                    )}
                  </div>
                  <div className="text-xs text-dim mt-0.5 line-clamp-2">
                    <Snippet text={h.snippet} />
                  </div>
                </button>
              </li>
            );
          })}
          {q.trim() && !hits.length && !goTo.length && !conds.length && <li className="px-4 pt-4 pb-1 text-sm text-dim">No matches.</li>}
          {q.trim() && (
            <li>
              <button
                onMouseEnter={() => setHi(total - 1)}
                onClick={() => {
                  void nav(`/search?q=${encodeURIComponent(q)}`);
                  onClose();
                }}
                className={`w-full text-left px-4 py-2.5 text-sm text-arcane flex items-center gap-2 ${hi === total - 1 ? 'bg-raised' : ''}`}
                data-testid="search-all"
              >
                <Search size={14} aria-hidden="true" /> All results and filters
              </button>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
