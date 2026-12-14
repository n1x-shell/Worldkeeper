import { useRecordTypes } from '../components/recordTypes';
import { useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ReactMarkdown, { defaultUrlTransform, type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BookOpen, Map as MapIcon, Radio, X } from 'lucide-react';
import { usePlayer, usePlayerIndex } from './context';
import { mapStart } from './mapStart';
import { usePlayerData, type PEntity, type PMap } from './source';
import { MapView, kindOf } from '../components/map/MapView';
import { Badge, RealmBadge } from '../components/ui/badges';
import { Empty, Loading } from '../components/ui/feedback';
import { useSidebarSlot } from '../components/sidebarSlot';

const MD_PLUGINS = [remarkGfm];

/**
 * The handbook's map, filling the page under the top bar; its legend goes in the sidebar while that is open. Only player-safe data reaches it. Fog of war and the party's trail appear only when
 * the projection sends them, which it does only while the active campaign has a live session.
 */

/** A place's page, inside the codex panel. Links to places on this map move the map; other links open the handbook. */
function Codex({ id, fallback, onClose, onPlace, pinned }: { id: string; fallback?: PEntity; onClose: () => void; onPlace: (id: string) => void; pinned: Set<string> }) {
  const { base, source } = usePlayer();
  // The index may carry only a summary; fetch the whole page.
  const { data } = usePlayerData<PEntity | null>(() => source.entity(id), `codex:${id}`);
  // Made once per page and its pins, so the links keep their identity between renders.
  const components = useMemo<Components>(
    () => ({
      // oxlint-disable-next-line react/no-unstable-nested-components -- made once per pin set, not on every render
      a: ({ href, children }) => {
        const to = href?.startsWith('/player/e/') ? decodeURIComponent(href.slice('/player/e/'.length)) : null;
        if (to && pinned.has(to))
          return (
            <button type="button" className="wk-ref" onClick={() => onPlace(to)}>
              {children}
            </button>
          );
        return href?.startsWith('/player/') ? (
          <Link to={`${base}${href.slice('/player'.length)}`} className="wk-ref" data-peek={to ?? undefined}>
            {children}
          </Link>
        ) : (
          <a href={href} target="_blank" rel="noreferrer noopener" className="text-arcane underline">
            {children}
          </a>
        );
      },
    }),
    [base, pinned, onPlace],
  );
  const e = data ?? fallback;
  if (!e) return null;
  const md = (text: string) => (
    <ReactMarkdown remarkPlugins={MD_PLUGINS} urlTransform={defaultUrlTransform} components={components}>
      {text}
    </ReactMarkdown>
  );
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-start gap-2 px-4 pt-4 pb-3 border-b border-line">
        <div className="min-w-0 flex-1">
          <h2 className="illuminated font-display text-[22px] text-ink leading-tight wrap-break-word">{e.name}</h2>
          <div className="flex flex-wrap gap-1 mt-2">
            <Badge>{e.typeLabel}</Badge>
            <RealmBadge realm={e.realm} label={e.realmLabel} />
          </div>
        </div>
        <button type="button" onClick={onClose} className="btn-ghost min-h-[40px] min-w-[40px] justify-center" aria-label="Close">
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 prose-lore wk-codex">
        {e.summary ? md(e.summary) : !e.sections?.length && <p className="text-dim">You know of this, but little more.</p>}
        {e.sections?.map((s) => (
          <div key={s.heading}>{md(`## ${s.heading}\n\n${s.content}`)}</div>
        ))}
      </div>
      {/* On a phone the panel fills the screen: its button stays above the live turn order (1.1.37). */}
      <div className="p-3 border-t border-line max-sm:pb-[calc(0.75rem+var(--wk-live-card,0px))]">
        <Link to={`${base}/e/${encodeURIComponent(e.id)}`} className="btn w-full justify-center min-h-[40px]">
          <BookOpen size={14} /> Open its page in the handbook
        </Link>
      </div>
    </div>
  );
}

export function MapExplorer() {
  const recordTypes = useRecordTypes();
  const { id } = useParams();
  const [sp, setSp] = useSearchParams();
  const { source, base } = usePlayer();
  const { maps, byId } = usePlayerIndex();
  const slot = useSidebarSlot();
  const nav = useNavigate();
  const selected = sp.get('place');
  const m: PMap | undefined = maps && (maps.find((x) => String(x.id) === id) ?? maps.find((x) => x.parent_map_id == null) ?? maps[0]);
  const pins = useMemo(
    () =>
      m
        ? m.markers.map((mk) => {
            const e = mk.entity_id ? byId.get(mk.entity_id) : undefined;
            return { ...mk, kind: kindOf(e?.type, recordTypes), typeLabel: e?.typeLabel };
          })
        : [],
    [m, byId, recordTypes],
  );
  const pinned = useMemo(() => new Set(pins.map((p) => p.entity_id).filter((x): x is string => !!x)), [pins]);
  const exploration = useMemo(() => (m?.exploration ? { discovered: new Set(m.exploration.discovered), trail: m.exploration.trail } : null), [m]);
  const start = useMemo(() => (m ? mapStart(m) : null), [m]);

  if (!maps) return <Loading label="Unrolling the maps…" />;
  if (!m)
    return (
      <Empty
        icon={<MapIcon size={22} />}
        title="No maps have been shared yet."
        action={
          <Link to={base || '/'} className="btn">
            Back to the handbook
          </Link>
        }
      />
    );
  const select = (entityId: string | null) => {
    const next = new URLSearchParams(sp);
    if (entityId) next.set('place', entityId);
    else next.delete('place');
    setSp(next, { replace: true });
  };
  // The map fills the page under the top bar (the shell gives it the whole area), like the GM's Atlas.
  return (
    <div className="absolute inset-0">
      <MapView
        key={m.id}
        contained
        map={{ id: m.id, name: m.name, width: m.width, height: m.height, imageUrl: m.image_file ? source.imageUrl(m.image_file) : null }}
        maps={maps}
        sidebarSlot={slot}
        mapHref={(x) => `${base}/maps/${x}`}
        back={{ href: base || '/', label: 'Handbook' }}
        pins={pins}
        shapes={m.shapes}
        selected={selected}
        onSelect={select}
        onChildMap={(x) => nav(`${base}/maps/${x}`)}
        codex={selected ? <Codex id={selected} fallback={byId.get(selected)} onClose={() => select(null)} onPlace={select} pinned={pinned} /> : null}
        exploration={exploration}
        start={start}
        fog="hide"
        notesKey="player"
      />
      {/* Hidden while a place is open, so it never covers the place's panel. */}
      {exploration && !selected && (
        <div className="pointer-events-none absolute bottom-20 md:bottom-auto md:top-3 left-1/2 -translate-x-1/2 z-1000 max-w-[calc(100%-2rem)] md:max-w-[calc(100%-7rem)]">
          <Badge tone="danger" icon={<Radio size={11} />} className="bg-panel/95 elev-2">
            Live session: places you haven't found yet are hidden
          </Badge>
        </div>
      )}
    </div>
  );
}
