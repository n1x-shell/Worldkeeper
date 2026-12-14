import { useRecordTypes } from '../components/recordTypes';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUpLeft, BookPlus, Columns2, ExternalLink, Eye, EyeOff, Flag, ImagePlus, MapPin, MonitorPlay, PanelRight, PenLine, Trash2, X } from 'lucide-react';
import { api, qs, useApi } from '../lib/api';
import { CampaignChips, removeMapPart, shownWords, useMapReveals } from '../components/MapReveals';
import { makePinRecord, useCampaignWorld } from '../components/map/pinRecord';
import { useRealms } from '../components/realms';
import { showOnDisplay } from '../components/TableDisplayControl';
import { useAppState } from '../lib/store';
import { displaySections } from '../lib/sections';
import { useCleaners } from '../lib/packs';
import { Markdown } from '../components/Markdown';
import { Badge, Check, Empty, GmOnly, Loading, LoadProblem, RealmBadge, Section, Toggle, TypeBadge, VisibilityBadge, ask, toast } from '../components/ui';
import { usePeek } from '../components/peek/context';
import { MapView, kindOf, type ViewPin } from '../components/map/MapView';
import { OutlineEditor, type Pt } from '../components/map/OutlineEditor';
import { SECRET_HEADING_RE, type Entity } from '../../../shared/domain';
import { RegionPanel } from '../components/map/RegionPanel';
import { useSidebarSlot } from '../components/sidebarSlot';
import { JourneyDialog, type JourneyTarget } from '../components/map/JourneyDialog';
import type { MapLayerSpot } from '../components/map/MapView';
import { tickStep } from '../lib/gettingStarted';
import { playersSee, rememberMap } from '../lib/atlasMaps';
import { useStartMap } from '../components/map/useStartMap';

/** Kinds of record that get the region panel (terrain, campaign state, places, encounter tables). */

/**
 * The GM's full-screen Atlas: the same map view as the players' handbook, plus the GM's tools. Drag pins to move
 * them, place unplaced locations, choose what players can see, and, for the active campaign, mark places discovered
 * and move the party. Players see fog of war and the party only while a session is live.
 */

interface MapRow {
  id: number;
  name: string;
  parent_map_id: number | null;
  entity_id: string | null;
  image_file: string | null;
  width: number;
  height: number;
  /** Miles across (the image's width), for distances and travel times. */
  scale_miles?: number | null;
  realm_id?: string | null;
  player_visible?: boolean;
}
interface MarkerRow {
  id: number;
  entity_id: string | null;
  entity_name?: string | null;
  entity_type?: string | null;
  label: string;
  x: number;
  y: number;
  hidden: boolean;
  child_map_id: number | null;
  category?: string;
}
interface ShapeRow {
  id: number;
  kind: string;
  label: string;
  color: string;
  points: [number, number][];
  entity_id: string | null;
  hidden: boolean;
}
interface Detail {
  map: MapRow;
  markers: MarkerRow[];
  shapes: ShapeRow[];
  /** Drawn on the Draw a world map page: it can be opened there again to change. */
  drawn?: boolean;
  /** Made from a place's battle map (1.1.30): the record it is of. No fog, no ruler in miles and no travel on it. */
  battle_map_of?: string | null;
}
interface Exploration {
  campaign_id: number;
  live: boolean;
  discovered: string[];
  trail: {
    id: number;
    entity_id: string | null;
    x: number;
    y: number;
    label: string;
  }[];
}
/** An outline being drawn or reshaped. */
interface Outline {
  entityId: string;
  label: string;
  shapeId: number | null;
  points: Pt[];
  drawing: boolean;
  history: Pt[][];
}
interface Unplaced {
  id: string;
  name: string;
  type: string;
  /** The other maps it is pinned on. */
  elsewhere: string[];
}

