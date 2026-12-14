import { useRealms } from '../components/realms';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import L from 'leaflet';
import { ImageOverlay, MapContainer, Marker, Polygon, Polyline, Rectangle, Tooltip, useMapEvents, useMap } from 'react-leaflet';
import { Eye, EyeOff, Layers, Plus, Trash2, Upload, MapPin, Spline, Hexagon, X, ArrowUpLeft, Maximize2, PenLine, Grid3x3, ImagePlus, BookPlus } from 'lucide-react';
import { mapTree, playersSee, possibleParents, rememberMap } from '../lib/atlasMaps';
import { useStartMap } from '../components/map/useStartMap';
import { api, qs, useApi } from '../lib/api';
import { CampaignChips, removeMapPart, shownWords, useMapReveals } from '../components/MapReveals';
import { makePinRecord, useCampaignWorld } from '../components/map/pinRecord';
import { useRecordTypes } from '../components/recordTypes';
import { useAppState } from '../lib/store';
import { Card, Check, Empty, EntityLink, ErrorBox, Field, Loading, LoadProblem, Modal, PageHeader, Toggle, TypeBadge, ask, askDelete, toast, toastDeleted } from '../components/ui';
import { EntityPicker } from '../components/EntityPicker';
import { Markdown } from '../components/Markdown';
import { displaySections } from '../lib/sections';
import { useCleaners } from '../lib/packs';
import { useDebug } from '../components/Dev';
import type { Entity } from '../lib/types';

interface MapRow {
  id: number;
  name: string;
  kind: 'image' | 'abstract';
  parent_map_id: number | null;
  entity_id: string | null;
  image_file: string | null;
  width: number;
  height: number;
  layers: string[];
  player_visible: boolean;
  realm_id: string | null;
  /** Miles across (the picture's width), for distances, the ruler and travel times. */
  scale_miles?: number | null;
}
interface MarkerRow {
  id: number;
  map_id: number;
  entity_id: string | null;
  entity_name?: string | null;
  label: string;
  x: number;
  y: number;
  category: string;
  layer: string;
  hidden: boolean;
  child_map_id: number | null;
}
interface ShapeRow {
  id: number;
  kind: 'region' | 'route';
  label: string;
  points: [number, number][];
  color: string;
  entity_id: string | null;
  layer: string;
  hidden: boolean;
}
interface Detail {
  map: MapRow;
  markers: MarkerRow[];
  shapes: ShapeRow[];
  children: MapRow[];
  /** Drawn by the app on the Draw a world map page: it can be opened there again and drawn again. */
  drawn?: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  location: '#c9a24a',
  settlement: '#e0c27a',
  landmark: '#d08a4a',
  vault: '#5fb38a',
  dungeon: '#c0504d',
  portal: '#9a7ce0',
  faction: '#d06a9a',
  label: '#9aa0aa',
};
const CATEGORIES = Object.keys(CATEGORY_COLORS);

