import { useRealms } from '../components/realms';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import L from 'leaflet';
import { ImageOverlay, MapContainer, Marker, Polygon, Polyline, Rectangle, Tooltip, useMapEvents, useMap } from 'react-leaflet';
import { Eye, EyeOff, Layers, Plus, Trash2, Upload, MapPin, Spline, Hexagon, X, ArrowUpLeft, Maximize2, PenLine, Grid3x3, ImagePlus } from 'lucide-react';
import { mapTree, rememberMap } from '../lib/atlasMaps';
import { useStartMap } from '../components/map/useStartMap';
import { api, qs, useApi } from '../lib/api';
import { CampaignChips, useMapReveals } from '../components/MapReveals';
import { useAppState } from '../lib/store';
import { Card, Check, Empty, EntityLink, ErrorBox, Field, Loading, LoadProblem, Modal, PageHeader, Toggle, TypeBadge, ask, toast } from '../components/ui';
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
  const [selected, setSelected] = useState<MarkerRow | null>(null);
  const [mode, setMode] = useState<Mode>({ kind: 'view' });
  const [hiddenLayers, setHiddenLayers] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const { reloadIndex } = useAppState();
  useEffect(() => {
    setSelected(null);
    setMode({ kind: 'view' });
  }, [current]);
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
        await api.post('/api/markers', { map_id: data.map.id, entity_id: mode.entityId, label: mode.label, x, y, layer: 'Locations', category: 'location', hidden: true });
        setMode({ kind: 'view' });
        void reload();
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
                        onClick={() => setMode({ kind: 'place', entityId: null, label: 'Label' })}
                        title="Put a label on the map that is not one of your records"
                      >
                        <MapPin size={14} /> Label
                      </button>
                    </span>
                  </div>
                  {mode.kind !== 'view' && (
                    <div className="absolute z-1000 top-14 left-1/2 -translate-x-1/2 panel elev-2 px-3 py-2 text-sm flex items-center gap-2">
                      {mode.kind === 'place' ? `Click the map to place ${mode.label}` : `Click to add points (${mode.points.length})`}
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
                maps={mapList}
                onClose={() => setSelected(null)}
                onChange={async () => {
                  await reload();
                  setSelected(null);
                }}
              />
            )}
            {data && (
              <Unplaced
                scope={data.map.entity_id}
                onPlace={(id, label) => {
                  setMode({ kind: 'place', entityId: id, label });
                  mapCard.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                  toast(`Click the map to place ${label}.`);
                }}
                key={data.markers.length}
              />
            )}
            {data && (
              <MapSettings
                detail={data}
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
                onDeleteShape={async (id) => {
                  await api.del(`/api/shapes/${id}`);
                  void reload();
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
          onCreated={(id) => {
            setCreating(false);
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
              draggable
              eventHandlers={{
                click: () => onSelect(m),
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
        className="btn-primary"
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

function MapSettings({
  detail,
  hiddenLayers,
  setHiddenLayers,
  onChange,
  onDeleted,
  onDeleteShape,
}: {
  detail: Detail;
  hiddenLayers: string[];
  setHiddenLayers: (l: string[]) => void;
  onChange: () => void;
  onDeleted: () => void;
  onDeleteShape: (id: number) => void;
}) {
  const realms = useRealms();
  const m = detail.map;
  const layers = [...new Set([...m.layers, ...detail.markers.map((x) => x.layer), ...detail.shapes.map((s) => s.layer)])];
  const [err, setErr] = useState<string | null>(null);
  const { data: reveals, reload: reloadReveals } = useMapReveals(m.id);
  const many = (reveals?.choices.length ?? 0) >= 2;
  return (
    <Card className="space-y-3 text-sm">
      {err && <ErrorBox error={err} />}
      <label className="btn w-full justify-center cursor-pointer">
        <Upload size={14} /> {m.image_file ? 'Replace image' : 'Upload map image'}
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
      <Toggle
        checked={m.player_visible}
        onChange={async (v) => {
          await api.patch(`/api/maps/${m.id}`, { player_visible: v });
          onChange();
        }}
      >
        {many ? 'Visible to everyone in player view' : 'Visible in player view'}
      </Toggle>
      <CampaignChips reveals={reveals} kind="map" refId={m.id} everyone={m.player_visible} onChange={() => void reloadReveals()} />
      <Field label="Realm" hint="The world, continent or plane it shows.">
        <select
          className="input"
          value={m.realm_id ?? ''}
          onChange={async (e) => {
            await api.patch(`/api/maps/${m.id}`, { realm_id: e.target.value || null });
            onChange();
          }}
        >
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
                  title={s.hidden ? (many ? 'Show to everyone' : 'Show to players') : many ? 'Hide from everyone' : 'Hide from players'}
                  onClick={async () => {
                    await api.patch(`/api/shapes/${s.id}`, { hidden: !s.hidden });
                    onChange();
                  }}
                >
                  {s.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button className="btn-ghost" onClick={() => onDeleteShape(s.id)} aria-label="Delete shape">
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
          if (!(await ask({ body: `Delete map "${m.name}" and its markers? Encyclopedia records are not affected.`, danger: true, confirmLabel: 'Delete' }))) return;
          await api.del(`/api/maps/${m.id}`);
          onDeleted();
        }}
      >
        <Trash2 size={13} /> Delete map
      </button>
    </Card>
  );
}

function MarkerPanel({ marker, maps, onClose, onChange }: { marker: MarkerRow; maps: MapRow[]; onClose: () => void; onChange: () => void }) {
  const { data } = useApi<{ entity: Entity }>(marker.entity_id ? `/api/entities/${encodeURIComponent(marker.entity_id)}` : null);
  const [label, setLabel] = useState(marker.label);
  const nav = useNavigate();
  const save = (p: Partial<MarkerRow>) => api.patch(`/api/markers/${marker.id}`, p).then(onChange);
  const debug = useDebug();
  const cleanerFor = useCleaners();
  const overview = data ? displaySections(data.entity.body, debug, cleanerFor(data.entity.pack_id)).find((s) => s.content && !s.secret) : null;
  const { data: reveals, reload: reloadReveals } = useMapReveals(marker.map_id);
  const many = (reveals?.choices.length ?? 0) >= 2;
  // A pin clicked on the map opens here, in sight (atlas-5).
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), []);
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
        <Field label="Label">
          <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} onBlur={() => label !== marker.label && save({ label })} />
        </Field>
        <Field label="Linked record">
          <EntityPicker value={marker.entity_id} onChange={(id) => save({ entity_id: id })} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Category">
            <select className="input" value={marker.category} onChange={(e) => save({ category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Layer">
            <input className="input" defaultValue={marker.layer} onBlur={(e) => e.target.value !== marker.layer && save({ layer: e.target.value || 'Locations' })} />
          </Field>
        </div>
        <Field label="Local map (drill-down)">
          <select className="input" value={marker.child_map_id ?? ''} onChange={(e) => save({ child_map_id: e.target.value ? Number(e.target.value) : null })}>
            <option value="">None</option>
            {maps
              .filter((m) => m.id !== marker.map_id)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        </Field>
        <div className="flex flex-wrap gap-2">
          {marker.child_map_id && (
            <button className="btn-primary" onClick={() => nav(`/atlas/${marker.child_map_id}`)}>
              <ArrowUpLeft size={14} /> Open local map
            </button>
          )}
          <button className="btn" onClick={() => save({ hidden: !marker.hidden })}>
            {marker.hidden ? (
              <>
                <EyeOff size={14} /> {many ? 'Not shown to everyone' : 'GM only'}
              </>
            ) : (
              <>
                <Eye size={14} /> {many ? 'Visible to everyone' : 'Visible to players'}
              </>
            )}
          </button>
          <CampaignChips reveals={reveals} kind="marker" refId={marker.id} everyone={!marker.hidden} onChange={() => void reloadReveals()} />
          <button
            className="btn-danger"
            onClick={async () => {
              await api.del(`/api/markers/${marker.id}`);
              onChange();
            }}
          >
            <Trash2 size={14} /> Remove
          </button>
        </div>
      </Card>
    </div>
  );
}

function Unplaced({ scope, onPlace }: { scope: string | null; onPlace: (id: string, label: string) => void }) {
  const [all, setAll] = useState(!scope);
  const { data } = useApi<{ id: string; name: string; type: string; placement: string[] }[]>(`/api/maps/unplaced${qs({ scope: all ? undefined : scope })}`);
  const [q, setQ] = useState('');
  const rows = useMemo(() => (data ?? []).filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase())), [data, q]);
  return (
    <Card title={`Unplaced locations (${data?.length ?? '…'})`} className="text-sm">
      <p className="text-xs text-dim mb-2">Where each place is described to be, to help you place it.</p>
      {scope && (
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

function NewMapModal({ maps, onClose, onCreated }: { maps: MapRow[]; onClose: () => void; onCreated: (id: number) => void }) {
  // A new map is filed under no other until the GM says it is a part of one (atlas-15).
  const [form, setForm] = useState({ name: '', kind: 'image', parent_map_id: null as number | null, entity_id: null as string | null });
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Modal title="New map" onClose={onClose}>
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
            <option value="image">Geographic map (image)</option>
            <option value="abstract">Abstract diagram (e.g. Ethereal Realm)</option>
          </select>
        </Field>
        <Field label="Part of (a larger map)">
          <select className="input" value={form.parent_map_id ?? ''} onChange={(e) => setForm({ ...form, parent_map_id: e.target.value ? Number(e.target.value) : null })}>
            <option value="">None (top level)</option>
            {mapTree(maps).map(({ map: m, depth }) => (
              <option key={m.id} value={m.id}>
                {'\u00a0\u00a0'.repeat(depth)}
                {m.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Linked record (continent, region, settlement…)">
          <EntityPicker value={form.entity_id} onChange={(id) => setForm({ ...form, entity_id: id })} />
        </Field>
        {form.kind === 'image' && (
          <Field label="Image (PNG, JPEG, WEBP, GIF)">
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </Field>
        )}
        <div className="flex justify-end">
          <button
            className="btn-primary"
            disabled={!form.name.trim()}
            onClick={async () => {
              try {
                const m = await api.post<MapRow>('/api/maps', form);
                if (file) await api.upload(`/api/maps/${m.id}/image`, 'image', file);
                onCreated(m.id);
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
