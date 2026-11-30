/** World maps changed by hand (1.1.2): cities and lettering put where the GM puts them, the land painted, towns added and taken away. */
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  NEW_WORLD,
  MOST_STROKES,
  MOST_TOWNS,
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

  it('takes a town more and a town less, but keeps every chief city', () => {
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
    expect(removeTown(more, 0)).toBeNull();
    expect(removeTown(more, 99)).toBeNull();
    let full: WorldSettings = { ...NEW_WORLD, towns: MOST_TOWNS };
    expect(addTown(full, x, y, 'One too many')).toBeNull();
    full = byHand(full);
    expect(makeWorld(full).towns).toHaveLength(makeWorld({ ...NEW_WORLD, towns: MOST_TOWNS }).towns.length);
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
    expect(soundChanges({ towns: [], labels: [], strokes: [] })).toBeUndefined();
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
    expect((await bad({ ...settings.changes, towns: [] })).status).toBe(400);
    expect((await bad({ ...settings.changes, strokes: [{ x: 1, y: 1, r: 9999, what: 'land' }] })).status).toBe(400);
    expect((await bad({ ...settings.changes, strokes: [{ x: 1, y: 1, r: 60, what: 'lava' }] })).status).toBe(400);
    expect((await bad({ ...settings.changes, towns: settings.changes!.towns.map((t) => ({ ...t, x: -5 })) })).status).toBe(400);
  });
});

/** A PNG two pixels square. */
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGP8z8DAwMDAxAAGAA8aAQPa1dBxAAAAAElFTkSuQmCC';
