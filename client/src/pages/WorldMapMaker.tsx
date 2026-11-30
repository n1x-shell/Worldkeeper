/**
 * A world map, drawn (1.1.0): choose the shape of the world and how much of it is sea, heights and woods, and the app
 * draws a sheet in the manner of an old engraving. Draw another until it suits; take it away as a picture, or make it a
 * map in the Atlas.
 *
 * Named from the world (1.1.1): each land, realm, city and sea can be called what the GM calls it, and be one of their
 * records; a world's records can be put on the map in one go. A map made into an Atlas map is kept with its choices,
 * so it can be opened here again and drawn again, and each part that is a record has a pin there that opens it.
 *
 * Changed by hand (1.1.2): cities and lettering moved, land and heights and woods and realms painted, a town added or
 * taken away, with the tools over the sheet. From the first change, nothing moves that the GM did not move.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Download, Map as MapIcon, RefreshCw, RotateCcw, Wand2 } from 'lucide-react';
import {
  AMOUNTS,
  LAYOUTS,
  LAYOUT_LABELS,
  MOST_REALMS,
  MOST_TOWNS,
  NAME_LENGTH,
  NEW_WORLD,
  NO_LINKS,
  NO_NAMES,
  LANDMARKS,
  LANDMARK_LABELS,
  LANDMARK_SIZES,
  MOST_LANDMARKS,
  addLandmark,
  addTown,
  changeLandmark,
  removeLandmark,
  sizeLandmarks,
  drawWorld,
  fillNames,
  fromChoices,
  makeWorld,
  moveLabel,
  moveTown,
  onLand,
  paint,
  removeTown,
  roomFor,
  soundChanges,
  type Amount,
  type KeptWorld,
  type LandmarkKind,
  type LandmarkSize,
  type Layout,
  type WorldDrawOptions,
  type WorldLinks,
  type WorldNames,
  type WorldRecords,
  type WorldSettings,
} from '@shared/world/index';
import { api } from '../lib/api';
import { useAppState } from '../lib/store';
import { toPng } from '../lib/planPicture';
import { saveFile } from '../lib/saveFile';
import { EntityPicker } from '../components/EntityPicker';
import { WorldHandOverlay, WorldHandTools, type BrushSize, type HandTool } from '../components/WorldHand';
import { Card, Check, Field, PageHeader } from '../components/ui';

const KEY = 'wk.world.map';
const WIDTHS = [2000, 3000, 4000] as const;
const AMOUNT_WORDS: Record<'sea' | 'mountains' | 'woods', Record<Amount, string>> = {
  sea: { few: 'Little', some: 'Some', many: 'Much' },
  mountains: { few: 'Few', some: 'Some', many: 'Many' },
  woods: { few: 'Few', some: 'Some', many: 'Many' },
};
const FRESH: KeptWorld = { settings: NEW_WORLD, title: 'The World', borders: true, roads: true, links: NO_LINKS };
type Part = 'lands' | 'realms' | 'towns';

/** What was being drawn last time on this device, if it still makes sense. */
function remembered(): KeptWorld {
  try {
    const k = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<KeptWorld>;
    const s = (k.settings ?? {}) as Partial<WorldSettings>;
    const amount = (v: unknown, or: Amount) => (AMOUNTS.includes(v as Amount) ? (v as Amount) : or);
    const whole = (v: unknown, low: number, high: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(low, Math.min(high, Math.round(v))) : or);
    const texts = (v: unknown, most: number) => (Array.isArray(v) ? v.slice(0, most).map((x) => (typeof x === 'string' ? x.slice(0, NAME_LENGTH) : '')) : []);
    const ids = (v: unknown, most: number) => (Array.isArray(v) ? v.slice(0, most).map((x) => (typeof x === 'string' && x.length <= 60 ? x : null)) : []);
    const names = (s.names ?? {}) as Partial<WorldNames>;
    const links = (k.links ?? {}) as Partial<WorldLinks>;
    // Changed by hand, it has the cities that were put on it, however many the choices said.
    const changes = soundChanges(s.changes);
    const chief = changes?.towns.filter((t) => t.capital).length ?? 0;
    return {
      settings: {
        seed: whole(s.seed, 1, 2147483647, NEW_WORLD.seed),
        layout: LAYOUTS.includes(s.layout as Layout) ? (s.layout as Layout) : NEW_WORLD.layout,
        sea: amount(s.sea, NEW_WORLD.sea),
        mountains: amount(s.mountains, NEW_WORLD.mountains),
        woods: amount(s.woods, NEW_WORLD.woods),
        realms: changes ? chief : whole(s.realms, 1, MOST_REALMS, NEW_WORLD.realms),
        towns: changes ? changes.towns.length - chief : whole(s.towns, 0, MOST_TOWNS, NEW_WORLD.towns),
        names: {
          lands: texts(names.lands, 3),
          realms: texts(names.realms, MOST_REALMS),
          towns: texts(names.towns, MOST_REALMS + MOST_TOWNS),
          sea: typeof names.sea === 'string' ? names.sea.slice(0, NAME_LENGTH) : '',
        },
        ...(changes ? { changes } : {}),
      },
      title: typeof k.title === 'string' ? k.title.slice(0, 40) : FRESH.title,
      borders: k.borders !== false,
      roads: k.roads !== false,
      links: {
        lands: ids(links.lands, 3),
        realms: ids(links.realms, MOST_REALMS),
        towns: ids(links.towns, MOST_REALMS + MOST_TOWNS),
        sea: typeof links.sea === 'string' ? links.sea : null,
        ...(changes?.landmarks ? { landmarks: ids(links.landmarks, MOST_LANDMARKS) } : {}),
      },
    };
  } catch {
    return FRESH;
  }
}

