/**
 * Every region of a world map becomes a record (1.1.38, remainder #37). "Make records" once left a region of a made
 * map without its record: the region was too small for its name to be lettered on the sheet, and only lettered
 * regions were offered. These pin the maps that did it, a region made empty by the realm brush, and a run over many
 * made maps of every shape; and, through the server, the records made and the map's links and pins after.
 */
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { AMOUNTS, LAYOUTS, NEW_WORLD, NO_LINKS, makeWorld, paint, unrecorded, worldPins, type KeptWorld, type WorldSettings } from '../shared/world/index.js';

/** Two made maps (a coast, seven regions) each with a region too small to have its name lettered. */
const SMALL_REGION: { settings: WorldSettings; slot: number }[] = [
  { settings: { ...NEW_WORLD, seed: 68, layout: 'shore', manner: 'land' }, slot: 6 },
  { settings: { ...NEW_WORLD, seed: 99, layout: 'shore', manner: 'land' }, slot: 4 },
];
const regionsOf = (settings: WorldSettings) => {
  const map = makeWorld(settings);
  return { map, chiefs: map.towns.filter((t) => t.capital).length, regions: unrecorded(map, NO_LINKS).filter((p) => p.what === 'region') };
};

describe('every region of a world map can be made a record', () => {
  it('offers a region whose name is not lettered on the sheet, called by its name and not in capitals', () => {
    for (const { settings, slot } of SMALL_REGION) {
      const { map, chiefs, regions } = regionsOf(settings);
      expect(map.labels.some((l) => l.kind === 'realm' && l.slot === slot)).toBe(false);
      expect(regions.map((p) => p.i)).toEqual([...Array(chiefs).keys()]);
      const small = regions.find((p) => p.i === slot)!;
      expect(small.name).toBe(map.regionNames[slot]);
      expect(small.name).not.toBe(small.name.toUpperCase());
      expect(small.terrain).toMatch(/\w/);
      // A lettered region's record is called what its lettering says, as the name was given and not in capitals.
      const lettered = map.labels.find((l) => l.kind === 'realm')!;
      expect(regions.find((p) => p.i === lettered.slot)!.name.toUpperCase()).toBe(lettered.lines.join(' '));
      // Made a record, it is pinned on the map in the middle of its ground.
      const pins = worldPins(map, { ...NO_LINKS, realms: map.regionNames.map((_, k) => `REG-${k}`) }).filter((p) => p.kind === 'realm');
      expect(pins.map((p) => p.record).sort()).toEqual(map.regionNames.map((_, k) => `REG-${k}`).sort());
      const pin = pins.find((p) => p.record === `REG-${slot}`)!;
      const room = map.rooms[slot]!;
      expect(pin.x * 2000).toBeCloseTo((room[0] + room[2]) / 2, 0);
    }
  });

  it('names an unlettered region without moving anything else on the map', () => {
    // Its name is made after all else: a GM's name for it changes no other name on the sheet.
    const { settings, slot } = SMALL_REGION[0];
    const realms = Array.from({ length: 7 }, (_, k) => (k === slot ? 'The Little Reach' : ''));
    const [was, now] = [makeWorld(settings), makeWorld({ ...settings, names: { lands: [], realms, towns: [], sea: '' } })];
    expect(now.regionNames[slot]).toBe('The Little Reach');
    expect(now.labels).toEqual(was.labels);
    expect(now.towns.map((t) => t.name)).toEqual(was.towns.map((t) => t.name));
  });

  it('offers a region changed by hand and one the realm brush has left with no ground', () => {
    const { settings, slot } = SMALL_REGION[0];
    // Painted over by the first region: the small region has no ground left, and is still its chief city's.
    const room = makeWorld(settings).rooms[slot]!;
    const bare = paint(settings, [{ x: (room[0] + room[2]) / 2, y: (room[1] + room[3]) / 2, r: 200, what: 'realm', realm: 0 }]);
    const { map, chiefs, regions } = regionsOf(bare);
    expect(map.rooms[slot]).toBeNull();
    expect(regions.map((p) => p.i)).toEqual([...Array(chiefs).keys()]);
    const pin = worldPins(map, { ...NO_LINKS, realms: map.regionNames.map((_, k) => `REG-${k}`) }).find((p) => p.record === `REG-${slot}`)!;
    const chief = map.towns.filter((t) => t.capital)[slot];
    expect(pin.x * 2000).toBeCloseTo(chief.x, 0);
  });

  it('offers every region of many made maps, of every shape', () => {
    let seed = 7;
    const next = () => (seed = (seed * 48271) % 2147483647);
    for (let n = 0; n < 30; n++) {
      const settings: WorldSettings = {
        ...NEW_WORLD,
        seed: next(),
        layout: LAYOUTS[n % LAYOUTS.length],
        sea: AMOUNTS[next() % 3],
        realms: 1 + (next() % 10),
        towns: next() % 15,
        ...(n % 2 ? { manner: 'land' as const } : {}),
      };
      const { chiefs, regions } = regionsOf(settings);
      expect(
        regions.map((p) => p.i),
        JSON.stringify(settings),
      ).toEqual([...Array(chiefs).keys()]);
      for (const p of regions) expect(p.name, JSON.stringify(settings)).toMatch(/\S/);
    }
  });

  it('makes, through the server, a record of every region and city, and ties each to the map with its pin', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    const { settings } = SMALL_REGION[0];
    const kept: KeptWorld = { settings, title: 'The Coast', borders: true, roads: true, links: NO_LINKS };
    const saved = await request(gm).post('/api/world-maps').field('world', JSON.stringify(kept)).attach('image', tinyPng(), 'world.png');
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    const id = saved.body.map.id as number;
    // As the page does it: regions first, each city kept under its region's record; then the links put.
    const map = makeWorld(settings);
    const links = { lands: [] as (string | null)[], realms: [] as (string | null)[], towns: [] as (string | null)[], sea: null, landmarks: [] as (string | null)[] };
    for (const part of unrecorded(map, NO_LINKS)) {
      const type = part.what === 'region' ? 'region' : 'settlement';
      const parent_id = part.what === 'town' && part.region >= 0 ? (links.realms[part.region] ?? null) : null;
      const e = await request(gm)
        .post('/api/entities')
        .send({ name: part.name, type, realm: 'world', parent_id, fields: part.terrain ? [['Terrain', part.terrain]] : [] });
      expect(e.status, JSON.stringify(e.body)).toBe(200);
      (part.what === 'region' ? links.realms : links.towns)[part.i] = e.body.id;
    }
    const r = await request(gm).put(`/api/maps/${id}/world/links`).send({ links });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const after = (await request(gm).get(`/api/maps/${id}/world`)).body.kept as KeptWorld;
    expect(after.links.realms).toHaveLength(7);
    expect(after.links.realms.every(Boolean)).toBe(true);
    expect(after.links.towns.every(Boolean)).toBe(true);
    const pinned = new Set((ctx.db.prepare(`SELECT entity_id FROM map_markers WHERE map_id = ? AND category = 'world'`).all(id) as { entity_id: string }[]).map((p) => p.entity_id));
    for (const record of [...after.links.realms, ...after.links.towns]) expect(pinned.has(record!), record!).toBe(true);
    const small = (await request(gm).get(`/api/entities/${after.links.realms[6]}?follow=0`)).body.entity;
    expect(small.name).toBe(map.regionNames[6]);
  });
});

/** A small PNG, all one colour: the map's picture, which these do not look at. */
function tinyPng(): Buffer {
  return Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAAC0lEQVR4nGNgwAUAABoAAbw84EEAAAAASUVORK5CYII=', 'base64');
}
