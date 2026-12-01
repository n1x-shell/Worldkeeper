/**
 * A world map, drawn (1.1.0): the app draws a sheet in the manner of an old engraving, to take away as a picture or to
 * make a map in the Atlas. Its parts are called what the GM calls them and can be the GM's records (1.1.1); it is
 * changed by hand (1.1.2) and has landmarks put on it (1.1.3). The maker itself is the WorldMapStudio component, which
 * the page for trying it in a browser also is; this page gives it the records and the Atlas.
 *
 * It opens on the map of Oros, drawn by the maker's own means (1.1.4), unless a map was being drawn on this device or
 * one is opened from the Atlas.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Map as MapIcon, Wand2 } from 'lucide-react';
import {
  AMOUNTS,
  LAYOUTS,
  MOST_HAND_TOWNS,
  MOST_LANDMARKS,
  MOST_REALMS,
  MOST_TOWNS,
  NAME_LENGTH,
  NAME_MANNERS,
  NEW_WORLD,
  NO_NAMES,
  OROS_WORLD,
  fillNames,
  fromChoices,
  makeWorld,
  roomFor,
  soundChanges,
  type Amount,
  type KeptWorld,
  type Layout,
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
import { WorldMapStudio } from '../components/WorldMapStudio';
import { Field, PageHeader } from '../components/ui';

const KEY = 'wk.world.map';

/** What was being drawn last time on this device, if it still makes sense; otherwise the map of Oros. */
function remembered(): KeptWorld {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return OROS_WORLD;
    const k = JSON.parse(raw) as Partial<KeptWorld>;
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
    const towns = MOST_REALMS + MOST_HAND_TOWNS;
    return {
      settings: {
        seed: whole(s.seed, 1, 2147483647, NEW_WORLD.seed),
        layout: LAYOUTS.includes(s.layout as Layout) ? (s.layout as Layout) : NEW_WORLD.layout,
        sea: amount(s.sea, NEW_WORLD.sea),
        mountains: amount(s.mountains, NEW_WORLD.mountains),
        woods: amount(s.woods, NEW_WORLD.woods),
        realms: changes ? chief : whole(s.realms, 1, MOST_REALMS, NEW_WORLD.realms),
        towns: changes ? changes.towns.length - chief : whole(s.towns, 0, MOST_TOWNS, NEW_WORLD.towns),
        names: { lands: texts(names.lands, 3), realms: texts(names.realms, MOST_REALMS), towns: texts(names.towns, towns), sea: typeof names.sea === 'string' ? names.sea.slice(0, NAME_LENGTH) : '' },
        ...(s.fine === true ? { fine: true } : {}),
        ...(s.manner && NAME_MANNERS.includes(s.manner) ? { manner: s.manner } : {}),
        ...(changes ? { changes } : {}),
      },
      title: typeof k.title === 'string' ? k.title.slice(0, 40) : 'The World',
      borders: k.borders !== false,
      roads: k.roads !== false,
      links: {
        lands: ids(links.lands, 3),
        realms: ids(links.realms, MOST_REALMS),
        towns: ids(links.towns, towns),
        sea: typeof links.sea === 'string' ? links.sea : null,
        ...(changes?.landmarks ? { landmarks: ids(links.landmarks, MOST_LANDMARKS) } : {}),
      },
    };
  } catch {
    return OROS_WORLD;
  }
}

