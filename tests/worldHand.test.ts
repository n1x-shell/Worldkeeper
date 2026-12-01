/** World maps changed by hand (1.1.2): cities and lettering put where the GM puts them, the land painted, towns added and taken away. */
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  NEW_WORLD,
  MOST_STROKES,
  addTown,
  brushed,
  drawWorld,
  fromChoices,
  makeWorld,
  moveLabel,
  moveTown,
  onLand,
  paint,
  removeTown,
  soundChanges,
  type KeptWorld,
  type Stroke,
  type WorldSettings,
} from '../shared/world/index.js';
import { byHand } from '../shared/world/edit.js';
import { MOST_HAND_TOWNS, MOST_REALMS, OROS_WORLD, addLabel, cleared, removeLabel } from '../shared/world/index.js';
import { NO_LINKS } from '../shared/world/index.js';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';

const first = makeWorld(NEW_WORLD);
const held = byHand(NEW_WORLD);
/** A place in the sea, and a place on land far from any shore, on the first map. */
const somewhere = (land: boolean) => {
  for (let y = 200; y < 950; y += 25)
    for (let x = 200; x < 1800; x += 25) if ([0, 70, -70].every((d) => onLand(first, x + d, y) === land && onLand(first, x, y + d) === land)) return [x, y] as [number, number];
  throw new Error('no such place');
};

