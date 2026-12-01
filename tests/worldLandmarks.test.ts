/** Landmarks on a world map (1.1.3): put where the GM puts them, drawn as themselves, named, and pinned to their records. */
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  LANDMARKS,
  LANDMARK_LABELS,
  LANDMARK_SIZES,
  MOST_LANDMARKS,
  NEW_WORLD,
  NO_LINKS,
  addLandmark,
  changeLandmark,
  drawWorld,
  makeWorld,
  removeLandmark,
  sizeLandmarks,
  soundChanges,
  worldPins,
  type KeptWorld,
  type WorldSettings,
} from '../shared/world/index.js';
import { drawLandmark } from '../shared/world/landmarks.js';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';

const first = makeWorld(NEW_WORLD);
const bare = (svg: string) => svg.replace(/href="data:[^"]*"/g, '');

describe('landmarks on a world map (1.1.3)', () => {
  it('draws each kind as itself, about the place it stands', () => {
    const seen = new Set<string>();
    // Every kind but a name alone, which has nothing drawn.
    const drawn = LANDMARKS.filter((kind) => kind !== 'name');
    for (const kind of drawn) {
      const svg = drawLandmark(kind, 400.4, 300.6);
      expect(svg.startsWith('<g transform="translate(400 301)">')).toBe(true);
      expect(svg).not.toMatch(/NaN|Infinity|undefined/);
      expect(svg.length).toBeGreaterThan(400);
      expect(LANDMARK_LABELS[kind]).toMatch(/\S/);
      seen.add(svg);
    }
    expect(seen.size).toBe(drawn.length);
  });

  it('puts one on the map where it is put, and moves nothing else', () => {
    const town = first.towns.find((t) => !t.capital)!;
    const [x, y] = [town.x + 160, town.y];
    const one = addLandmark(NEW_WORLD, 'tree', x, y, '  The Elder Oak  ')!;
    const map = makeWorld(one);
    expect(map.landmarks).toEqual([{ kind: 'tree', x, y, name: 'The Elder Oak' }]);
    expect(map.towns).toEqual(first.towns);
    expect(map.labels).toEqual(first.labels);
    expect(map.coast).toEqual(first.coast);
    // The ground about its trunk is kept clear of trees and hills; a wood may stand under its boughs.
    const near = (things: { x: number; y: number }[]) => things.filter((t) => Math.abs(t.x - x) < 30 && t.y > y - 50 && t.y < y + 8).length;
    expect(near(map.trees) + near(map.peaks) + near(map.hills)).toBe(0);
    const svg = bare(drawWorld(map, { title: 'Marks', px: 800 }).svg);
    expect(svg).toContain(`<g transform="translate(${x} ${y})">`);
    expect(svg).toContain('THE ELDER OAK');
    expect(svg).not.toMatch(/NaN|Infinity|undefined/);
    // A map with none is drawn with none.
    expect(first.landmarks).toEqual([]);
  });

  it('is moved, named, made another thing and taken away', () => {
    let s: WorldSettings = addLandmark(addLandmark(NEW_WORLD, 'ruins', 300, 400)!, 'tower', 900, 500, 'Spire')!;
    s = changeLandmark(s, 0, { x: -50, y: 700 });
    s = changeLandmark(s, 0, { name: 'x'.repeat(60) });
    s = changeLandmark(s, 1, { kind: 'lighthouse' });
    expect(s.changes!.landmarks).toEqual([
      { kind: 'ruins', x: 20, y: 700, name: 'x'.repeat(40) },
      { kind: 'lighthouse', x: 900, y: 500, name: 'Spire' },
    ]);
    expect(removeLandmark(s, 0).changes!.landmarks).toEqual([{ kind: 'lighthouse', x: 900, y: 500, name: 'Spire' }]);
    let full: WorldSettings | null = NEW_WORLD;
    for (let i = 0; i < MOST_LANDMARKS; i++) full = addLandmark(full!, 'stones', 100 + (i % 20) * 60, 300 + Math.floor(i / 20) * 150);
    expect(full!.changes!.landmarks).toHaveLength(MOST_LANDMARKS);
    expect(addLandmark(full!, 'stones', 500, 500)).toBeNull();
  });

  it('is drawn small, middling or large, and keeps that much ground clear', () => {
    const town = first.towns.find((t) => !t.capital)!;
    const [x, y] = [town.x + 160, town.y];
    const small = addLandmark(NEW_WORLD, 'castle', x, y, 'Karn Dur', 'small')!;
    expect(small.changes!.landmarks).toEqual([{ kind: 'castle', x, y, name: 'Karn Dur', size: 'small' }]);
    // The middling size is not written down, so a map made before sizes reads the same.
    expect(addLandmark(NEW_WORLD, 'castle', x, y, '', 'medium')!.changes!.landmarks![0]).toEqual({ kind: 'castle', x, y, name: '' });
    const large = changeLandmark(small, 0, { size: 'large' });
    expect(makeWorld(large).landmarks[0].size).toBe('large');
    expect(changeLandmark(large, 0, { size: 'medium' }).changes!.landmarks![0]).not.toHaveProperty('size');
    expect(bare(drawWorld(makeWorld(small), { px: 800 }).svg)).toContain(`translate(${x} ${y}) scale(${LANDMARK_SIZES.small})`);
    expect(bare(drawWorld(makeWorld(large), { px: 800 }).svg)).toContain(`scale(${LANDMARK_SIZES.large})`);
    // A small one leaves more of the land as it was than a large one does.
    const standing = (s: WorldSettings) => {
      const m = makeWorld(s);
      return m.trees.length + m.peaks.length + m.hills.length + m.tufts.length;
    };
    expect(standing(small)).toBeGreaterThanOrEqual(standing(large));
    // All of them at once.
    const many = sizeLandmarks(addLandmark(addLandmark(small, 'tree', 300, 400)!, 'ruins', 500, 600, '', 'large')!, 'small');
    expect(many.changes!.landmarks!.map((l) => l.size)).toEqual(['small', 'small', 'small']);
    expect(sizeLandmarks(many, 'medium').changes!.landmarks!.every((l) => !('size' in l))).toBe(true);
    expect(soundChanges({ ...small.changes, landmarks: [{ kind: 'castle', x: 5, y: 5, name: '', size: 'vast' }] })).toBeUndefined();
    expect(worldPins(makeWorld(small), { ...NO_LINKS, landmarks: ['LOC-0001'] })[0].y).toBeCloseTo((y - 30 * LANDMARK_SIZES.small) / 1126);
  });

  it('is read back only if it makes sense, and a map of 1.1.2 with none is as it was', () => {
    const s = addLandmark(NEW_WORLD, 'isle', 1000, 500, 'Skyhold')!;
    expect(soundChanges(JSON.parse(JSON.stringify(s.changes)))).toEqual(s.changes);
    const { landmarks: _none, ...older } = s.changes!;
    expect(soundChanges(older)).toEqual(older);
    expect(makeWorld({ ...s, changes: older }).landmarks).toEqual([]);
    expect(soundChanges({ ...s.changes, landmarks: [{ kind: 'dragon', x: 5, y: 5, name: '' }] })).toBeUndefined();
    expect(soundChanges({ ...s.changes, landmarks: [{ kind: 'isle', x: 5, y: 99999, name: '' }] })).toBeUndefined();
  });

  it('has a pin where it stands for the record it is', () => {
    const s = addLandmark(addLandmark(NEW_WORLD, 'arena', 500, 600, 'The Pit')!, 'castle', 1500, 400)!;
    const map = makeWorld(s);
    expect(worldPins(map, { ...NO_LINKS, landmarks: [null, 'LOC-0002'] })).toEqual([{ record: 'LOC-0002', label: 'A castle', kind: 'landmark', x: 1500 / 2000, y: 370 / 1126 }]);
    expect(worldPins(map, { ...NO_LINKS, landmarks: ['LOC-0001'] })[0]).toMatchObject({ record: 'LOC-0001', label: 'The Pit' });
    expect(worldPins(map, NO_LINKS)).toEqual([]);
  });

  it('is kept with its map, pinned to its record, and refused when it is not a landmark', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    const id = ((await request(gm).post('/api/entities').send({ name: 'The Elder Oak', type: 'landmark', realm: 'world' })).body as { id: string }).id;
    const settings = addLandmark(NEW_WORLD, 'tree', 1000, 592, 'The Elder Oak')!;
    const kept: KeptWorld = { settings, title: 'Marks', borders: true, roads: true, links: { ...NO_LINKS, landmarks: [id] } };
    const keep = (world: unknown) => request(gm).post('/api/world-maps').field('world', JSON.stringify(world)).attach('image', Buffer.from(PNG, 'base64'), 'w.png');
    const r = await keep(kept);
    expect(r.status).toBe(200);
    expect(r.body.pins).toBe(1);
    const map = r.body.map.id as number;
    expect((await request(gm).get(`/api/maps/${map}/world`)).body.kept).toEqual(kept);
    expect((await request(gm).get(`/api/maps/${map}/detail`)).body.markers[0]).toMatchObject({ entity_id: id, label: 'The Elder Oak', category: 'world', x: 1, y: 1 });
    const bad = (landmarks: unknown) => keep({ ...kept, settings: { ...settings, changes: { ...settings.changes, landmarks } } });
    expect((await bad([{ kind: 'dragon', x: 5, y: 5, name: '' }])).status).toBe(400);
    expect((await bad([{ kind: 'tree', x: 5, y: 5, name: 'x'.repeat(41) }])).status).toBe(400);
    expect((await bad(Array.from({ length: MOST_LANDMARKS + 1 }, () => ({ kind: 'tree', x: 5, y: 5, name: '' })))).status).toBe(400);
  });
});

/** A PNG two pixels square. */
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGP8z8DAwMDAxAAGAA8aAQPa1dBxAAAAAElFTkSuQmCC';