export function WorldMapMaker() {
  const navigate = useNavigate();
  const { index, realms, recordTypes } = useAppState();
  const [params, setParams] = useSearchParams();
  const mapId = /^\d+$/.test(params.get('map') ?? '') ? Number(params.get('map')) : null;
  const [kept, setKept] = useState<KeptWorld>(() => (mapId == null ? remembered() : OROS_WORLD));
  const [loaded, setLoaded] = useState(mapId == null);
  const [said, setSaid] = useState('');
  const [made, setMade] = useState<{ id: number; name: string; pins: number; again: boolean } | null>(null);
  const [scope, setScope] = useState('');
  const { settings } = kept;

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
      // The map of Oros untouched is what the page opens on anyway: only a map that differs is worth remembering.
      if (kept === OROS_WORLD) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, JSON.stringify(kept));
    } catch {
      /* not remembered on this device */
    }
  }, [kept, mapId, loaded]);

  // The map of Oros says what its parts are called, not which records they are. Where this library has one record of a
  // part's name (as it does with the Oros worldbook added), the part is that record.
  useEffect(() => {
    if (kept !== OROS_WORLD || !loaded || mapId != null || !index.size) return;
    const byName = new Map<string, string | null>();
    for (const e of index.values()) {
      if (e.archived || e.redirect_to) continue;
      const key = e.name.trim().toLowerCase();
      byName.set(key, byName.has(key) ? null : e.id);
    }
    const one = (name: string | undefined) => (name ? (byName.get(name.trim().toLowerCase()) ?? null) : null);
    const n = kept.settings.names ?? NO_NAMES;
    const links: WorldLinks = {
      lands: n.lands.map(one),
      realms: n.realms.map(one),
      towns: n.towns.map(one),
      sea: one(n.sea),
      landmarks: (kept.settings.changes?.landmarks ?? []).map((l) => one(l.name)),
    };
    if ([...links.lands, ...links.realms, ...links.towns, links.sea, ...(links.landmarks ?? [])].some(Boolean)) setKept({ ...kept, links });
  }, [kept, loaded, mapId, index]);

  // ---- A world's records, to make a new map from ---------------------------------------------------------------------------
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
  const fill = () => {
    const records = recordsOf(chosen);
    if (!records.realms.length && !records.towns.length && !records.lands.length) {
      setSaid('That world has no regions or settlements on record yet.');
      return;
    }
    // A new world from the choices, with as many regions and towns as the records need, within what the choices make.
    const room = roomFor(records);
    // What the records do not name is named from the lists, to suit its ground.
    const base: WorldSettings = { ...fromChoices(settings), ...room, names: undefined, manner: settings.manner ?? 'land' };
    const given = fillNames(makeWorld(base), records);
    setKept((k) => ({ ...k, settings: { ...base, names: { ...given.names, sea: (k.settings.names ?? NO_NAMES).sea } }, links: { ...given.links, sea: k.links.sea } }));
    setMade(null);
    const used = [...given.links.lands, ...given.links.realms, ...given.links.towns].filter(Boolean).length;
    const over = records.realms.length - room.realms + Math.max(0, records.towns.length - room.realms - room.towns);
    setSaid(`A new map with ${used} of its records on it.${over > 0 ? ` ${over} more would not fit: add them by hand, where a sheet takes more.` : ''} Pick any of them to change it.`);
  };

  const keep = (drawing: { svg: string; width: number; height: number }, file: string) => async () => {
    setSaid('');
    const form = new FormData();
    form.append('world', JSON.stringify(kept));
    if (mapId != null) form.append('map', String(mapId));
    form.append('image', new File([await toPng(drawing.svg, drawing.width, drawing.height)], `${file}.png`, { type: 'image/png' }));
    const r = await api.post<{ map: { id: number; name: string }; updated: boolean; pins: number }>('/api/world-maps', form);
    setMade({ ...r.map, pins: r.pins, again: r.updated });
    // From now on this page is that map: keeping it again draws it again.
    if (mapId == null) setParams({ map: String(r.map.id) }, { replace: true });
  };
  const note =
    said ||
    (made
      ? `“${made.name}” ${made.again ? 'is drawn again in the Atlas' : 'is in the Atlas, for you only until you show it to the players'}${made.pins ? `, with ${made.pins} ${made.pins === 1 ? 'pin' : 'pins'} to your records` : ''}. Pins you put there yourself are as they were.`
      : mapId != null
        ? 'Drawing it again replaces its picture and the pins this page made. Pins, regions and routes you put on the map yourself stay.'
        : 'In the Atlas each part that is a record has a pin that opens it, and the map can be opened here again to change.');

  return (
    <div className="space-y-3">
      <PageHeader
        title={mapId != null ? 'Change a world map' : 'Draw a world map'}
        subtitle="A sheet in the manner of an old engraving. Pick anything on it to name it or make it one of your records; paint its land, add to it, or start another; then make it a map in the Atlas, where each record has its pin."
        actions={
          <Link className="btn" to={mapId != null ? `/atlas/${mapId}` : '/atlas'}>
            <MapIcon size={14} /> {mapId != null ? 'Back to the map' : 'The Atlas'}
          </Link>
        }
      />
      <WorldMapStudio
        kept={kept}
        onKept={(next) => {
          setKept(next);
          setSaid('');
        }}
        onChanged={() => setMade(null)}
        save={saveFile}
        note={note}
        renderRecordPicker={(value, onChange) => <EntityPicker value={value && index.has(value) ? value : null} onChange={onChange} placeholder="Its record, if it is one…" />}
        recordName={(id) => index.get(id)?.name}
        newWorldExtra={
          places.length > 0 && (
            <div className="space-y-2 rounded-sm border border-line bg-raised/30 p-3" data-testid="world-names">
              <Field
                label="Or from the records of"
                hint="A new map: its continents become the lands, its regions the regions of the map, its settlements the cities, each in the region it is kept under where there is room."
              >
                <select className="input" value={chosen} onChange={(e) => setScope(e.target.value)}>
                  {places.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </Field>
              <button type="button" className="btn" onClick={fill} data-testid="world-fill">
                <Wand2 size={14} /> Make a map of its records
              </button>
            </div>
          )
        }
        renderTakeAway={({ drawing, file, busy, run }) => (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" disabled={!!busy || !loaded} onClick={() => void run('atlas', keep(drawing, file))} data-testid="world-atlas">
              <MapIcon size={14} /> {busy === 'atlas' ? 'Making it…' : mapId != null ? 'Draw the Atlas map again' : 'Make it a map in the Atlas'}
            </button>
            {made && (
              <button type="button" className="btn" onClick={() => navigate(`/atlas/${made.id}`)} data-testid="world-open">
                <MapIcon size={14} /> Open it in the Atlas
              </button>
            )}
          </div>
        )}
      />
    </div>
  );
}