describe('a world map changed by hand (1.1.2)', () => {
  it('is the same map at first: every city, every name and every line where it was', () => {
    expect(held.changes).toBeDefined();
    expect(makeWorld(held)).toEqual(first);
    // Its names are written down, so nothing that follows can change them.
    expect(held.names!.towns).toEqual(first.towns.map((t) => t.name));
    expect(held.names!.realms).toHaveLength(first.towns.filter((t) => t.capital).length);
    expect(held.names!.sea).not.toBe('');
    // The GM's own names are kept as they were given.
    const named: WorldSettings = { ...NEW_WORLD, names: { lands: ['Aetheris'], realms: ['The Hollow Marches'], towns: ['Hollow Refuge'], sea: 'The Black Tides' } };
    const again = byHand(named);
    expect(again.names).toMatchObject({ lands: ['Aetheris', expect.any(String)], sea: 'The Black Tides' });
    expect(again.names!.realms[0]).toBe('The Hollow Marches');
    expect(again.names!.towns[0]).toBe('Hollow Refuge');
    expect(makeWorld(again)).toEqual(makeWorld(named));
    expect(byHand(held)).toBe(held);
  });

  it('puts a city and a piece of lettering where they are moved, and leaves the rest', () => {
    const moved = makeWorld(moveLabel(moveTown(NEW_WORLD, 3, first.towns[3].x + 40, first.towns[3].y - 30), 'sea', 0, 400, 900));
    expect(moved.towns[3]).toMatchObject({ x: first.towns[3].x + 40, y: first.towns[3].y - 30, name: first.towns[3].name });
    expect(moved.towns.filter((_, i) => i !== 3).map((t) => [t.x, t.y, t.name])).toEqual(first.towns.filter((_, i) => i !== 3).map((t) => [t.x, t.y, t.name]));
    expect(moved.labels.find((l) => l.kind === 'sea')).toMatchObject({ x: 400, y: 900, lines: first.labels.find((l) => l.kind === 'sea')!.lines });
    expect(moved.coast).toEqual(first.coast);
    // Nothing is put off the sheet.
    expect(makeWorld(moveTown(NEW_WORLD, 0, -500, 99999)).towns[0]).toMatchObject({ x: 20, y: 1106 });
  });

  it('raises land from the sea and sinks it, with every city where it was', () => {
    const [sx, sy] = somewhere(false);
    const raised = makeWorld(paint(NEW_WORLD, brushed([[sx, sy]], 60, 'land')));
    expect(onLand(first, sx, sy)).toBe(false);
    expect(onLand(raised, sx, sy)).toBe(true);
    const [lx, ly] = somewhere(true);
    const sunk = makeWorld(paint(NEW_WORLD, brushed([[lx, ly]], 60, 'sea')));
    expect(onLand(sunk, lx, ly)).toBe(false);
    for (const m of [raised, sunk]) expect(m.towns.map((t) => [t.x, t.y, t.name])).toEqual(first.towns.map((t) => [t.x, t.y, t.name]));
    // A later touch is over an earlier one.
    expect(onLand(makeWorld(paint(paint(NEW_WORLD, brushed([[sx, sy]], 60, 'land')), brushed([[sx, sy]], 110, 'sea'))), sx, sy)).toBe(false);
    const svg = drawWorld(raised, { title: 'By hand', px: 800, borders: true, roads: true }).svg.replace(/href="data:[^"]*"/g, '');
    expect(svg).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('raises and levels heights, grows and clears woods, where the brush goes', () => {
    const [x, y] = somewhere(true);
    const near = (things: { x: number; y: number }[], r: number) => things.filter((t) => Math.hypot(t.x - x, t.y - y) < r).length;
    const high = makeWorld(paint(NEW_WORLD, brushed([[x, y]], 110, 'high')));
    const low = makeWorld(paint(NEW_WORLD, brushed([[x, y]], 110, 'low')));
    expect(near(high.peaks, 80)).toBeGreaterThan(near(low.peaks, 80));
    expect(near(low.peaks, 60) + near(low.hills, 60)).toBe(0);
    const wood = makeWorld(paint(paint(NEW_WORLD, brushed([[x, y]], 110, 'low')), brushed([[x, y]], 110, 'wood')));
    const clear = makeWorld(paint(NEW_WORLD, brushed([[x, y]], 110, 'clear')));
    expect(near(wood.trees, 70)).toBeGreaterThan(near(clear.trees, 70));
    expect(near(clear.trees, 50)).toBe(0);
  });

  it('gives ground to the realm it is painted for', () => {
    const town = first.towns.find((t) => !t.capital && t.realm >= 0)!;
    const other = (town.realm + 1) % first.towns.filter((t) => t.capital).length;
    const given = makeWorld(paint(NEW_WORLD, brushed([[town.x, town.y]], 60, 'realm', other)));
    expect(given.towns[first.towns.indexOf(town)].realm).toBe(other);
    expect(given.borders).not.toEqual(first.borders);
    // A realm there is not is nobody's brush.
    expect(makeWorld(paint(NEW_WORLD, [{ x: town.x, y: town.y, r: 60, what: 'realm', realm: 99 }])).towns).toEqual(first.towns);
  });

  it('takes a town more and a town less', () => {
    const [x, y] = somewhere(true);
    const more = addTown(NEW_WORLD, x, y, 'Newtown')!;
    expect(more.towns).toBe(NEW_WORLD.towns + 1);
    expect(makeWorld(more).towns.at(-1)).toMatchObject({ x, y, name: 'Newtown', capital: false });
    // With no name given, it is made one.
    const unnamed = makeWorld(addTown(NEW_WORLD, x, y, '')!).towns.map((t) => t.name);
    expect(unnamed.at(-1)).toMatch(/\S/);
    expect(new Set(unnamed).size).toBe(unnamed.length);
    const i = first.towns.findIndex((t) => !t.capital);
    const less = removeTown(more, i)!;
    expect(makeWorld(less).towns.map((t) => t.name)).toEqual([...first.towns.filter((_, k) => k !== i).map((t) => t.name), 'Newtown']);
    expect(removeTown(more, 99)).toBeNull();
    // A map worked by hand takes more lesser towns than the choices make, and then no more.
    let full: WorldSettings = more;
    while (full.towns < MOST_HAND_TOWNS) full = addTown(full, x, y, '')!;
    expect(addTown(full, x, y, 'One too many')).toBeNull();
    expect(makeWorld(full).towns).toHaveLength(first.towns.filter((t) => t.capital).length + MOST_HAND_TOWNS);
  });

  it('starts again from the choices with its names, and keeps no more touches than it can make quickly', () => {
    const [x, y] = somewhere(false);
    const painted = paint(NEW_WORLD, brushed([[x, y]], 60, 'land'));
    const again = fromChoices(painted);
    expect(again.changes).toBeUndefined();
    expect(makeWorld(again).coast).toEqual(first.coast);
    expect(makeWorld(again).towns.map((t) => t.name)).toEqual(first.towns.map((t) => t.name));
    // A line drawn with a brush is touches that run into one another, not one for every movement of the hand.
    const line = brushed(
      Array.from({ length: 200 }, (_, k) => [100 + k, 500] as [number, number]),
      60,
      'sea',
    );
    expect(line.length).toBeGreaterThan(3);
    expect(line.length).toBeLessThan(10);
    const many: Stroke[] = Array.from({ length: MOST_STROKES + 50 }, (_, k) => ({ x: 100 + (k % 900) * 2, y: 300, r: 30, what: 'wood' }));
    const most = paint(NEW_WORLD, many);
    expect(most.changes!.strokes).toHaveLength(MOST_STROKES);
    const began = Date.now();
    makeWorld(most);
    expect(Date.now() - began).toBeLessThan(6000);
  });

  it('is read back only if it makes sense', () => {
    expect(soundChanges(JSON.parse(JSON.stringify(held.changes)))).toEqual(held.changes);
    expect(soundChanges(undefined)).toBeUndefined();
    // A map swept clear has no city at all, and is a map still.
    expect(soundChanges({ towns: [], labels: [], strokes: [] })).toEqual({ towns: [], labels: [], strokes: [] });
    expect(soundChanges({ ...held.changes, towns: [{ x: 'here', y: 2, capital: true }] })).toBeUndefined();
    expect(soundChanges({ ...held.changes, towns: [{ x: 99999, y: 2, capital: true }] })).toBeUndefined();
    expect(soundChanges({ ...held.changes, strokes: [{ x: 5, y: 5, r: 60, what: 'lava' }] })).toBeUndefined();
    expect(soundChanges({ ...held.changes, labels: [{ kind: 'moon', slot: 0, x: 5, y: 5 }] })).toBeUndefined();
  });
});

describe('a world map changed by hand, kept', () => {
  it('is kept as it was changed, with its pins where the cities were put', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    const id = ((await request(gm).post('/api/entities').send({ name: 'Hollow Refuge', type: 'settlement', realm: 'world' })).body as { id: string }).id;
    const settings = moveTown(paint(NEW_WORLD, brushed([[1000, 560]], 60, 'land')), 0, 1000, 560);
    const kept: KeptWorld = { settings, title: 'By hand', borders: true, roads: true, links: { ...NO_LINKS, towns: [id] } };
    const keep = (world: unknown) => request(gm).post('/api/world-maps').field('world', JSON.stringify(world)).attach('image', Buffer.from(PNG, 'base64'), 'w.png');
    const r = await keep(kept);
    expect(r.status).toBe(200);
    const map = r.body.map.id as number;
    expect((await request(gm).get(`/api/maps/${map}/world`)).body.kept).toEqual(kept);
    const pin = (await request(gm).get(`/api/maps/${map}/detail`)).body.markers.find((m: { entity_id: string }) => m.entity_id === id);
    expect(pin).toMatchObject({ x: Math.round((1000 / 2000) * 2), y: Math.round((1 - 560 / 1126) * 2) });
    // What could not be a map changed by hand is refused.
    const bad = (changes: unknown) => keep({ ...kept, settings: { ...settings, changes } });
    expect((await bad({ ...settings.changes, towns: Array.from({ length: 11 }, () => ({ x: 500, y: 500, capital: true })) })).status).toBe(400);
    expect((await bad({ ...settings.changes, strokes: [{ x: 1, y: 1, r: 9999, what: 'land' }] })).status).toBe(400);
    expect((await bad({ ...settings.changes, strokes: [{ x: 1, y: 1, r: 60, what: 'lava' }] })).status).toBe(400);
    expect((await bad({ ...settings.changes, towns: settings.changes!.towns.map((t) => ({ ...t, x: -5 })) })).status).toBe(400);
  });
});

/** A PNG two pixels square. */
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGP8z8DAwMDAxAAGAA8aAQPa1dBxAAAAAElFTkSuQmCC';

describe('a world map worked from nothing, and the map of Oros (1.1.4)', () => {
  it('is swept clear of all but its land and water, and built up again', () => {
    const painted = paint(NEW_WORLD, brushed([[1000, 560]], 60, 'land'));
    const bare = cleared(painted);
    const map = makeWorld(bare);
    expect([map.towns, map.labels, map.landmarks, map.peaks, map.hills, map.trees, map.borders, map.roads].map((x) => x.length)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    // The shores are as they were, with what was painted of them.
    expect(map.coast).toEqual(makeWorld(painted).coast);
    expect(bare.changes!.strokes.every((s) => s.what === 'land' || s.what === 'sea')).toBe(true);
    expect(drawWorld(map, { px: 800 }).svg.replace(/href="data:[^"]*"/g, '')).not.toMatch(/NaN|Infinity|undefined/);
    // Heights and woods come back only where they are painted.
    const [x, y] = somewhere(true);
    const again = makeWorld(paint(paint(bare, brushed([[x, y]], 110, 'high')), brushed([[x + 300, y]], 110, 'wood')));
    expect(again.peaks.length).toBeGreaterThan(0);
    expect(again.peaks.every((p) => Math.hypot(p.x - x, p.y - y) < 200)).toBe(true);
  });

  it('takes a chief city more with its region, and loses the region with the city', () => {
    const [x, y] = somewhere(true);
    let s = cleared(NEW_WORLD);
    s = addTown(s, x, y, 'Kaelholm', true)!;
    s = addTown(s, x + 300, y, 'Varkhaal', true)!;
    s = addTown(s, x + 150, y + 60, 'Ashvale')!;
    s = { ...s, names: { ...s.names!, realms: ['Kaelmar', 'The Dominion'] } };
    s = paint(s, [{ x: x + 150, y: y + 60, r: 60, what: 'realm', realm: 1 }]);
    let map = makeWorld(s);
    expect(map.towns.map((t) => [t.name, t.capital, t.realm])).toEqual([
      ['Kaelholm', true, 0],
      ['Varkhaal', true, 1],
      ['Ashvale', false, 1],
    ]);
    expect(map.labels.map((l) => [l.kind, l.slot, l.lines.join(' ')])).toEqual([
      ['realm', 0, 'KAELMAR'],
      ['realm', 1, 'THE DOMINION'],
    ]);
    expect(map.borders.length).toBeGreaterThan(0);
    // The first region goes with its city; the second is then the first, with its name, its lettering and its ground.
    s = removeTown(s, 0)!;
    map = makeWorld(s);
    expect(s.names!.realms).toEqual(['The Dominion']);
    expect(map.towns.map((t) => [t.name, t.capital, t.realm])).toEqual([
      ['Varkhaal', true, 0],
      ['Ashvale', false, 0],
    ]);
    expect(map.labels.map((l) => [l.slot, l.lines.join(' ')])).toEqual([[0, 'THE DOMINION']]);
    expect(s.changes!.strokes.filter((t) => t.what === 'realm').map((t) => t.realm)).toEqual([0]);
    let full = cleared(NEW_WORLD);
    for (let i = 0; i < MOST_REALMS; i++) full = addTown(full, 200 + i * 150, 500, '', true)!;
    expect(addTown(full, 500, 700, '', true)).toBeNull();
    expect(makeWorld(full).towns).toHaveLength(MOST_REALMS);
  });

  it('letters a land and the sea where they are put, and takes the lettering away', () => {
    let s = cleared(NEW_WORLD);
    s = addLabel(s, 'land', 500, 500)!;
    s = addLabel(s, 'land', 1500, 500)!;
    s = addLabel(s, 'sea', 1000, 300)!;
    expect(addLabel(s, 'sea', 1000, 700)).toBeNull();
    s = { ...s, names: { ...s.names!, lands: ['Kaelmar', 'Aetheris'], sea: 'The Black Tides' } };
    expect(makeWorld(s).labels.map((l) => [l.kind, l.slot, l.lines.join(' '), l.x])).toEqual([
      ['land', 0, 'KAELMAR', 500],
      ['land', 1, 'AETHERIS', 1500],
      ['sea', 0, 'THE BLACK TIDES', 1000],
    ]);
    s = removeLabel(s, 'land', 0);
    expect(makeWorld(s).labels.map((l) => [l.kind, l.slot, l.lines.join(' ')])).toEqual([
      ['land', 0, 'AETHERIS'],
      ['sea', 0, 'THE BLACK TIDES'],
    ]);
    expect(makeWorld(removeLabel(s, 'sea', 0)).labels.map((l) => l.kind)).toEqual(['land']);
  });

  it('opens on Oros: two lands with a sea between them, its regions, cities and landmarks, by the maker’s own means', () => {
    const s = OROS_WORLD.settings;
    expect(soundChanges(JSON.parse(JSON.stringify(s.changes)))).toEqual(s.changes);
    const began = Date.now();
    const map = makeWorld(s);
    expect(Date.now() - began).toBeLessThan(4000);
    // Kaelmar in the west and Aetheris in the east, the Black Tides between, from the top of the sheet to the bottom.
    expect(onLand(map, 300, 600)).toBe(true);
    expect(onLand(map, 1600, 500)).toBe(true);
    for (const y of [150, 400, 600, 800, 1000])
      expect(
        [860, 930, 1000, 1060].some((x) => !onLand(map, x, y)),
        `the sea at ${y}`,
      ).toBe(true);
    expect(map.labels.filter((l) => l.kind === 'land').map((l) => l.lines.join(' '))).toEqual(['AETHERIS', 'KAELMAR']);
    expect(map.labels.find((l) => l.kind === 'sea')!.lines.join(' ')).toBe('THE BLACK TIDES');
    // Six regions of Aetheris lettered, and Kaelmar's two that are not, as on the painted sheet.
    expect(map.labels.filter((l) => l.kind === 'realm')).toHaveLength(6);
    const chiefs = map.towns.filter((t) => t.capital);
    expect(chiefs.map((t) => t.name)).toEqual(['Hollow Refuge', 'Empyrean Spire', 'Varkhaal', 'Zepharyos', 'Noctis', 'The Rootspire', 'Kaelholm', 'Ashvale']);
    // Each chief city stands in its own region. Kaelmar is two regions (1.1.12): Ashvale's, the north-west, and
    // Kaelholm's, the rest; and every town of Kaelmar is in one of them.
    expect(chiefs.map((t) => t.realm)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(s.names!.realms.slice(6)).toEqual(['Kaelmar', 'Ashvale and the Rift']);
    const kaelmar = map.towns.filter((t) => t.x < 900);
    expect(kaelmar.every((t) => t.realm === 6 || t.realm === 7)).toBe(true);
    expect(kaelmar.filter((t) => !t.capital && t.realm === 7).length).toBeGreaterThan(3);
    expect(kaelmar.filter((t) => !t.capital && t.realm === 6).length).toBeGreaterThan(3);
    // The Rift is one canyon (it was two chasms until 1.1.12), and Ashvale stands on the north lip of it.
    expect(map.chasms).toHaveLength(1);
    const ashvale = map.towns[7];
    expect(ashvale.x > 150 && ashvale.x < 320 && ashvale.y > 250 && ashvale.y < 360).toBe(true);
    // No square of one region lies stray in another: every line between regions is a line, not a ring about a speck.
    const across = (l: [number, number][]) => Math.hypot(Math.max(...l.map((p) => p[0])) - Math.min(...l.map((p) => p[0])), Math.max(...l.map((p) => p[1])) - Math.min(...l.map((p) => p[1])));
    expect(map.borders.filter((l) => across(l) < 20)).toEqual([]);
    expect(map.borders.length).toBeLessThan(30);
    expect(map.towns.length).toBeGreaterThan(25);
    expect(map.landmarks.map((l) => l.name)).toEqual(expect.arrayContaining(['The Rift', 'The Luminara Gate', 'Tollrock', 'The Kneelers']));
    expect(map.peaks.length).toBeGreaterThan(20);
    expect(map.trees.length).toBeGreaterThan(200);
    // It says what its parts are called, and not which records they are.
    expect(OROS_WORLD.links).toEqual(NO_LINKS);
    expect(drawWorld(map, { title: OROS_WORLD.title, px: 800 }).svg.replace(/href="data:[^"]*"/g, '')).not.toMatch(/NaN|Infinity|undefined/);
  });

  it('is kept by the server as it is', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    const r = await request(gm).post('/api/world-maps').field('world', JSON.stringify(OROS_WORLD)).attach('image', Buffer.from(PNG, 'base64'), 'w.png');
    expect(r.status).toBe(200);
    expect((await request(gm).get(`/api/maps/${r.body.map.id as number}/world`)).body.kept).toEqual(OROS_WORLD);
  });
});