function markerIcon(m: MarkerRow, selected: boolean) {
  const color = CATEGORY_COLORS[m.category] ?? '#c9a24a';
  const size = selected ? 18 : 14;
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div class="wk-marker" style="width:${size}px;height:${size}px;background:${color};opacity:${m.hidden ? 0.55 : 1};${selected ? 'box-shadow:0 0 0 3px #fff8;' : ''}${m.hidden ? 'border-style:dashed;' : ''}"></div>`,
  });
}

function ClickHandler({ onClick }: { onClick: (x: number, y: number) => void }) {
  useMapEvents({ click: (e) => onClick(e.latlng.lng, e.latlng.lat) });
  return null;
}
function FitBounds({ w, h }: { w: number; h: number }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds([
      [0, 0],
      [h, w],
    ]);
  }, [map, w, h]);
  return null;
}

type Mode = { kind: 'view' } | { kind: 'place'; entityId: string | null; label: string } | { kind: 'draw'; shape: 'region' | 'route'; points: [number, number][] };

export function AtlasPage() {
  const { mapId } = useParams();
  const nav = useNavigate();
  const { data: mapList, reload: reloadMaps, error: listErr } = useApi<MapRow[]>('/api/maps');
  // With no map in the address: the one last opened on this device, else the active campaign's world's (atlas-10).
  const start = useStartMap(mapList);
  const current = mapId ? Number(mapId) : start.id;
  const { data, reload, error } = useApi<Detail>(current ? `/api/maps/${current}/detail` : null);
  const openedId = data?.map.id;
  useEffect(() => {
    if (openedId != null) rememberMap(openedId);
  }, [openedId]);
  // The map card, brought into view when a place is chosen to pin (atlas-5).
  const mapCard = useRef<HTMLDivElement>(null);
  const [creating, setCreating] = useState(false);
  // The pin open in the Pin card, by id: taken from the map as read again after each change, so a change keeps it open (ownmap-10).
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // A pin just put down with the Label tool: its name box is chosen, ready to type (ownmap-5).
  const [naming, setNaming] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>({ kind: 'view' });
  const [hiddenLayers, setHiddenLayers] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const { reloadIndex } = useAppState();
  useEffect(() => {
    setSelectedId(null);
    setMode({ kind: 'view' });
  }, [current]);
  const selected = (selectedId != null && data?.markers.find((m) => m.id === selectedId)) || null;
  const setSelected = (m: MarkerRow | null) => {
    setSelectedId(m?.id ?? null);
    setNaming(null);
  };
  // "Add a map picture" (the Atlas sidebar, the New menu) comes here with ?new=1: open the New map form, then drop the flag.
  const [sp, setSp] = useSearchParams();
  useEffect(() => {
    if (sp.get('new') !== '1') return;
    setCreating(true);
    const next = new URLSearchParams(sp);
    next.delete('new');
    setSp(next, { replace: true });
  }, [sp, setSp]);

  if (!mapList || (!mapId && start.waiting)) return listErr ? <LoadProblem error={listErr} retry={reloadMaps} what="list of maps" /> : <Loading />;

  const placeAt = async (x: number, y: number) => {
    if (!data) return;
    try {
      if (mode.kind === 'place') {
        const pin = await api.post<MarkerRow>('/api/markers', {
          map_id: data.map.id,
          entity_id: mode.entityId,
          label: mode.label,
          x,
          y,
          layer: 'Locations',
          category: mode.entityId ? 'location' : 'label',
          hidden: true,
        });
        setMode({ kind: 'view' });
        await reload();
        // The new pin opens in the Pin card (ownmap-2, ownmap-5): its name to type, and whether players see it, in view.
        setSelectedId(pin.id);
        setNaming(mode.entityId ? null : pin.id);
      } else if (mode.kind === 'draw') setMode({ ...mode, points: [...mode.points, [x, y]] });
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const ancestors: MapRow[] = [];
  if (data) {
    let p = data.map.parent_map_id;
    while (p) {
      const m = mapList.find((x) => x.id === p);
      if (!m) break;
      ancestors.unshift(m);
      p = m.parent_map_id;
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        title="Manage maps"
        subtitle="Add maps, put your places on them, and choose what players see."
        note="The source gives positions in words, so no coordinates are invented."
        actions={
          <>
            {current && (
              <Link className="btn" to={`/atlas/explore/${current}`} title="Full-screen map with fog of war and the party">
                <Maximize2 size={14} /> Explore
              </Link>
            )}
            {current && data?.drawn && (
              <Link className="btn" to={`/atlas/world-map?map=${current}`} title="Its names, its shape, and which records its parts are" data-testid="atlas-change-world">
                <PenLine size={14} /> Change this map
              </Link>
            )}
            <Link className="btn" to="/atlas/world-map" title="The app draws a world map for you, from a few choices" data-testid="atlas-draw-world">
              <PenLine size={14} /> Draw a world map
            </Link>
            <Link className="btn" to="/atlas/battle-map" title="A battle map of a tavern, shop, temple, dungeon, cave, town or ship">
              <Grid3x3 size={14} /> Battle maps
            </Link>
            <button className="btn-primary" onClick={() => setCreating(true)}>
              <Plus size={14} /> New map
            </button>
          </>
        }
      />
      {err && <ErrorBox error={err} />}
      {!mapList.length ? (
        <Empty
          title="No maps yet"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link className="btn-primary" to="/atlas/world-map">
                <PenLine size={14} /> Draw a world map
              </Link>
              <button className="btn" onClick={() => setCreating(true)}>
                <ImagePlus size={14} /> Add a map picture
              </button>
            </div>
          }
        >
          Draw a map here, or add a picture of one you have. Then pin your places on it.
        </Empty>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* The map stays in sight while the column beside it is read (atlas-5). */}
          <div ref={mapCard} className="min-w-0 lg:sticky lg:top-3 lg:self-start">
            <Card flush className="overflow-hidden relative">
              {!data ? (
                error ? (
                  <LoadProblem error={error} retry={reload} what="map" back={mapId ? { to: '/atlas', label: 'Maps' } : undefined} />
                ) : (
                  <Loading />
                )
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2 p-2 border-b border-line text-sm">
                    {/* One list of maps on the page (atlas-15): which map is part of which, and which are hidden from players. */}
                    <MapPicker maps={mapList} current={data.map.id} onPick={(id) => nav(`/atlas/${id}`)} />
                    {data.map.entity_id && <EntityLink id={data.map.entity_id} className="text-xs" />}
                    <span className="ml-auto flex flex-wrap gap-1" role="group" aria-label="Draw on the map">
                      <button
                        className={mode.kind === 'draw' && mode.shape === 'region' ? 'btn-primary' : 'btn'}
                        onClick={() => setMode({ kind: 'draw', shape: 'region', points: [] })}
                        title="Draw a region's boundary, point by point"
                      >
                        <Hexagon size={14} /> Region
                      </button>
                      <button
                        className={mode.kind === 'draw' && mode.shape === 'route' ? 'btn-primary' : 'btn'}
                        onClick={() => setMode({ kind: 'draw', shape: 'route', points: [] })}
                        title="Draw a route, point by point"
                      >
                        <Spline size={14} /> Route
                      </button>
                      <button
                        className={mode.kind === 'place' && !mode.entityId ? 'btn-primary' : 'btn'}
                        onClick={() => setMode({ kind: 'place', entityId: null, label: 'New place' })}
                        title="Put a place on the map that is not one of your records yet: name it, and make it a record if you like"
                      >
                        <MapPin size={14} /> Label
                      </button>
                    </span>
                  </div>
                  {mode.kind !== 'view' && (
                    <div className="absolute z-1000 top-14 left-1/2 -translate-x-1/2 panel elev-2 px-3 py-2 text-sm flex items-center gap-2 max-w-[calc(100%-1rem)]">
                      <span className="whitespace-nowrap">
                        {mode.kind === 'place' ? `Click the map to place ${mode.label}` : `Click to add points (${mode.points.length}). A click on a pin puts the point there.`}
                      </span>
                      {mode.kind === 'draw' && mode.points.length > 0 && (
                        <button className="btn-ghost text-xs" onClick={() => setMode({ ...mode, points: mode.points.slice(0, -1) })} title="Take back the last point">
                          Undo
                        </button>
                      )}
                      {mode.kind === 'draw' && mode.points.length >= 2 && (
                        <ShapeSave
                          mode={mode}
                          mapId={data.map.id}
                          onSaved={() => {
                            setMode({ kind: 'view' });
                            void reload();
                          }}
                        />
                      )}
                      <button className="btn-ghost" onClick={() => setMode({ kind: 'view' })} aria-label="Cancel">
                        <X size={14} />
                      </button>
                    </div>
                  )}
                  <MapCanvas
                    detail={data}
                    selected={selected}
                    hiddenLayers={hiddenLayers}
                    mode={mode}
                    onClickMap={placeAt}
                    onSelect={setSelected}
                    onMoved={async (m, x, y) => {
                      await api.patch(`/api/markers/${m.id}`, { x, y });
                      void reload();
                    }}
                  />
                </>
              )}
            </Card>
          </div>
          <div className="space-y-3">
            {/* In the order of the work (atlas-5): the pin just clicked, the places still to pin, then the map's settings. */}
            {selected && data && (
              <MarkerPanel
                key={selected.id}
                marker={selected}
                map={data.map}
                maps={mapList}
                naming={naming === selected.id}
                onClose={() => setSelected(null)}
                onChange={async () => {
                  await reload();
                }}
                onRemoved={async () => {
                  setSelected(null);
                  await reload();
                }}
              />
            )}
            {data && (
              <Unplaced
                scope={data.map.entity_id}
                mapId={data.map.id}
                realm={data.map.realm_id}
                onPlace={(id, label) => {
                  setMode({ kind: 'place', entityId: id, label });
                  mapCard.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                  toast(`Click the map to place ${label}.`);
                }}
                key={`${data.map.id}-${data.markers.length}`}
              />
            )}
            {data && (
              <MapSettings
                detail={data}
                maps={mapList}
                hiddenLayers={hiddenLayers}
                setHiddenLayers={setHiddenLayers}
                onChange={() => {
                  void reload();
                  void reloadMaps();
                }}
                onDeleted={() => {
                  void reloadMaps();
                  void nav('/atlas');
                }}
              />
            )}
          </div>
        </div>
      )}
      {creating && (
        <NewMapModal
          maps={mapList}
          onClose={() => setCreating(false)}
          onCreated={(id, joined) => {
            setCreating(false);
            if (joined) toast(`Joined to the ${joined.pin} pin on ${joined.map}.`, 'ok');
            void reloadMaps();
            void reloadIndex();
            void nav(`/atlas/${id}`);
          }}
        />
      )}
    </div>
  );
}

function MapCanvas({
  detail,
  selected,
  hiddenLayers,
  mode,
  onClickMap,
  onSelect,
  onMoved,
}: {
  detail: Detail;
  selected: MarkerRow | null;
  hiddenLayers: string[];
  mode: Mode;
  onClickMap: (x: number, y: number) => void;
  onSelect: (m: MarkerRow) => void;
  onMoved: (m: MarkerRow, x: number, y: number) => void;
}) {
  const { map } = detail;
  const bounds: L.LatLngBoundsExpression = [
    [0, 0],
    [map.height, map.width],
  ];
  const nav = useNavigate();
  return (
    // The box takes the picture's shape, up to most of the window's height (atlas-15): no empty bands above and below.
    <div style={{ aspectRatio: `${map.width} / ${map.height}`, maxHeight: '75vh', minHeight: 280, width: '100%' }}>
      <MapContainer key={map.id} crs={L.CRS.Simple} bounds={bounds} minZoom={-5} maxZoom={4} zoomSnap={0} zoomDelta={0.5} style={{ height: '100%', width: '100%' }} attributionControl={false}>
        <FitBounds w={map.width} h={map.height} />
        {map.image_file ? (
          <ImageOverlay url={`/api/uploads/${map.image_file}`} bounds={bounds} />
        ) : (
          <Rectangle bounds={bounds} pathOptions={{ color: '#c9a24a', weight: 1, fillColor: '#2a2620', fillOpacity: 0.6 }} />
        )}
        <ClickHandler onClick={(x, y) => mode.kind !== 'view' && onClickMap(x, y)} />
        {detail.shapes
          .filter((s) => !hiddenLayers.includes(s.layer))
          .map((s) => {
            const pts = s.points.map(([x, y]) => [y, x] as [number, number]);
            const opts = { color: s.color, weight: 2, dashArray: s.hidden ? '6 6' : undefined, fillOpacity: 0.12 };
            return s.kind === 'region' ? (
              <Polygon key={s.id} positions={pts} pathOptions={opts} eventHandlers={{ click: () => void (mode.kind === 'view' && s.entity_id && nav(`/e/${s.entity_id}`)) }}>
                {s.label && <Tooltip sticky>{s.label}</Tooltip>}
              </Polygon>
            ) : (
              <Polyline key={s.id} positions={pts} pathOptions={opts}>
                {s.label && <Tooltip sticky>{s.label}</Tooltip>}
              </Polyline>
            );
          })}
        {mode.kind === 'draw' && mode.points.length > 0 && <Polyline positions={mode.points.map(([x, y]) => [y, x] as [number, number])} pathOptions={{ color: '#fff', dashArray: '4 4' }} />}
        {detail.markers
          .filter((m) => !hiddenLayers.includes(m.layer))
          .map((m) => (
            <Marker
              key={m.id}
              position={[m.y, m.x]}
              icon={markerIcon(m, selected?.id === m.id)}
              draggable={mode.kind !== 'draw'}
              eventHandlers={{
                // While drawing, a click on a pin puts the point there: a road can start and end at a town (ownmap-11).
                click: () => (mode.kind === 'draw' ? onClickMap(m.x, m.y) : onSelect(m)),
                dragend: (e) => {
                  const ll = (e.target as L.Marker).getLatLng();
                  onMoved(m, ll.lng, ll.lat);
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -8]} permanent={map.kind === 'abstract'}>
                {m.label || m.entity_name || m.entity_id || 'Marker'}
              </Tooltip>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
}

function ShapeSave({ mode, mapId, onSaved }: { mode: Extract<Mode, { kind: 'draw' }>; mapId: number; onSaved: () => void }) {
  const [label, setLabel] = useState('');
  return (
    <>
      <input className="input w-36 py-0.5" placeholder="Label" value={label} onChange={(e) => setLabel(e.target.value)} />
      <button
        className="btn-primary whitespace-nowrap"
        onClick={async () => {
          await api.post('/api/shapes', { map_id: mapId, kind: mode.shape, points: mode.points, label, layer: mode.shape === 'region' ? 'Regions' : 'Routes', hidden: true });
          onSaved();
        }}
      >
        Save {mode.shape}
      </button>
    </>
  );
}

/** The pixel size of a picture the GM chose, or null when the browser cannot read it. */
async function pictureSize(f: File): Promise<{ width: number; height: number } | null> {
  try {
    const b = await createImageBitmap(f);
    const size = { width: b.width, height: b.height };
    b.close();
    return size;
  } catch {
    return null;
  }
}

/** The map being managed, chosen from every map: parts of a larger map under it, and those hidden from players marked. */
function MapPicker({ maps, current, onPick }: { maps: MapRow[]; current: number; onPick: (id: number) => void }) {
  return (
    <label className="flex items-center gap-1.5 min-w-0">
      <span className="sr-only">The map you are managing</span>
      <select className="input py-1 font-display text-gold max-w-[min(22rem,100%)]" value={current} onChange={(e) => onPick(Number(e.target.value))} data-testid="atlas-map-picker">
        {mapTree(maps).map(({ map: m, depth }) => (
          <option key={m.id} value={m.id}>
            {'\u00a0\u00a0\u00a0'.repeat(depth)}
            {m.name}
            {m.player_visible ? '' : ' (hidden from players)'}
          </option>
        ))}
      </select>
      {!maps.find((m) => m.id === current)?.player_visible && <EyeOff size={13} className="text-dim shrink-0" aria-label="Hidden from players" />}
    </label>
  );
}

type Joined = { pin: string; map: string } | null;

/** Miles across as typed: a number more than 0, or nothing. */
function milesOf(v: string): number | null {
  if (v.trim() === '') return null;
  const n = Number(v);
  if (!(n > 0)) throw new Error('The scale is a number of miles, more than 0.');
  return n;
}

/** "3 pins" / "1 pin" / "" for none. */
const count = (n: number, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : '');
/** And-joined: "5 pins, 2 regions and 1 route". */
const listed = (parts: string[]) => {
  const p = parts.filter(Boolean);
  return p.length < 2 ? (p[0] ?? '') : `${p.slice(0, -1).join(', ')} and ${p[p.length - 1]}`;
};

/** What goes with a map, and what stays, for the question before deleting it (ownmap-12). */
function mapGoes(detail: Detail): string {
  const regions = detail.shapes.filter((x) => x.kind !== 'route').length;
  const parts = listed([count(detail.markers.length, 'pin', 'pins'), count(regions, 'region', 'regions'), count(detail.shapes.length - regions, 'route', 'routes')]);
  const kids = detail.children.map((c) => c.name);
  return [
    `${parts ? `Its ${parts}, and the` : 'The'} party’s trail and discoveries on it are deleted.`,
    kids.length
      ? `Its local ${kids.length === 1 ? 'map' : 'maps'} ${listed(kids)} ${kids.length === 1 ? 'is' : 'are'} kept, as ${kids.length === 1 ? 'a map' : 'maps'} of ${kids.length === 1 ? 'its' : 'their'} own.`
      : '',
    'Records are not touched.',
  ]
    .filter(Boolean)
    .join(' ');
}

function MapSettings({
  detail,
  maps,
  hiddenLayers,
  setHiddenLayers,
  onChange,
  onDeleted,
}: {
  detail: Detail;
  maps: MapRow[];
  hiddenLayers: string[];
  setHiddenLayers: (l: string[]) => void;
  onChange: () => void;
  onDeleted: () => void;
}) {
  const realms = useRealms();
  const m = detail.map;
  const layers = [...new Set([...m.layers, ...detail.markers.map((x) => x.layer), ...detail.shapes.map((s) => s.layer)])];
  const [err, setErr] = useState<string | null>(null);
  const { data: reveals, reload: reloadReveals } = useMapReveals(m.id);
  const many = (reveals?.choices.length ?? 0) >= 2;
  /** Change the map's settings; a new larger map or record may join it to its place's pin there (ownmap-7). */
  const patch = async (body: Partial<MapRow>) => {
    try {
      setErr(null);
      const r = await api.patch<MapRow & { joined?: Joined }>(`/api/maps/${m.id}`, body);
      if (r.joined) toast(`Joined to the ${r.joined.pin} pin on ${r.joined.map}.`, 'ok');
      onChange();
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  // What players get of it (ownmap-2): the map, and how many of its pins.
  const shownPins = detail.markers.filter((x) => !x.hidden || (reveals?.marker[x.id] ?? []).length > 0).length;
  const someCampaigns = !m.player_visible && (reveals?.map[m.id] ?? []).length > 0;
  const blank = m.kind === 'abstract' && !m.image_file;
  return (
    <Card className="space-y-3 text-sm" title="This map">
      {err && <ErrorBox error={err} />}
      {/* Its name, the map it is part of, and the record it stands for, changed here at any time (ownmap-3). */}
      <Field label="Name">
        <input
          key={`${m.id}-${m.name}`}
          className="input"
          defaultValue={m.name}
          data-testid="atlas-map-name"
          onBlur={(e) => {
            const v = e.target.value.trim();
            if (!v) e.target.value = m.name;
            else if (v !== m.name) void patch({ name: v });
          }}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </Field>
      <Field label="Part of (a larger map)">
        <select className="input" value={m.parent_map_id ?? ''} onChange={(e) => void patch({ parent_map_id: e.target.value ? Number(e.target.value) : null })}>
          <option value="">None (top level)</option>
          {mapTree(possibleParents(maps, m.id)).map(({ map: x, depth }) => (
            <option key={x.id} value={x.id}>
              {'  '.repeat(depth)}
              {x.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Linked record" hint="The place it is a map of. On a larger map, that place's pin opens this map.">
        <EntityPicker value={m.entity_id} onChange={(id) => void patch({ entity_id: id })} />
      </Field>
      {blank && <p className="text-xs text-dim">A blank sheet for a diagram: pins and lines, no picture. Adding a picture makes it a picture map.</p>}
      <label className="btn w-full justify-center cursor-pointer">
        <Upload size={14} /> {m.image_file ? 'Replace picture' : 'Add a picture'}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            e.target.value = '';
            try {
              // A picture of another shape cannot carry the pins along: ask first (a same-shaped one moves them to fit).
              if (m.image_file && (detail.markers.length || detail.shapes.length)) {
                const size = await pictureSize(f);
                if (size && Math.abs(size.width / size.height / (m.width / m.height) - 1) > 0.02) {
                  const ok = await ask({ title: 'Replace the picture?', body: 'The new picture is a different shape. Pins stay where they were and may need moving.', confirmLabel: 'Replace' });
                  if (!ok) return;
                }
              }
              const r = await api.upload<{ moved?: boolean }>(`/api/maps/${m.id}/image`, 'image', f);
              if (r?.moved) toast('Pins moved to fit the new picture.', 'ok');
              onChange();
            } catch (x) {
              setErr((x as Error).message);
            }
          }}
        />
      </label>
      <div className="space-y-1">
        <Toggle checked={m.player_visible} onChange={(v) => void patch({ player_visible: v })}>
          {many ? 'Visible to everyone in player view' : 'Visible in player view'}
        </Toggle>
        <CampaignChips reveals={reveals} kind="map" refId={m.id} everyone={m.player_visible} onChange={() => void reloadReveals()} />
        <p className="text-xs text-dim" data-testid="atlas-players-see">
          {playersSee({ visible: m.player_visible, some: someCampaigns, shown: shownPins, total: detail.markers.length })}{' '}
          {(m.player_visible || someCampaigns) && shownPins < detail.markers.length && (
            <button
              className="text-gold hover:underline min-h-6"
              onClick={async () => {
                try {
                  const r = await api.post<{ shown: number }>(`/api/maps/${m.id}/show-pins`);
                  toast(r.shown === 1 ? 'One pin shown to players.' : `${r.shown} pins shown to players.`, 'ok');
                  onChange();
                } catch (x) {
                  setErr((x as Error).message);
                }
              }}
            >
              Show all pins
            </button>
          )}
        </p>
      </div>
      <Field label="Realm" hint="The world, continent or plane it shows. Its places are offered first to pin.">
        <select className="input" value={m.realm_id ?? ''} onChange={(e) => void patch({ realm_id: e.target.value || null })}>
          <option value="">None</option>
          {realms.list
            .filter((r) => !r.archived || r.id === m.realm_id)
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
        </select>
      </Field>
      <Field label="Miles across (optional)" hint="From the left edge of the picture to the right. Distances, the ruler and travel times use it.">
        <input
          key={`${m.id}-${m.scale_miles ?? ''}`}
          className="input num"
          type="number"
          min={1}
          defaultValue={m.scale_miles ?? ''}
          placeholder="miles"
          onBlur={(e) => {
            if (e.target.value === String(m.scale_miles ?? '')) return;
            try {
              void patch({ scale_miles: milesOf(e.target.value) });
            } catch (x) {
              setErr((x as Error).message);
            }
          }}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </Field>
      <div>
        <div className="label flex items-center gap-1">
          <Layers size={12} /> Layers
        </div>
        {layers.map((l) => (
          <Check key={l} className="flex" checked={!hiddenLayers.includes(l)} onChange={(v) => setHiddenLayers(v ? hiddenLayers.filter((x) => x !== l) : [...hiddenLayers, l])}>
            {l}
          </Check>
        ))}
      </div>
      {detail.children.length > 0 && (
        <div>
          <div className="label">Local maps</div>
          {detail.children.map((c) => (
            <Link key={c.id} to={`/atlas/${c.id}`} className="block text-arcane">
              {c.name}
            </Link>
          ))}
        </div>
      )}
      {detail.shapes.length > 0 && (
        <div>
          <div className="label">Regions and routes ({detail.shapes.length})</div>
          {/* About eight rows, with a scroll of their own: a long list does not push the rest down (atlas-5). */}
          <div className="max-h-64 overflow-y-auto pr-1">
            {detail.shapes.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center gap-2">
                <span className="w-3 h-3 rounded-xs" style={{ background: s.color }} />
                <span className="flex-1 truncate">
                  {s.label || s.kind} {s.hidden && <span className="text-dim text-xs">{many ? `(${(reveals?.shape[s.id] ?? []).length ? 'some campaigns' : 'GM'})` : '(GM)'}</span>}
                </span>
                <button
                  className="btn-ghost"
                  title={s.hidden ? (many ? 'Show to all players' : 'Show to players') : many ? 'Hide from all players' : 'Hide from players'}
                  onClick={async () => {
                    await api.patch(`/api/shapes/${s.id}`, { hidden: !s.hidden });
                    onChange();
                  }}
                >
                  {s.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button
                  className="btn-ghost"
                  onClick={() => void removeMapPart('shape', s, `The ${s.kind === 'route' ? 'route' : 'region'}${s.label ? ` “${s.label}”` : ''}`, reveals, onChange)}
                  aria-label={`Delete ${s.label || s.kind}`}
                >
                  <Trash2 size={13} />
                </button>
                {many && s.hidden && (
                  <div className="basis-full pl-5">
                    <CampaignChips reveals={reveals} kind="shape" refId={s.id} everyone={false} onChange={() => void reloadReveals()} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      <button
        className="btn-ghost text-xs text-danger"
        onClick={async () => {
          if (!(await askDelete({ name: `“${m.name}”`, goes: mapGoes(detail), button: 'Delete map' }))) return;
          await api.del(`/api/maps/${m.id}`);
          toastDeleted(`“${m.name}”`);
          onDeleted();
        }}
      >
        <Trash2 size={13} /> Delete map
      </button>
    </Card>
  );
}

function MarkerPanel({
  marker,
  map,
  maps,
  naming,
  onClose,
  onChange,
  onRemoved,
}: {
  marker: MarkerRow;
  map: MapRow;
  maps: MapRow[];
  /** Just put down: its name box is chosen, ready to type over. */
  naming: boolean;
  onClose: () => void;
  onChange: () => void;
  onRemoved: () => void;
}) {
  const { data } = useApi<{ entity: Entity }>(marker.entity_id ? `/api/entities/${encodeURIComponent(marker.entity_id)}` : null);
  const [label, setLabel] = useState(marker.label);
  const [err, setErr] = useState<string | null>(null);
  const nav = useNavigate();
  const recordTypes = useRecordTypes();
  const realms = useRealms();
  const world = useCampaignWorld();
  const { reloadIndex } = useAppState();
  const save = (p: Partial<MarkerRow>) =>
    api
      .patch(`/api/markers/${marker.id}`, p)
      .then(onChange)
      .catch((x: Error) => setErr(x.message));
  const debug = useDebug();
  const cleanerFor = useCleaners();
  const overview = data ? displaySections(data.entity.body, debug, cleanerFor(data.entity.pack_id)).find((s) => s.content && !s.secret) : null;
  const { data: reveals, reload: reloadReveals } = useMapReveals(marker.map_id);
  // A pin clicked on the map opens here, in sight (atlas-5); a pin just put down has its name chosen to type over (ownmap-5).
  const box = useRef<HTMLDivElement>(null);
  const nameBox = useRef<HTMLInputElement>(null);
  // In braces: a browser's scrollIntoView may give back a promise, which React would take for the effect's clean-up.
  useEffect(() => {
    box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);
  useEffect(() => {
    if (!naming) return;
    nameBox.current?.focus({ preventScroll: true });
    nameBox.current?.select();
  }, [naming]);
  /** "Make a record of it": a record called what the pin is called (or what was typed), for the GM only, and the pin joined to it. */
  const makeRecord = async (name: string) => {
    try {
      setErr(null);
      if (name.trim() && name.trim() !== marker.label) await api.patch(`/api/markers/${marker.id}`, { label: name.trim() });
      const e = await makePinRecord({ pinId: marker.id, name, category: marker.category, realm: map.realm_id, world, reg: recordTypes, realms: realms.list });
      await reloadIndex();
      toast(`${e.name} is one of your records now, for you only until you reveal it.`, 'ok');
      onChange();
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  // The maps this pin can open: this map's own local maps first, then the rest.
  const others = maps.filter((m) => m.id !== marker.map_id);
  const ownLocal = others.filter((m) => m.parent_map_id === marker.map_id);
  const rest = others.filter((m) => m.parent_map_id !== marker.map_id);
  return (
    <div ref={box} className="scroll-mt-3">
      <Card
        title="Pin"
        className="space-y-2 text-sm"
        actions={
          <button className="btn-ghost" onClick={onClose} aria-label="Close">
            <X size={14} />
          </button>
        }
      >
        {err && <ErrorBox error={err} />}
        {data && (
          <div>
            <Link to={`/e/${data.entity.id}`} className="text-lg font-display text-gold">
              {data.entity.name}
            </Link>
            <div className="flex gap-1 my-1">
              <TypeBadge type={data.entity.type} />
            </div>
            {overview && <Markdown text={overview.content.slice(0, 600)} className="prose-lore text-[14px]" />}
          </div>
        )}
        <Field label="Name on the map">
          <input
            ref={nameBox}
            className="input"
            value={label}
            data-testid="atlas-pin-name"
            onChange={(e) => setLabel(e.target.value)}
            onBlur={() => label !== marker.label && void save({ label })}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          />
        </Field>
        {!marker.entity_id && (
          <button className="btn w-full justify-center" onClick={() => void makeRecord(label)} title="A record called what this pin is called, for you only, joined to the pin">
            <BookPlus size={14} /> Make a record of it
          </button>
        )}
        <Field label="Linked record">
          <EntityPicker value={marker.entity_id} onChange={(id) => void save({ entity_id: id })} onCreate={(name) => void makeRecord(name)} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Category">
            <select className="input" value={marker.category} onChange={(e) => void save({ category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Layer">
            <input className="input" defaultValue={marker.layer} onBlur={(e) => e.target.value !== marker.layer && void save({ layer: e.target.value || 'Locations' })} />
          </Field>
        </div>
        <Field label="Local map (drill-down)">
          <select className="input" value={marker.child_map_id ?? ''} onChange={(e) => void save({ child_map_id: e.target.value ? Number(e.target.value) : null })}>
            <option value="">None</option>
            {ownLocal.length > 0 && (
              <optgroup label={`Local maps of ${map.name}`}>
                {ownLocal.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label={ownLocal.length ? 'Other maps' : 'Maps'}>
              {rest.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </optgroup>
          </select>
        </Field>
        <div className="flex flex-wrap gap-2">
          {marker.child_map_id && (
            <button className="btn-primary" onClick={() => nav(`/atlas/${marker.child_map_id}`)}>
              <ArrowUpLeft size={14} /> Open local map
            </button>
          )}
          <button className="btn" aria-pressed={!marker.hidden} onClick={() => void save({ hidden: !marker.hidden })}>
            {marker.hidden ? <EyeOff size={14} /> : <Eye size={14} />} {shownWords(marker.hidden, reveals, 'marker', marker.id)}
          </button>
          <CampaignChips reveals={reveals} kind="marker" refId={marker.id} everyone={!marker.hidden} onChange={() => void reloadReveals()} />
          <button
            className="btn-danger"
            onClick={async () => {
              // At once, with Undo on the notice (ownmap-12).
              const called = marker.label || marker.entity_name;
              await removeMapPart('marker', marker, called ? `${called}’s pin` : 'The pin', reveals, onChange);
              onRemoved();
            }}
          >
            <Trash2 size={14} /> Remove
          </button>
        </div>
      </Card>
    </div>
  );
}

interface UnplacedRow {
  id: string;
  name: string;
  type: string;
  placement: string[];
  /** The other maps it is pinned on. */
  elsewhere: string[];
}

/** Places with no pin on this map (ownmap-9): of its linked record or its realm first, those on another map named with it. */
function Unplaced({ scope, mapId, realm, onPlace }: { scope: string | null; mapId: number; realm: string | null; onPlace: (id: string, label: string) => void }) {
  const [all, setAll] = useState(!scope && !realm);
  const { data } = useApi<UnplacedRow[]>(`/api/maps/unplaced${qs({ map_id: mapId, scope: all ? undefined : (scope ?? undefined), realm: all || scope ? undefined : (realm ?? undefined) })}`);
  const [q, setQ] = useState('');
  const rows = useMemo(() => (data ?? []).filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase())), [data, q]);
  return (
    <Card title={`Unplaced locations (${data?.length ?? '…'})`} className="text-sm">
      <p className="text-xs text-dim mb-2">Places with no pin on this map, and where each is described to be, to help you place it.</p>
      {(scope || realm) && (
        <Check className="flex mb-1" checked={all} onChange={setAll}>
          Show all realms
        </Check>
      )}
      <input className="input mb-2" placeholder="Filter…" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="max-h-[45vh] overflow-auto space-y-1.5">
        {rows.map((r) => (
          <li key={r.id} className="border-b border-line/40 pb-1">
            <div className="flex items-center gap-1">
              <EntityLink id={r.id}>{r.name}</EntityLink>
              <button className="btn-ghost ml-auto text-xs" onClick={() => onPlace(r.id, r.name)}>
                <MapPin size={12} /> Place
              </button>
            </div>
            {r.elsewhere.length > 0 && <div className="text-[11px] text-dim">on {r.elsewhere.join(', ')}</div>}
            {r.placement.map((p, i) => (
              <div key={i} className="text-[11px] text-dim">
                {p}
              </div>
            ))}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function NewMapModal({ maps, onClose, onCreated }: { maps: MapRow[]; onClose: () => void; onCreated: (id: number, joined: Joined) => void }) {
  const realms = useRealms();
  // The realm starts as the active campaign's world, so its places are the ones offered to pin (ownmap-9).
  const campaignWorld = useCampaignWorld();
  // A new map is filed under no other until the GM says it is a part of one (atlas-15).
  const [form, setForm] = useState({ name: '', kind: 'image', parent_map_id: null as number | null, entity_id: null as string | null, realm_id: undefined as string | null | undefined });
  const [miles, setMiles] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const world = campaignWorld && realms.list.some((r) => r.id === campaignWorld) ? campaignWorld : null;
  const realm = form.realm_id === undefined ? world : form.realm_id;
  return (
    <Modal title="New map" onClose={onClose} dirty={!!(form.name.trim() || file || miles.trim())} discardWhat="the new map">
      <div className="space-y-3">
        <p className="text-sm text-dim">
          No picture yet?{' '}
          <Link to="/atlas/world-map" className="text-arcane hover:underline">
            Draw a world map
          </Link>
        </p>
        {err && <ErrorBox error={err} />}
        <Field label="Name">
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Kind">
          <select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
            <option value="image">A picture of a map</option>
            <option value="abstract">A blank sheet for a diagram (pins and lines, no picture)</option>
          </select>
        </Field>
        <Field label="Part of (a larger map)">
          <select className="input" value={form.parent_map_id ?? ''} onChange={(e) => setForm({ ...form, parent_map_id: e.target.value ? Number(e.target.value) : null })}>
            <option value="">None (top level)</option>
            {mapTree(maps).map(({ map: m, depth }) => (
              <option key={m.id} value={m.id}>
                {'  '.repeat(depth)}
                {m.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Linked record (continent, region, settlement…)" hint={form.parent_map_id ? 'Its pin on the larger map will open this map.' : undefined}>
          <EntityPicker value={form.entity_id} onChange={(id) => setForm({ ...form, entity_id: id })} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Realm">
            <select className="input" value={realm ?? ''} onChange={(e) => setForm({ ...form, realm_id: e.target.value || null })}>
              <option value="">None</option>
              {realms.list
                .filter((r) => !r.archived)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Miles across (optional)">
            <input className="input num" type="number" min={1} value={miles} placeholder="miles" onChange={(e) => setMiles(e.target.value)} aria-describedby="new-map-miles" />
          </Field>
        </div>
        <p id="new-map-miles" className="text-xs text-dim -mt-2">
          From the left edge to the right. Distances, the ruler and travel times use it; you can set it later.
        </p>
        {form.kind === 'image' && (
          <Field label="Picture (PNG, JPEG, WEBP, GIF)">
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </Field>
        )}
        <div className="flex justify-end">
          <button
            className="btn-primary"
            disabled={!form.name.trim()}
            onClick={async () => {
              try {
                const m = await api.post<MapRow & { joined?: Joined }>('/api/maps', { ...form, realm_id: realm, scale_miles: milesOf(miles) });
                if (file) await api.upload(`/api/maps/${m.id}/image`, 'image', file);
                onCreated(m.id, m.joined ?? null);
              } catch (x) {
                setErr((x as Error).message);
              }
            }}
          >
            Create map
          </button>
        </div>
      </div>
    </Modal>
  );
}