function GmCodex({
  id,
  mapId,
  marker,
  outline,
  exploration,
  onClose,
  onChange,
  onOutline,
  onPick,
  onTravel,
  localMap,
}: {
  /** The map this place's pin opens, and how to go there (ownmap-7). */
  localMap?: { name: string; open: () => void } | null;
  onPick: (id: string) => void;
  /** Travel to this place (the journey dialog). */
  onTravel: (to: JourneyTarget) => void;
  id: string;
  mapId: number;
  marker?: MarkerRow;
  outline?: ShapeRow;
  exploration: Exploration | null;
  onClose: () => void;
  onChange: (ex?: Exploration) => void;
  onOutline: (how: 'draw' | 'edit', name: string) => void;
}) {
  const recordTypes = useRecordTypes();
  const { debug } = useAppState();
  const cleanerFor = useCleaners();
  const peek = usePeek();
  const { data, reload } = useApi<{ entity: Entity }>(`/api/entities/${encodeURIComponent(id)}`);
  const { data: reveals, reload: reloadReveals } = useMapReveals(mapId);
  // Whether any campaign knows the record (a pin shown to players shows only its name until one does).
  const { data: known, reload: reloadKnown } = useApi<{ campaigns: unknown[] }>(`/api/entities/${encodeURIComponent(id)}/reveals`);
  const many = (reveals?.choices.length ?? 0) >= 2;
  const [err, setErr] = useState<string | null>(null);
  const e = data?.entity;
  const run = async (f: () => Promise<Exploration | unknown>, isEx = false) => {
    try {
      setErr(null);
      const r = await f();
      onChange(isEx ? (r as Exploration) : undefined);
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  if (!e) return <Loading />;
  const discovered = exploration?.discovered.includes(id) ?? false;
  const pinShown = !!marker && (!marker.hidden || !!reveals?.marker[marker.id]?.length);
  const revealTo = many ? (exploration?.campaign_id ?? reveals?.default ?? null) : null;
  const nameOnly = pinShown && !e.revealed && known != null && !known.campaigns.length;
  const sections = displaySections(e.body, debug, cleanerFor(e.pack_id));
  return (
    <div className="flex flex-col h-full" aria-label={e.name}>
      {/* The same header as the inspector's: badges, the name, then Open, Peek and Open beside. */}
      <header className="space-y-2 px-4 pt-4 pb-3 border-b border-line">
        <div className="flex items-start gap-2">
          <div className="flex flex-1 flex-wrap items-center gap-1 min-w-0">
            <TypeBadge type={e.type} />
            <RealmBadge realm={e.realm} />
            <VisibilityBadge revealed={e.revealed} />
            {marker?.hidden && (
              <Badge tone="danger" icon={<EyeOff size={11} />} title="This pin is hidden from players">
                Pin hidden
              </Badge>
            )}
            {exploration && marker && discovered && <Badge tone="gold">Discovered</Badge>}
          </div>
          <button type="button" onClick={onClose} className="btn-ghost p-1.5 -mr-1.5 -mt-1" aria-label="Close" title="Close (Esc)">
            <X size={16} />
          </button>
        </div>
        <h2 className="font-display text-2xl text-gold leading-tight">{e.name}</h2>
        <div className="flex flex-wrap gap-1.5">
          <Link to={`/e/${encodeURIComponent(e.id)}`} className="btn text-xs">
            <ExternalLink size={13} /> Open
          </Link>
          {peek && (
            <>
              <button type="button" className="btn text-xs" onClick={() => peek.peek(e.id)} title="Read it in the inspector, beside the map">
                <PanelRight size={13} /> Peek
              </button>
              <button type="button" className="btn text-xs" onClick={() => peek.openBeside(e.id)} title="Open its record in split view, beside the map">
                <Columns2 size={13} /> Open beside
              </button>
            </>
          )}
        </div>
      </header>
      {/* The GM's tools for this place on this map. */}
      <div className="px-4 py-3 border-b border-line bg-raised/40">
        <div className="section-title text-[11px] mb-2">On this map</div>
        <div className="flex flex-wrap gap-1.5">
          {localMap && (
            <button type="button" className="btn-primary text-xs" onClick={localMap.open}>
              <ArrowUpLeft size={13} /> Open the map of {localMap.name}
            </button>
          )}
          {marker && (
            <button
              type="button"
              className="btn text-xs"
              aria-pressed={!marker.hidden}
              onClick={() =>
                run(() =>
                  api.patch(`/api/markers/${marker.id}`, {
                    hidden: !marker.hidden,
                  }),
                )
              }
            >
              {marker.hidden ? <EyeOff size={13} /> : <Eye size={13} />} {shownWords(marker.hidden, reveals, 'marker', marker.id)}
            </button>
          )}
          {marker && <CampaignChips reveals={reveals} kind="marker" refId={marker.id} everyone={!marker.hidden} onChange={() => void reloadReveals()} />}
          {outline ? (
            <>
              <button type="button" className="btn text-xs" onClick={() => onOutline('edit', e.name)}>
                <PenLine size={13} /> Reshape its outline
              </button>
              <button type="button" className="btn text-xs" onClick={() => onOutline('draw', e.name)}>
                Redraw it
              </button>
              <button
                type="button"
                className="btn text-xs"
                onClick={async () => {
                  if (await ask({ body: `Remove the outline of ${e.name}?`, danger: true, confirmLabel: 'Remove' })) void run(() => api.del(`/api/shapes/${outline.id}`));
                }}
              >
                <Trash2 size={13} /> Remove outline
              </button>
            </>
          ) : (
            <button type="button" className="btn text-xs" onClick={() => onOutline('draw', e.name)}>
              <PenLine size={13} /> Draw its outline
            </button>
          )}
          {exploration && marker && (
            <>
              <button
                type="button"
                className={`btn text-xs ${discovered ? 'border-gold/70 text-gold' : ''}`}
                aria-pressed={discovered}
                onClick={() =>
                  run(
                    () =>
                      api.post('/api/exploration/discover', {
                        campaign_id: exploration.campaign_id,
                        map_id: mapId,
                        entity_id: id,
                        discovered: !discovered,
                      }),
                    true,
                  )
                }
              >
                {discovered ? 'Discovered by the party' : 'Not yet discovered'}
              </button>
              <button type="button" className="btn text-xs" onClick={() => onTravel({ entity_id: id, x: marker.x, y: marker.y, label: e.name })}>
                <Flag size={13} /> Travel here
              </button>
            </>
          )}
        </div>
        {nameOnly && (
          <p className="text-xs text-dim mt-2">
            Players see this pin’s name only.{' '}
            {many && revealTo == null ? (
              <Link to={`/e/${encodeURIComponent(e.id)}`} className="text-gold hover:underline">
                Reveal the record
              </Link>
            ) : (
              <button
                type="button"
                className="text-gold hover:underline"
                onClick={() =>
                  void run(async () => {
                    if (revealTo != null) await api.post(`/api/entities/${encodeURIComponent(e.id)}/reveals`, { campaign_id: revealTo, revealed: true });
                    else await api.patch(`/api/entities/${encodeURIComponent(e.id)}`, { revealed: true });
                    await Promise.all([reload(), reloadKnown()]);
                  })
                }
              >
                Reveal the record
              </button>
            )}
          </p>
        )}
        {err && <p className="text-danger text-xs mt-2">{err}</p>}
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {recordTypes.get(e.type)?.traits.regionLike && <RegionPanel id={e.id} onPick={onPick} />}
        {e.player_summary && (
          <Section title="What players read">
            <Markdown text={e.player_summary} className="prose-lore prose-peek" />
          </Section>
        )}
        {sections.map((s, i) => {
          const inner = (
            <section>
              {s.heading && <h3 className="section-title mb-1">{s.heading}</h3>}
              <Markdown text={s.content} className="prose-lore prose-peek" />
            </section>
          );
          return s.secret || SECRET_HEADING_RE.test(s.heading) ? (
            <GmOnly key={i} label={/\b(gm|dm) only\b/i.test(s.heading) ? null : undefined}>
              {inner}
            </GmOnly>
          ) : (
            <div key={i}>{inner}</div>
          );
        })}
      </div>
      <div className="px-4 py-2.5 border-t border-line flex items-center gap-2">
        <Link to={`/e/${encodeURIComponent(e.id)}`} className="text-sm text-arcane hover:text-gold inline-flex items-center gap-1">
          Open its record <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}

/**
 * A pin with no record, opened on the full-screen map (ownmap-5): its name, whether players see it, a record made of
 * it, its local map, and removing it.
 */
function PinPanel({
  marker,
  mapId,
  realm,
  localMap,
  onClose,
  onChange,
  onRecord,
}: {
  marker: MarkerRow;
  mapId: number;
  realm: string | null;
  localMap: { name: string; open: () => void } | null;
  onClose: () => void;
  onChange: () => void;
  /** A record was made of it: open the record's panel. */
  onRecord: (id: string) => void;
}) {
  const recordTypes = useRecordTypes();
  const realms = useRealms();
  const world = useCampaignWorld();
  const { reloadIndex } = useAppState();
  const { data: reveals, reload: reloadReveals } = useMapReveals(mapId);
  const [name, setName] = useState(marker.label);
  const [err, setErr] = useState<string | null>(null);
  const run = async (f: () => Promise<unknown>) => {
    try {
      setErr(null);
      await f();
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  const saveName = () => (name.trim() && name.trim() !== marker.label ? run(async () => (await api.patch(`/api/markers/${marker.id}`, { label: name.trim() }), onChange())) : setName(marker.label));
  return (
    <div className="flex flex-col h-full" aria-label={marker.label || 'A place on the map'}>
      <header className="space-y-2 px-4 pt-4 pb-3 border-b border-line">
        <div className="flex items-start gap-2">
          <div className="flex flex-1 flex-wrap items-center gap-1 min-w-0">
            <Badge>A place on the map</Badge>
            {marker.hidden && (
              <Badge tone="danger" icon={<EyeOff size={11} />} title="This pin is hidden from players">
                Pin hidden
              </Badge>
            )}
          </div>
          <button type="button" onClick={onClose} className="btn-ghost p-1.5 -mr-1.5 -mt-1" aria-label="Close" title="Close (Esc)">
            <X size={16} />
          </button>
        </div>
        <label className="block">
          <span className="label">Name</span>
          <input
            className="input font-display text-lg text-gold"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => void saveName()}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          />
        </label>
        <p className="text-xs text-dim">Only a name on the map. Make it a record to write about it, reveal it, and travel to it.</p>
      </header>
      <div className="px-4 py-3 space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {localMap && (
            <button type="button" className="btn-primary text-xs" onClick={localMap.open}>
              <ArrowUpLeft size={13} /> Open the map of {localMap.name}
            </button>
          )}
          <button
            type="button"
            className="btn text-xs"
            onClick={() =>
              void run(async () => {
                if (name.trim() && name.trim() !== marker.label) await api.patch(`/api/markers/${marker.id}`, { label: name.trim() });
                const e = await makePinRecord({ pinId: marker.id, name: name || marker.label, category: marker.category, realm, world, reg: recordTypes, realms: realms.list });
                await reloadIndex();
                toast(`${e.name} is one of your records now, for you only until you reveal it.`, 'ok');
                onChange();
                onRecord(e.id);
              })
            }
          >
            <BookPlus size={13} /> Make a record of it
          </button>
          <button
            type="button"
            className="btn text-xs"
            aria-pressed={!marker.hidden}
            onClick={() => void run(async () => (await api.patch(`/api/markers/${marker.id}`, { hidden: !marker.hidden }), onChange()))}
          >
            {marker.hidden ? <EyeOff size={13} /> : <Eye size={13} />} {shownWords(marker.hidden, reveals, 'marker', marker.id)}
          </button>
          <button
            type="button"
            className="btn text-xs"
            onClick={() =>
              // At once, with Undo on the notice, as on Manage maps (ownmap-12).
              void run(async () => {
                await removeMapPart('marker', marker, marker.label || marker.entity_name ? `${marker.label || marker.entity_name}’s pin` : 'The pin', reveals, onChange);
                onClose();
              })
            }
          >
            <Trash2 size={13} /> Remove
          </button>
        </div>
        <CampaignChips reveals={reveals} kind="marker" refId={marker.id} everyone={!marker.hidden} onChange={() => void reloadReveals()} />
        {err && <p className="text-danger text-xs">{err}</p>}
      </div>
    </div>
  );
}

export function AtlasExplorer() {
  const recordTypes = useRecordTypes();
  const { mapId } = useParams();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const { data: mapList, error: listErr, reload: reloadMaps } = useApi<MapRow[]>('/api/maps');
  // With no map in the address: the map last opened on this device, else the active campaign's world's (atlas-10).
  const start = useStartMap(mapList);
  const top = start.id;
  // Opened on a place with no map named (a session's "Show on the map"): the map with its pin, else a map of its realm; the top map if that is one.
  const startPlace = mapId ? null : sp.get('place');
  const { data: placePins, error: placeErr } = useApi<{ map_id: number }[]>(startPlace ? `/api/markers?entity_id=${encodeURIComponent(startPlace)}` : null);
  const { data: placeRec, error: recErr } = useApi<{ entity: Entity }>(startPlace && placePins && !placePins.length ? `/api/entities/${encodeURIComponent(startPlace)}` : null);
  const placeMaps = placePins?.length ? placePins.map((p) => p.map_id) : (mapList ?? []).filter((m) => placeRec && m.realm_id === placeRec.entity.realm).map((m) => m.id);
  const pinMap = startPlace && top && !placeMaps.includes(top) ? mapList?.find((m) => placeMaps.includes(m.id))?.id : undefined;
  const placeWaiting = !!startPlace && !placeErr && !recErr && (!placePins || (!placePins.length && !placeRec));
  useEffect(() => {
    if (pinMap && startPlace) void nav(`/atlas/explore/${pinMap}?place=${encodeURIComponent(startPlace)}`, { replace: true });
  }, [pinMap, startPlace, nav]);
  const current = mapId ? Number(mapId) : top;
  const { data, error, reload, setData } = useApi<Detail>(current ? `/api/maps/${current}/detail` : null);
  // A map opened ticks "Open the map" in Getting started (1.1.27, firstrun-10), and is the one the Atlas opens on next.
  const openedId = data?.map.id;
  useEffect(() => {
    if (openedId == null) return;
    tickStep('map');
    rememberMap(openedId);
  }, [openedId]);
  const { data: status } = useApi<{
    active_campaign_id: number | null;
    in_play: { campaignId: number; sessionId: number } | null;
  }>('/api/exploration/status');
  const { data: ex, reload: reloadEx, setData: setEx } = useApi<Exploration>(current && status?.active_campaign_id ? `/api/exploration?map_id=${current}` : null);
  // The app's sidebar, to hold the legend while it is open.
  const sidebarSlot = useSidebarSlot();
  // The campaign on the map: quests, adventure places, people, prepared encounters.
  const { data: layers } = useApi<MapLayerSpot[]>(current && status?.active_campaign_id ? `/api/map-layers?map_id=${current}` : null);
  // Places with no pin on this map (ownmap-9): of its linked record, else of its realm, unless every realm is asked for.
  const [allRealms, setAllRealms] = useState(false);
  const scoped = !!data && !allRealms && (!!data.map.entity_id || !!data.map.realm_id);
  const { data: unplaced, reload: reloadUnplaced } = useApi<Unplaced[]>(
    data
      ? `/api/maps/unplaced${qs({ map_id: data.map.id, scope: scoped ? (data.map.entity_id ?? undefined) : undefined, realm: scoped && !data.map.entity_id ? (data.map.realm_id ?? undefined) : undefined })}`
      : null,
  );
  const { data: reveals, reload: reloadReveals } = useMapReveals(data?.map.id);
  const [placing, setPlacing] = useState<{
    prompt: string;
    onPlace: (x: number, y: number) => void;
  } | null>(null);
  // The party's fog on the GM's map starts off unless a session is live (ownmap-13): players see the map clear until then.
  const [showFog, setShowFog] = useState(false);
  const [fogSet, setFogSet] = useState(false);
  useEffect(() => {
    if (!status || fogSet) return;
    setShowFog(!!status.in_play);
    setFogSet(true);
  }, [status, fogSet]);
  const [showOutlines, setShowOutlines] = useState(false);
  const [journeyTo, setJourneyTo] = useState<JourneyTarget | null>(null);
  const [outline, setOutline] = useState<Outline | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const selected = sp.get('place');

  const pins: ViewPin[] = useMemo(
    () =>
      (data?.markers ?? []).map((mk) => ({
        id: mk.id,
        label: mk.label || mk.entity_name || '',
        x: mk.x,
        y: mk.y,
        entity_id: mk.entity_id,
        child_map_id: mk.child_map_id,
        kind: kindOf(mk.entity_type ?? undefined, recordTypes),
        typeLabel: mk.entity_type ? recordTypes.label(mk.entity_type) : undefined,
        hidden: mk.hidden,
      })),
    [data, recordTypes],
  );
  // A battle map is a room's floor, not a land: no fog, no travel and no ruler in miles on it (planhand-3).
  const battleOf = data?.battle_map_of ?? null;
  const exploration = useMemo(() => (ex && showFog && !battleOf ? { discovered: new Set(ex.discovered.map(String)), trail: ex.trail } : null), [ex, showFog, battleOf]);

  // While an outline is open: Ctrl+Z undoes, Enter finishes or saves, Escape cancels.
  useEffect(() => {
    if (!outline) return;
    const k = (ev: KeyboardEvent) => {
      // Not while a dialog (such as "Throw away the changes?") is open over the map.
      if (document.querySelector('[data-overlay]')) return;
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault();
        undoOutline();
      } else if (ev.key === 'Escape') void cancelOutline();
      else if (ev.key === 'Enter' && !(ev.target instanceof HTMLTextAreaElement)) {
        if (outline.drawing) finishDrawing();
        else void saveOutline();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  if (!mapList && listErr)
    return (
      <div className="p-6">
        <LoadProblem error={listErr} retry={reloadMaps} what="list of maps" />
      </div>
    );
  if (!mapList || (!mapId && start.waiting) || pinMap || (placeWaiting && !data?.markers.some((mk) => mk.entity_id === startPlace))) return <Loading />;
  if (!mapList.length || !current)
    return (
      <div className="p-6">
        <Empty
          title="No maps yet."
          action={
            <div className="flex flex-col items-center gap-3">
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/atlas/world-map" className="btn-primary">
                  <PenLine size={14} /> Draw a world map
                </Link>
                <Link to="/atlas?new=1" className="btn">
                  <ImagePlus size={14} /> Add a map picture
                </Link>
                <Link to="/worldbooks" className="btn">
                  Add the Oros worldbook
                </Link>
              </div>
              <Link to="/atlas/battle-map" className="text-sm text-arcane hover:underline">
                Battle maps
              </Link>
            </div>
          }
        >
          Have one drawn for you, or add a picture of your own.
        </Empty>
      </div>
    );
  if (!data)
    return error ? (
      <div className="p-6">
        <LoadProblem error={error} retry={reload} what="map" back={{ to: '/atlas', label: 'Maps' }} />
      </div>
    ) : (
      <Loading />
    );
  const m = data.map;
  const select = (id: string | null) => {
    const next = new URLSearchParams(sp);
    if (id) next.set('place', id);
    else next.delete('place');
    setSp(next, { replace: true });
  };
  const act = async (f: () => Promise<unknown>) => {
    try {
      setErr(null);
      await f();
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  const travelTo = (x: number, y: number) => {
    setPlacing(null);
    setJourneyTo({ x: Math.round(x), y: Math.round(y), label: '' });
  };
  const saveScale = (v: string) =>
    act(async () => {
      const n = v.trim() === '' ? null : Number(v);
      if (n != null && !(n > 0)) throw new Error('The scale is a number of miles, more than 0.');
      await api.patch(`/api/maps/${m.id}`, { scale_miles: n });
      await reload();
    });
  const placePin = (u: Unplaced) =>
    setPlacing({
      prompt: `Click the map to place ${u.name}.`,
      onPlace: (x, y) =>
        void act(async () => {
          await api.post('/api/markers', {
            map_id: m.id,
            entity_id: u.id,
            label: u.name,
            x,
            y,
            layer: 'Locations',
            category: 'location',
            hidden: true,
          });
          setPlacing(null);
          await Promise.all([reload(), reloadUnplaced()]);
          select(u.id);
        }),
    });
  // A pin with no record is chosen as "pin:<id>" (ownmap-5).
  const pinOnly = selected?.startsWith('pin:') ? data.markers.find((mk) => `pin:${mk.id}` === selected) : undefined;
  const marker = selected && !pinOnly ? data.markers.find((mk) => mk.entity_id === selected) : undefined;
  const localMapOf = (mk: MarkerRow | undefined) => {
    const child = mk?.child_map_id != null ? mapList.find((x) => x.id === mk.child_map_id) : undefined;
    return child ? { name: child.name, open: () => nav(`/atlas/explore/${child.id}`) } : null;
  };
  // What players get of this map (ownmap-2): the map itself, and how many of its pins.
  const mapShownToSome = !m.player_visible && (reveals?.map[m.id] ?? []).length > 0;
  const shownPins = data.markers.filter((mk) => !mk.hidden || (reveals?.marker[mk.id] ?? []).length > 0).length;
  const outlineOf = (id: string) => data.shapes.find((sh) => sh.kind === 'region' && sh.entity_id === id);

  function startOutline(how: 'draw' | 'edit', name: string) {
    if (!selected) return;
    const sh = outlineOf(selected);
    setPlacing(null);
    setOutline({
      entityId: selected,
      label: name,
      shapeId: sh?.id ?? null,
      points: how === 'edit' && sh ? sh.points : [],
      drawing: how === 'draw',
      history: [],
    });
  }
  function changeOutline(points: Pt[]) {
    setOutline((o) => (o ? { ...o, points, history: [...o.history, o.points].slice(-200) } : o));
  }
  function undoOutline() {
    setOutline((o) =>
      o && o.history.length
        ? {
            ...o,
            points: o.history[o.history.length - 1],
            history: o.history.slice(0, -1),
          }
        : o,
    );
  }
  function finishDrawing() {
    setOutline((o) => (o && o.points.length >= 3 ? { ...o, drawing: false } : o));
  }
  async function cancelOutline() {
    if (outline?.history.length && !(await ask({ body: 'Throw away the changes to this outline?', danger: true, confirmLabel: 'Throw away' }))) return;
    setOutline(null);
  }
  async function saveOutline() {
    const o = outline;
    if (!o) return;
    if (o.points.length < 3) return setErr('An outline needs at least three corners.');
    await act(async () => {
      if (o.shapeId) await api.patch(`/api/shapes/${o.shapeId}`, { points: o.points });
      else
        await api.post('/api/shapes', {
          map_id: m.id,
          kind: 'region',
          label: o.label,
          color: '#e8edf5',
          entity_id: o.entityId,
          points: o.points,
          layer: 'Regions',
          hidden: false,
        });
      await reload();
      setOutline(null);
    });
  }
  const outlineBanner = outline && (
    <span className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      <span>
        {outline.drawing ? (
          <>
            Drawing <b className="text-gold">{outline.label}</b>: click to drop corners, or hold and drag to sketch. Click the first corner to close it.
          </>
        ) : (
          <>
            Reshaping <b className="text-gold">{outline.label}</b>: drag a corner to move it, click a small handle to add one, right-click a corner to remove it.
          </>
        )}
      </span>
      <span className="flex gap-2">
        <button type="button" className="text-gold underline disabled:opacity-40 disabled:no-underline" disabled={!outline.history.length} onClick={undoOutline}>
          Undo
        </button>
        {outline.drawing ? (
          <button type="button" className="text-gold underline disabled:opacity-40 disabled:no-underline" disabled={outline.points.length < 3} onClick={finishDrawing}>
            Finish
          </button>
        ) : (
          <>
            <button
              type="button"
              className="text-gold underline"
              onClick={() =>
                setOutline((o) =>
                  o
                    ? {
                        ...o,
                        points: [],
                        drawing: true,
                        history: [...o.history, o.points],
                      }
                    : o,
                )
              }
            >
              Start again
            </button>
            <button type="button" className="text-gold underline font-semibold" onClick={() => void saveOutline()}>
              Save
            </button>
          </>
        )}
        <button type="button" className="text-gold underline" onClick={() => void cancelOutline()}>
          Cancel
        </button>
      </span>
    </span>
  );
  const live = !!status?.in_play;
  const fogChip = showFog && ex && (
    <span>
      Dimmed where the party has not been.{' '}
      <button type="button" className="text-gold underline ml-1" onClick={() => setShowFog(false)}>
        Show clear
      </button>
    </span>
  );
  const players = (
    <div className="border-t border-line px-4 py-3 space-y-1.5 text-sm" role="group" aria-label="Players">
      <div className="section-title text-[11px]">Players</div>
      <p className="text-xs text-dim" data-testid="explore-players-see">
        {playersSee({ visible: !!m.player_visible, some: mapShownToSome, shown: shownPins, total: data.markers.length })}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {!m.player_visible && !mapShownToSome ? (
          <button
            type="button"
            className="btn text-xs"
            onClick={() =>
              void act(async () => {
                await api.patch(`/api/maps/${m.id}`, { player_visible: true });
                await Promise.all([reload(), reloadMaps(), reloadReveals()]);
              })
            }
          >
            <Eye size={13} /> Show it to players
          </button>
        ) : (
          shownPins < data.markers.length && (
            <button
              type="button"
              className="btn text-xs"
              onClick={() =>
                void act(async () => {
                  const r = await api.post<{ shown: number }>(`/api/maps/${m.id}/show-pins`);
                  toast(r.shown === 1 ? 'One pin shown to players.' : `${r.shown} pins shown to players.`, 'ok');
                  await reload();
                })
              }
            >
              <Eye size={13} /> Show all pins
            </button>
          )
        )}
        {status?.active_campaign_id && (m.player_visible || mapShownToSome) && (
          <button
            type="button"
            className="btn text-xs"
            title="Put this map on the screen at the table"
            onClick={() => void showOnDisplay(status.active_campaign_id!, { kind: 'map', map_id: m.id }, m.name)}
          >
            <MonitorPlay size={13} /> Show on the table display
          </button>
        )}
      </div>
    </div>
  );

  // The sidebar, in the order things are used (atlas-13): the party first (travel, the fog), then the legend and the
  // campaign; then the pins still to place and the outlines; then notes; and last the map's settings (its scale).
  const party = (
    <div className="border-t border-line px-4 py-3 space-y-2 text-sm" role="group" aria-label="The party">
      <div className="section-title text-[11px]">Party</div>
      {battleOf ? (
        <p className="text-xs text-dim" data-testid="explore-battle-map">
          A battle map: players see it whole, with no fog, and the party does not travel on it.{' '}
          <Link to={`/e/${encodeURIComponent(battleOf)}/plan`} className="text-arcane underline">
            Open the battle map
          </Link>
        </p>
      ) : status?.active_campaign_id ? (
        <>
          <div className="text-xs text-dim">{live ? 'A session is live: players see fog of war and the party now.' : 'No session is live, so players see no fog yet.'}</div>
          <Toggle checked={showFog} onChange={setShowFog}>
            Show the party&apos;s fog here
          </Toggle>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className="btn text-xs"
              onClick={() =>
                setPlacing({
                  prompt: 'Click the map where the party is.',
                  onPlace: travelTo,
                })
              }
            >
              <Flag size={13} /> Travel to a point
            </button>
            {!!ex?.trail.length && (
              <button
                type="button"
                className="btn text-xs"
                onClick={async () => {
                  if (await ask({ body: 'Clear the whole trail on this map?', danger: true, confirmLabel: 'Clear' }))
                    void act(async () => setEx(await api.del<Exploration>(`/api/exploration/trail?map_id=${m.id}`)));
                }}
              >
                Clear the trail
              </button>
            )}
          </div>
          {!!ex?.trail.length && (
            <ol className="text-xs space-y-0.5 max-h-40 overflow-y-auto">
              {ex.trail.map((t, i) => (
                <li key={t.id} className="flex items-center gap-1">
                  <span className="text-dim w-5">{i + 1}.</span>
                  <span className="flex-1 truncate">{t.label || 'A point on the map'}</span>
                  <button
                    type="button"
                    className="text-dim hover:text-danger p-1 min-w-6 min-h-6"
                    aria-label="Remove stop"
                    onClick={() => act(async () => setEx(await api.del<Exploration>(`/api/exploration/travel/${t.id}`)))}
                  >
                    <Trash2 size={12} />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </>
      ) : (
        <p className="text-xs text-dim">
          Choose an active campaign to track what the party has discovered and where it has been.{' '}
          <Link to="/campaigns" className="text-arcane underline">
            Campaigns
          </Link>
        </p>
      )}
    </div>
  );

  const tools = (
    <div className="border-t border-line px-4 py-3 space-y-3 text-sm">
      {err && <p className="text-danger text-xs">{err}</p>}
      <details className="group" data-testid="atlas-place-pins">
        <summary className="cursor-pointer select-none min-h-6 flex items-center gap-1.5">
          <MapPin size={13} className="text-dim" /> Place pins <span className="text-xs text-dim">({unplaced?.length ?? '…'} not on this map yet)</span>
        </summary>
        <div className="mt-2">
          <div className="text-xs text-dim mb-1">Choose a place, then click the map where it stands. Drag a pin to move it.</div>
          {(!!data.map.entity_id || !!data.map.realm_id) && (
            <Check className="flex text-xs mb-1 min-h-6 items-center" checked={allRealms} onChange={setAllRealms}>
              Show all realms
            </Check>
          )}
          {unplaced?.length ? (
            <ul className="text-xs space-y-0.5 max-h-48 overflow-y-auto">
              {unplaced.map((u) => (
                <li key={u.id}>
                  <button type="button" className="w-full text-left flex items-center gap-1.5 min-h-6 hover:text-gold" onClick={() => placePin(u)}>
                    <MapPin size={12} className="text-dim" /> {u.name} <span className="text-dim">({recordTypes.label(u.type)})</span>
                    {u.elsewhere.length > 0 && <span className="text-dim truncate">· on {u.elsewhere.join(', ')}</span>}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-dim">Every place here has a pin.</p>
          )}
        </div>
      </details>
      <div className="space-y-1">
        <Toggle checked={showOutlines} onChange={setShowOutlines}>
          Show every outline
        </Toggle>
        <p className="text-xs text-dim">To draw a place's outline, open it and choose Draw its outline.</p>
      </div>
    </div>
  );

  const scale = (
    <label className="flex items-center gap-2 text-xs" title="How far it is from the map's left edge to its right edge. Distances, the ruler and travel times use it.">
      <span>Scale</span>
      <input
        key={`${m.id}-${m.scale_miles ?? ''}`}
        className="input w-24 py-1 num"
        type="number"
        min={1}
        defaultValue={m.scale_miles ?? ''}
        placeholder="miles"
        aria-label="Scale: miles across"
        onBlur={(e) => e.target.value !== String(m.scale_miles ?? '') && saveScale(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
      <span className="text-dim">miles across</span>
    </label>
  );

  const lastStop = ex?.trail.at(-1) ?? null;
  return (
    <>
      {journeyTo && status?.active_campaign_id && (
        <JourneyDialog
          campaignId={status.active_campaign_id}
          map={m}
          from={lastStop ? { x: lastStop.x, y: lastStop.y, label: lastStop.label } : null}
          to={journeyTo}
          onClose={() => setJourneyTo(null)}
          onDone={(next) => (setEx(next as Exploration), void reloadEx())}
          onSetScale={async (miles) => {
            await api.patch(`/api/maps/${m.id}`, { scale_miles: miles });
            await reload();
          }}
        />
      )}
      <MapView
        key={m.id}
        map={{
          id: m.id,
          name: m.name,
          width: m.width,
          height: m.height,
          imageUrl: m.image_file ? `/api/uploads/${m.image_file}` : null,
        }}
        maps={mapList.map((x) => ({ id: x.id, name: x.name, parent_map_id: x.parent_map_id }))}
        mapHref={(x) => `/atlas/explore/${x}`}
        contained
        back={{ href: `/atlas/${m.id}`, label: 'Manage maps' }}
        pins={pins}
        shapes={data.shapes}
        selected={selected}
        onSelect={select}
        onChildMap={(x) => nav(`/atlas/explore/${x}`)}
        codex={
          selected && !outline && pinOnly ? (
            <PinPanel
              key={selected}
              marker={pinOnly}
              mapId={m.id}
              realm={m.realm_id ?? null}
              localMap={localMapOf(pinOnly)}
              onClose={() => select(null)}
              onChange={() => void Promise.all([reload(), reloadReveals(), reloadUnplaced()])}
              onRecord={(id) => select(id)}
            />
          ) : selected && !outline && !selected.startsWith('pin:') ? (
            <GmCodex
              key={selected}
              id={selected}
              mapId={m.id}
              marker={marker}
              localMap={localMapOf(marker)}
              outline={outlineOf(selected)}
              onOutline={startOutline}
              exploration={battleOf ? null : (ex ?? null)}
              onClose={() => select(null)}
              onPick={(pid) => select(pid)}
              onTravel={setJourneyTo}
              onChange={(next) => {
                if (next) setEx(next);
                else void reload();
                void reloadEx();
                void reloadReveals();
              }}
            />
          ) : null
        }
        exploration={exploration}
        layers={layers ?? null}
        scaleMiles={battleOf ? null : (m.scale_miles ?? null)}
        sidebarSlot={sidebarSlot}
        peekPins
        onOpenLink={(href) => nav(href)}
        fog="dim"
        notesKey="gm"
        notesWords={{
          hint: 'Scratch notes, kept by this app on this computer only: not part of your library, its backups or exports. Never shown to players.',
          saved: 'Kept on this computer only, not in your library',
        }}
        gmPins
        onSetScale={
          battleOf
            ? undefined
            : async (miles) => {
                await api.patch(`/api/maps/${m.id}`, { scale_miles: miles });
                await reload();
              }
        }
        draggable
        onMovePin={(pin, x, y) =>
          act(async () => {
            setData({
              ...data,
              markers: data.markers.map((mk) => (mk.id === pin.id ? { ...mk, x, y } : mk)),
            });
            await api.patch(`/api/markers/${pin.id}`, { x, y });
          })
        }
        placing={placing ? { ...placing, onCancel: () => setPlacing(null) } : null}
        legendTop={
          <>
            {players}
            {party}
          </>
        }
        legendExtra={tools}
        settingsExtra={battleOf ? undefined : scale}
        titleExtra={
          data.drawn ? (
            <Link to={`/atlas/world-map?map=${m.id}`} className="text-xs text-arcane hover:underline inline-flex items-center gap-1 min-h-6" data-testid="explore-change-world">
              <PenLine size={12} /> Change this map
            </Link>
          ) : undefined
        }
        banner={outlineBanner || (live && !battleOf ? <span>Live session: players see fog of war and the party. {fogChip}</span> : (!battleOf && fogChip) || undefined)}
        editor={outline ? <OutlineEditor points={outline.points} drawing={outline.drawing || outline.points.length < 3} onChange={changeOutline} onClose={finishDrawing} /> : undefined}
        editingShapeId={outline?.shapeId}
        showOutlines={showOutlines}
      />
    </>
  );
}