export function WorldMapMaker() {
  const navigate = useNavigate();
  const { index, realms, recordTypes } = useAppState();
  const [params, setParams] = useSearchParams();
  const mapId = /^\d+$/.test(params.get('map') ?? '') ? Number(params.get('map')) : null;
  const [kept, setKept] = useState<KeptWorld>(() => (mapId == null ? remembered() : FRESH));
  const [loaded, setLoaded] = useState(mapId == null);
  const [px, setPx] = useState<number>(2000);
  const { settings, title, borders, roads, links } = kept;
  const names = settings.names ?? NO_NAMES;
  const set = (more: Partial<WorldSettings>) => setKept((k) => ({ ...k, settings: { ...k.settings, ...more } }));
  const [fonts, setFonts] = useState<WorldDrawOptions['fonts']>();
  const [busy, setBusy] = useState('');
  const [said, setSaid] = useState('');
  const [made, setMade] = useState<{ id: number; name: string; pins: number; again: boolean } | null>(null);
  const [scope, setScope] = useState('');
  // ---- Changing it by hand: the tool in hand, and what was done, to take back ---------------------------------------------
  // An address can ask for the page with the Move tool in hand (the checks of the page use it).
  const [tool, setTool] = useState<HandTool>(() => (params.get('tool') === 'move' ? 'move' : 'none'));
  const [size, setSize] = useState<BrushSize>('medium');
  const [brushRealm, setBrushRealm] = useState(0);
  const [past, setPast] = useState<KeptWorld[]>([]);
  const [future, setFuture] = useState<KeptWorld[]>([]);
  const changedByHand = !!settings.changes;
  const hand = (next: KeptWorld | null) => {
    if (!next) return;
    setPast((p) => [...p.slice(-29), kept]);
    setFuture([]);
    setKept(next);
    setSaid('');
    // What was said of the Atlas map was said of the map before this change.
    setMade(null);
  };
  const undo = () => {
    setPast(past.slice(0, -1));
    setFuture([kept, ...future]);
    setKept(past[past.length - 1]);
  };
  const redo = () => {
    setPast([...past, kept]);
    setFuture(future.slice(1));
    setKept(future[0]);
  };
  const withSettings = (next: WorldSettings | null): KeptWorld | null => (next ? { ...kept, settings: next } : null);
  const takeAway = (i: number) => {
    const next = removeTown(settings, i);
    if (!next) return setSaid('A region’s chief city stays on the map. Move it instead.');
    // Its name went with it; so does the record it was.
    hand({ ...kept, settings: next, links: { ...links, towns: links.towns.filter((_, k) => k !== i) } });
  };
  // ---- Landmarks: put down with the tool or from the list, named and made records under Names ------------------------------
  const [mark, setMark] = useState<LandmarkKind>('tree');
  const [markSize, setMarkSize] = useState<LandmarkSize>('medium');
  const SIZE_NAMES: Record<LandmarkSize, string> = { small: 'Small', medium: 'Medium', large: 'Large' };
  const marks = settings.changes?.landmarks ?? [];
  const markLinks = links.landmarks ?? [];
  const putMark = (x: number, y: number) => {
    const next = addLandmark(settings, mark, x, y, '', markSize);
    if (!next) return setSaid(`A sheet takes ${MOST_LANDMARKS} landmarks, and this one has them.`);
    hand(withSettings(next));
  };
  const takeMark = (i: number) => hand({ ...kept, settings: removeLandmark(settings, i), links: { ...links, landmarks: markLinks.filter((_, k) => k !== i) } });
  /** A landmark's name or kind changed as it is typed: not one of the changes Undo counts. */
  const setMarkAs = (i: number, change: { name?: string; kind?: LandmarkKind; size?: LandmarkSize }) => setKept((k) => ({ ...k, settings: changeLandmark(k.settings, i, change) }));
  const setMarkLink = (i: number, id: string | null) => {
    const record = id ? index.get(id) : null;
    setKept((k) => {
      const list = [...(k.links.landmarks ?? [])];
      while (list.length <= i) list.push(null);
      list[i] = id;
      return { ...k, links: { ...k.links, landmarks: list }, settings: record ? changeLandmark(k.settings, i, { name: record.name }) : k.settings };
    });
  };
  const putDown = (x: number, y: number) => {
    if (!onLand(map, x, y)) return setSaid('That is the sea. Put the town on land, or paint land there first.');
    const next = addTown(settings, x, y, '');
    if (!next) return setSaid(`A sheet takes ${MOST_TOWNS} lesser towns, and this one has them.`);
    hand(withSettings(next));
  };

  // A map opened from the Atlas is the one kept there; otherwise the page picks up where it was left on this device.
  useEffect(() => {
    if (mapId == null) return;
    let live = true;
    api
      .get<{ kept: KeptWorld | null }>(`/api/maps/${mapId}/world`)
      .then((r) => {
        if (!live) return;
        if (r.kept) setKept(r.kept);
        else setSaid('That map was not drawn here, so there is nothing of it to change. This is a new one.');
        if (!r.kept) setParams({}, { replace: true });
        setLoaded(true);
      })
      .catch((e: Error) => {
        if (!live) return;
        setSaid(e.message);
        setParams({}, { replace: true });
        setLoaded(true);
      });
    return () => {
      live = false;
    };
    // Only when the map asked for changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapId]);
  useEffect(() => {
    if (mapId != null || !loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(kept));
    } catch {
      /* not remembered on this device */
    }
  }, [kept, mapId, loaded]);
  useEffect(() => {
    let live = true;
    void import('../lib/worldFonts').then((m) => live && setFonts(m.WORLD_FONTS)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const map = useMemo(() => makeWorld(settings), [settings]);
  // The same map with none of the GM's names: what each part would be called if left alone.
  const bare = useMemo(
    () => makeWorld({ ...settings, names: undefined }),
    // Names move nothing, so only the choices matter here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.seed, settings.layout, settings.sea, settings.mountains, settings.woods, settings.realms, settings.towns, settings.changes],
  );
  const drawing = useMemo(() => drawWorld(map, { title, borders, roads, px, fonts }), [map, title, borders, roads, px, fonts]);
  // Shown from a file of its own in the browser's keeping: a sheet is a couple of megabytes, too long for an address.
  const [src, setSrc] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(new Blob([drawing.svg], { type: 'image/svg+xml' }));
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [drawing]);

  // ---- The parts of the map, each with the name it has and the name it would have ---------------------------------------
  const madeUp = (kind: 'land' | 'realm' | 'sea', slot: number) =>
    bare.labels
      .find((l) => l.kind === kind && l.slot === slot)
      ?.lines.join(' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase()) ?? '';
  const parts: Record<Part, { title: string; rows: { made: string; hint?: string }[] }> = {
    lands: { title: 'Lands', rows: map.labels.filter((l) => l.kind === 'land').map((l) => ({ made: madeUp('land', l.slot) })) },
    realms: { title: 'Regions', rows: bare.towns.filter((t) => t.capital).map((_, k) => ({ made: madeUp('realm', k) })) },
    towns: { title: 'Cities and towns', rows: bare.towns.map((t) => ({ made: t.name, hint: t.capital ? 'Chief city' : undefined })) },
  };
  const hasSea = map.labels.some((l) => l.kind === 'sea');
  const setName = (part: Part, i: number, text: string) =>
    setKept((k) => {
      const list = [...(k.settings.names ?? NO_NAMES)[part]];
      while (list.length <= i) list.push('');
      list[i] = text.slice(0, NAME_LENGTH);
      return { ...k, settings: { ...k.settings, names: { ...(k.settings.names ?? NO_NAMES), [part]: list } } };
    });
  const setLink = (part: Part, i: number, id: string | null) => {
    setKept((k) => {
      const list = [...k.links[part]];
      while (list.length <= i) list.push(null);
      list[i] = id;
      return { ...k, links: { ...k.links, [part]: list } };
    });
    // A part that becomes a record takes the record's name.
    const record = id ? index.get(id) : null;
    if (record) setName(part, i, record.name);
  };
  const linked = [...links.lands, ...links.realms, ...links.towns, links.sea, ...(links.landmarks ?? [])].filter(Boolean).length;

  // ---- A world's records, to put on the map ------------------------------------------------------------------------------
  const places = realms.filter((r) => !r.archived);
  const chosen = scope || places.find((r) => r.kind === 'world')?.id || places[0]?.id || '';
  const recordsOf = (root: string): WorldRecords => {
    const within = new Set([root]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const r of places)
        if (r.parent_id && within.has(r.parent_id) && !within.has(r.id)) {
          within.add(r.id);
          grew = true;
        }
    }
    const traits = new Map(recordTypes.map((t) => [t.key, t.traits]));
    const here = [...index.values()].filter((e) => !e.archived && !e.redirect_to && within.has(e.realm)).sort((a, b) => a.name.localeCompare(b.name));
    const regions = here.filter((e) => traits.get(e.type)?.regionLike && !traits.get(e.type)?.intro);
    const settled = recordTypes.some((t) => t.key === 'settlement');
    const cities = here.filter((e) => (settled ? e.type === 'settlement' : traits.get(e.type)?.place && !traits.get(e.type)?.regionLike));
    // Its lands are the continents in it; a continent on its own is its one land.
    const continents = places.filter((r) => r.kind === 'continent' && (r.id === root || within.has(r.id)));
    // The land a record is in: its own realm if that is one of the lands, or the nearest land above it.
    const landOf = (realm: string) => {
      for (let at: string | null | undefined = realm, steps = 0; at && steps < 12; steps++) {
        if (continents.some((c) => c.id === at)) return at;
        at = places.find((r) => r.id === at)?.parent_id;
      }
      return undefined;
    };
    return {
      lands: continents.map((r) => ({ id: r.intro_id && index.has(r.intro_id) ? r.intro_id : '', name: r.name, key: r.id })),
      realms: regions.map((e) => ({ id: e.id, name: e.name, under: landOf(e.realm) })),
      towns: cities.map((e) => ({ id: e.id, name: e.name, under: e.parent_id, land: landOf(e.realm) })),
    };
  };
  const realmNames = map.towns.filter((t) => t.capital).map((_, k) => names.realms[k]?.trim() || madeUp('realm', k) || `Region ${k + 1}`);
  const fill = () => {
    const records = recordsOf(chosen);
    if (!records.realms.length && !records.towns.length && !records.lands.length) {
      setSaid('That world has no regions or settlements on record yet.');
      return;
    }
    // As many realms and towns as it has, within what a sheet takes; then each record to its part.
    const room = roomFor(records);
    const base: WorldSettings = { ...settings, ...room, names: undefined };
    const given = fillNames(makeWorld(base), records);
    setKept((k) => ({ ...k, settings: { ...base, names: { ...given.names, sea: (k.settings.names ?? NO_NAMES).sea } }, links: { ...given.links, sea: k.links.sea } }));
    const used = [...given.links.lands, ...given.links.realms, ...given.links.towns].filter(Boolean).length;
    const over = records.realms.length - room.realms + Math.max(0, records.towns.length - room.realms - room.towns);
    setSaid(`${used} records put on the map.${over > 0 ? ` ${over} more would not fit on one sheet.` : ''} Change any of them under Names.`);
  };

  const file = (title.trim() || 'World map').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  const run = async (what: string, fn: () => Promise<void>) => {
    setBusy(what);
    setSaid('');
    try {
      await fn();
    } catch (e) {
      setSaid((e as Error).message);
    } finally {
      setBusy('');
    }
  };
  const keep = () =>
    run('atlas', async () => {
      const form = new FormData();
      form.append('world', JSON.stringify(kept));
      if (mapId != null) form.append('map', String(mapId));
      form.append('image', new File([await toPng(drawing.svg, drawing.width, drawing.height)], `${file}.png`, { type: 'image/png' }));
      const r = await api.post<{ map: { id: number; name: string }; updated: boolean; pins: number }>('/api/world-maps', form);
      setMade({ ...r.map, pins: r.pins, again: r.updated });
      // From now on this page is that map: keeping it again draws it again.
      if (mapId == null) setParams({ map: String(r.map.id) }, { replace: true });
    });
  const count = (label: string, value: number, low: number, high: number, change: (n: number) => void, hint?: string) => (
    <Field label={label} hint={hint}>
      <input
        className="input w-24"
        type="number"
        min={low}
        max={high}
        value={value}
        disabled={changedByHand}
        onChange={(e) => change(Math.max(low, Math.min(high, Math.round(Number(e.target.value)) || low)))}
      />
    </Field>
  );
  const amount = (label: string, which: 'sea' | 'mountains' | 'woods') => (
    <Field label={label}>
      <select className="input" value={settings[which]} disabled={changedByHand} onChange={(e) => set({ [which]: e.target.value as Amount })}>
        {AMOUNTS.map((a) => (
          <option key={a} value={a}>
            {AMOUNT_WORDS[which][a]}
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <div className="space-y-3">
      <PageHeader
        title={mapId != null ? 'Change a world map' : 'Draw a world map'}
        subtitle="A sheet in the manner of an old engraving, made from a few choices. Call its parts what you call them, or make them your records; then make it a map in the Atlas, where each record has its pin."
        actions={
          <Link className="btn" to={mapId != null ? `/atlas/${mapId}` : '/atlas'}>
            <MapIcon size={14} /> {mapId != null ? 'Back to the map' : 'The Atlas'}
          </Link>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card title="The world">
            <div className="space-y-3">
              <Field label="Its title" hint="Written in the frame at the top. Leave it empty for none.">
                <input className="input" value={title} maxLength={40} onChange={(e) => setKept((k) => ({ ...k, title: e.target.value }))} />
              </Field>
              <Field label="The shape of it" hint={LAYOUT_LABELS[settings.layout].hint}>
                <select className="input" value={settings.layout} disabled={changedByHand} onChange={(e) => set({ layout: e.target.value as Layout })}>
                  {LAYOUTS.map((l) => (
                    <option key={l} value={l}>
                      {LAYOUT_LABELS[l].label}
                    </option>
                  ))}
                </select>
              </Field>
              {amount('Sea', 'sea')}
              {amount('Mountains', 'mountains')}
              {amount('Woods', 'woods')}
              <div className="flex flex-wrap gap-3">
                {count('Regions', settings.realms, 1, MOST_REALMS, (n) => set({ realms: n }), 'Each with its chief city.')}
                {count('Lesser towns', settings.towns, 0, MOST_TOWNS, (n) => set({ towns: n }))}
              </div>
              <div className="flex flex-wrap items-end gap-2 border-t border-line pt-3">
                <button type="button" className="btn-primary" disabled={changedByHand} onClick={() => set({ seed: 1 + Math.floor(Math.random() * 2147483646) })} data-testid="world-another">
                  <RefreshCw size={14} /> Draw another
                </button>
                {count('Map number', settings.seed, 1, 2147483647, (seed) => set({ seed }), 'The same number and choices always give the same map.')}
              </div>
              {changedByHand && (
                <div className="space-y-2 rounded-sm border border-line bg-raised/30 p-3" data-testid="world-by-hand">
                  <p className="text-xs text-dim">This map is changed by hand, so these choices are held as they were: changing them would move the land under what you have placed.</p>
                  <button type="button" className="btn" onClick={() => hand(withSettings(fromChoices(settings)))} data-testid="world-hand-reset">
                    <RotateCcw size={14} /> Start again from the choices
                  </button>
                  <p className="text-xs text-dim">That gives up what was moved and painted. The names stay, and Undo brings it back.</p>
                </div>
              )}
              {linked > 0 && !changedByHand && <p className="text-xs text-dim">Drawing another moves the land under the names: a part keeps its number, so check each is where you want it.</p>}
            </div>
          </Card>

          <Card title="Names" aside={linked ? `${linked} are records` : 'Made up, until you say'}>
            <div className="space-y-3" data-testid="world-names">
              {places.length > 0 && (
                <div className="space-y-2 rounded-sm border border-line bg-raised/30 p-3">
                  <Field
                    label="Name it from the records of"
                    hint="Its continents become the lands, its regions the regions of the map, its settlements the cities: each city in the region it is kept under, where there is room."
                  >
                    <select className="input" value={chosen} onChange={(e) => setScope(e.target.value)}>
                      {places.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <button
                    type="button"
                    className="btn"
                    disabled={changedByHand}
                    title={changedByHand ? 'Start again from the choices first: this makes the map anew.' : undefined}
                    onClick={fill}
                    data-testid="world-fill"
                  >
                    <Wand2 size={14} /> Put its records on the map
                  </button>
                </div>
              )}
              {(Object.keys(parts) as Part[]).map((part) =>
                parts[part].rows.length ? (
                  <details key={part} className="rounded-sm border border-line" data-testid={`world-names-${part}`}>
                    <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                      {parts[part].title} <span className="font-normal text-dim">({parts[part].rows.length})</span>
                    </summary>
                    <ol className="space-y-3 border-t border-line p-3">
                      {parts[part].rows.map((row, i) => (
                        <li key={i} className="space-y-1">
                          <label className="block">
                            <span className="label">
                              {i + 1}
                              {row.hint ? ` · ${row.hint}` : ''}
                            </span>
                            <input className="input" value={names[part][i] ?? ''} maxLength={NAME_LENGTH} placeholder={row.made} onChange={(e) => setName(part, i, e.target.value)} />
                          </label>
                          <EntityPicker value={links[part][i] ?? null} onChange={(id) => setLink(part, i, id)} placeholder="Its record, if it is one…" />
                        </li>
                      ))}
                    </ol>
                  </details>
                ) : null,
              )}
              <details className="rounded-sm border border-line" data-testid="world-names-landmarks">
                <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                  Landmarks <span className="font-normal text-dim">({marks.length})</span>
                </summary>
                <div className="space-y-3 border-t border-line p-3">
                  <p className="text-xs text-dim">
                    The single places a map is remembered by. Put one down with “Add a landmark” over the sheet, or here; then drag it, or move it with the arrow keys, with the Move tool.
                  </p>
                  <div className="flex flex-wrap items-end gap-2">
                    <Field label="A landmark">
                      <select className="input" value={mark} onChange={(e) => setMark(e.target.value as LandmarkKind)}>
                        {LANDMARKS.map((k) => (
                          <option key={k} value={k}>
                            {LANDMARK_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Size">
                      <select className="input w-28" value={markSize} onChange={(e) => setMarkSize(e.target.value as LandmarkSize)}>
                        {(Object.keys(LANDMARK_SIZES) as LandmarkSize[]).map((z) => (
                          <option key={z} value={z}>
                            {SIZE_NAMES[z]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <button type="button" className="btn" onClick={() => putMark(1000, 600)} data-testid="world-landmark-add">
                      Put one in the middle
                    </button>
                  </div>
                  {marks.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Make every landmark one size">
                      <span className="text-dim">Make them all</span>
                      {(Object.keys(LANDMARK_SIZES) as LandmarkSize[]).map((z) => (
                        <button key={z} type="button" className="chip border-line" onClick={() => hand(withSettings(sizeLandmarks(settings, z)))} data-testid={`world-landmarks-${z}`}>
                          {SIZE_NAMES[z]}
                        </button>
                      ))}
                    </div>
                  )}
                  {marks.length > 0 && (
                    <ol className="space-y-3">
                      {marks.map((l, i) => (
                        <li key={i} className="space-y-1">
                          <label className="block">
                            <span className="label">
                              {i + 1} · {LANDMARK_LABELS[l.kind]}
                            </span>
                            <input className="input" value={l.name} maxLength={NAME_LENGTH} placeholder="Its name, if it is to have one" onChange={(e) => setMarkAs(i, { name: e.target.value })} />
                          </label>
                          <EntityPicker value={markLinks[i] ?? null} onChange={(id) => setMarkLink(i, id)} placeholder="Its record, if it is one…" />
                          <div className="flex flex-wrap items-center gap-2">
                            <select className="input w-48" aria-label={`What landmark ${i + 1} is`} value={l.kind} onChange={(e) => setMarkAs(i, { kind: e.target.value as LandmarkKind })}>
                              {LANDMARKS.map((k) => (
                                <option key={k} value={k}>
                                  {LANDMARK_LABELS[k]}
                                </option>
                              ))}
                            </select>
                            <select
                              className="input w-28"
                              aria-label={`How large landmark ${i + 1} is`}
                              value={l.size ?? 'medium'}
                              onChange={(e) => setMarkAs(i, { size: e.target.value as LandmarkSize })}
                            >
                              {(Object.keys(LANDMARK_SIZES) as LandmarkSize[]).map((z) => (
                                <option key={z} value={z}>
                                  {SIZE_NAMES[z]}
                                </option>
                              ))}
                            </select>
                            <button type="button" className="btn" onClick={() => takeMark(i)}>
                              Take it away
                            </button>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </details>
              {hasSea && (
                <Field label="The sea">
                  <input
                    className="input"
                    value={names.sea}
                    maxLength={NAME_LENGTH}
                    placeholder={madeUp('sea', 0)}
                    onChange={(e) => setKept((k) => ({ ...k, settings: { ...k.settings, names: { ...(k.settings.names ?? NO_NAMES), sea: e.target.value.slice(0, NAME_LENGTH) } } }))}
                  />
                  <div className="mt-1">
                    <EntityPicker
                      value={links.sea}
                      onChange={(id) => {
                        const record = id ? index.get(id) : null;
                        setKept((k) => ({
                          ...k,
                          links: { ...k.links, sea: id },
                          settings: record ? { ...k.settings, names: { ...(k.settings.names ?? NO_NAMES), sea: record.name.slice(0, NAME_LENGTH) } } : k.settings,
                        }));
                      }}
                      placeholder="Its record, if it is one…"
                    />
                  </div>
                </Field>
              )}
            </div>
          </Card>

          <Card title="What is shown">
            <div className="flex flex-col gap-1.5">
              <Check checked={borders} onChange={(v) => setKept((k) => ({ ...k, borders: v }))}>
                The lines between regions
              </Check>
              <Check checked={roads} onChange={(v) => setKept((k) => ({ ...k, roads: v }))}>
                Roads and sea ways
              </Check>
            </div>
          </Card>

          <Card title="Take it away">
            <div className="space-y-3">
              <Field label="Pixels across">
                <select className="input w-32" value={px} onChange={(e) => setPx(Number(e.target.value))}>
                  {WIDTHS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  onClick={() => void run('png', async () => saveFile(await toPng(drawing.svg, drawing.width, drawing.height), `${file}.png`))}
                  data-testid="world-png"
                >
                  <Download size={14} /> {busy === 'png' ? 'Making it…' : 'Picture (PNG)'}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  onClick={() => void run('svg', () => saveFile(new Blob([drawing.svg], { type: 'image/svg+xml' }), `${file}.svg`))}
                  data-testid="world-svg"
                >
                  <Download size={14} /> Drawing (SVG)
                </button>
              </div>
              <button type="button" className={mapId != null ? 'btn-primary' : 'btn'} disabled={!!busy || !loaded} onClick={() => void keep()} data-testid="world-atlas">
                <MapIcon size={14} /> {busy === 'atlas' ? 'Making it…' : mapId != null ? 'Draw the Atlas map again' : 'Make it a map in the Atlas'}
              </button>
              <p className="text-xs text-dim" role="status" data-testid="world-said">
                {said ||
                  (made
                    ? `“${made.name}” ${made.again ? 'is drawn again in the Atlas' : 'is in the Atlas, for you only until you show it to the players'}${made.pins ? `, with ${made.pins} ${made.pins === 1 ? 'pin' : 'pins'} to your records` : ''}. Pins you put there yourself are as they were.`
                    : mapId != null
                      ? 'Drawing it again replaces its picture and the pins this page made. Pins, regions and routes you put on the map yourself stay.'
                      : `The picture is ${drawing.width} × ${drawing.height} pixels. In the Atlas each part that is a record has a pin that opens it, and the map can be opened here again to change.`)}
              </p>
              {made && (
                <button type="button" className="btn-primary" onClick={() => navigate(`/atlas/${made.id}`)} data-testid="world-open">
                  <MapIcon size={14} /> Open it in the Atlas
                </button>
              )}
            </div>
          </Card>
        </div>
        <div className="min-w-0">
          <div className="panel elev-1 overflow-auto p-2">
            <WorldHandTools
              tool={tool}
              setTool={(t) => {
                setTool(t);
                setSaid('');
              }}
              size={size}
              setSize={setSize}
              realm={Math.min(brushRealm, realmNames.length - 1)}
              setRealm={setBrushRealm}
              realms={realmNames}
              mark={mark}
              setMark={setMark}
              markSize={markSize}
              setMarkSize={setMarkSize}
              undo={past.length ? undo : undefined}
              redo={future.length ? redo : undefined}
            />
            <div className="relative">
              {src && (
                <img
                  src={src}
                  alt={`A world map${title.trim() ? ` titled ${title.trim()}` : ''}: ${LAYOUT_LABELS[settings.layout].label.toLowerCase()}, ${map.towns.length} cities and towns`}
                  className="mx-auto block h-auto w-full"
                  data-testid="world-drawing"
                />
              )}
              {tool !== 'none' && (
                <WorldHandOverlay
                  map={map}
                  tool={tool}
                  size={size}
                  realm={Math.min(brushRealm, realmNames.length - 1)}
                  onMoveTown={(i, x, y) => hand(withSettings(moveTown(settings, i, x, y)))}
                  onMoveLabel={(kind, slot, x, y) => hand(withSettings(moveLabel(settings, kind, slot, x, y)))}
                  onPaint={(strokes) => strokes.length && hand(withSettings(paint(settings, strokes)))}
                  onAdd={putDown}
                  onRemove={takeAway}
                  onMoveLandmark={(i, x, y) => hand(withSettings(changeLandmark(settings, i, { x, y })))}
                  onAddLandmark={putMark}
                  onRemoveLandmark={takeMark}
                />
              )}
            </div>
          </div>
          <p className="mt-2 text-xs text-dim">
            {map.towns.filter((t) => t.capital).length} regions, {map.towns.length} cities and towns, {map.rivers.length} rivers. What you draw here is yours to use as you like.
          </p>
        </div>
      </div>
    </div>
  );
}
