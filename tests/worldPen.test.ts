/**
 * The pen of a world map (1.1.8): rivers, roads, tracks, sea ways and walls drawn by hand, through their points; moved,
 * bent and taken away; what the map finds for itself left on, turned off, or made the GM's own; and the roads drawn on
 * a kept map made routes on its Atlas map.
 */
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import {
  LINES,
  LINE_LABELS,
  MOST_LINES,
  MOST_LINE_POINTS,
  NEW_WORLD,
  NO_LINKS,
  OROS_WORLD,
  SHEET,
  addLine,
  changeLine,
  cleared,
  drawWorld,
  findsOwn,
  makeWorld,
  moveLine,
  ownLines,
  removeLine,
  soundChanges,
  type KeptWorld,
  type Pt,
} from '../shared/world/index.js';

const first = makeWorld(NEW_WORLD);
const course: Pt[] = [[300, 300], [360.04, 380.06], [420, 420]]; // prettier-ignore

describe('lines drawn on a world map by hand (1.1.8)', () => {
  it('lays a line through its points, and fixes the map as any change by hand does', () => {
    const s = addLine(NEW_WORLD, 'river', course)!;
    expect(s.changes!.lines).toEqual([{ kind: 'river', pts: [[300, 300], [360, 380.1], [420, 420]] }]); // prettier-ignore
    // Nothing else moved: the cities are where the map put them.
    expect(s.changes!.towns.map((t) => [t.x, t.y])).toEqual(first.towns.map((t) => [t.x, t.y]));
    const map = makeWorld(s);
    expect(map.rivers).toHaveLength(first.rivers.length + 1);
    // The river is drawn through its points, rounded as a hand rounds a line: it starts and ends where it was laid.
    const drawn = map.rivers[map.rivers.length - 1];
    expect(drawn[0]).toEqual([300, 300]);
    expect(drawn[drawn.length - 1]).toEqual([420, 420]);
    expect(drawn.length).toBeGreaterThan(course.length);
    // Each kind there is has a name, and the ways are drawn as ways.
    for (const kind of LINES) expect(LINE_LABELS[kind]).toMatch(/^A /);
    const all = (['road', 'track', 'seaway', 'wall'] as const).reduce((at, kind) => addLine(at, kind, course)!, s);
    expect(makeWorld(all).ways.map((w) => w.kind)).toEqual(['road', 'track', 'seaway', 'wall']);
    expect(soundChanges(all.changes)).toEqual(all.changes);
    // A line of one point is no line; points on top of one another are one; a long line is thinned to what a line takes.
    expect(addLine(NEW_WORLD, 'road', [[5, 5]])).toBeNull();
    expect(addLine(NEW_WORLD, 'road', [[5, 5], [5.4, 5.3], [6, 5]])).toBeNull(); // prettier-ignore
    const long = addLine(
      NEW_WORLD,
      'road',
      Array.from({ length: 900 }, (_, i): Pt => [100 + i * 2, 500 + Math.sin(i / 20) * 80]),
    )!.changes!.lines![0].pts;
    expect(long.length).toBeLessThanOrEqual(MOST_LINE_POINTS);
    expect(long[0]).toEqual([100, 500]);
    expect(long[long.length - 1][0]).toBe(1898);
    // It may run a little off the sheet's edge, and no farther.
    expect(addLine(NEW_WORLD, 'river', [[-900, 300], [300, 9000]])!.changes!.lines![0].pts).toEqual([[-40, 300], [300, SHEET.h + 40]]); // prettier-ignore
    // A sheet takes so many lines.
    let full = NEW_WORLD;
    for (let i = 0; i < MOST_LINES; i++) full = addLine(full, 'track', [[100, 100 + i], [200, 100 + i]])!; // prettier-ignore
    expect(addLine(full, 'track', course)).toBeNull();
  });

  it('changes a line: its kind, its place, one of its points; and takes it away', () => {
    const s = addLine(addLine(NEW_WORLD, 'river', course)!, 'road', [[500, 300], [600, 340]])!; // prettier-ignore
    expect(changeLine(s, 0, { kind: 'track' }).changes!.lines![0]).toEqual({ kind: 'track', pts: s.changes!.lines![0].pts });
    expect(changeLine(s, 0, { kind: 'track' }).changes!.lines![1]).toEqual(s.changes!.lines![1]);
    // Moved whole: its first point is where it is put, and the rest come with it.
    expect(moveLine(s, 0, 310, 280).changes!.lines![0].pts).toEqual([[310, 280], [370, 360.1], [430, 400]]); // prettier-ignore
    // One point moved: the others stay.
    expect(moveLine(s, 0, 400, 300, 1).changes!.lines![0].pts).toEqual([[300, 300], [400, 300], [420, 420]]); // prettier-ignore
    // A point taken out; but a line is never left with fewer than two.
    expect(changeLine(s, 0, { pts: s.changes!.lines![0].pts.filter((_, n) => n !== 1) }).changes!.lines![0].pts).toEqual([[300, 300], [420, 420]]); // prettier-ignore
    expect(changeLine(s, 1, { pts: [[500, 300]] }).changes!.lines![1]).toEqual(s.changes!.lines![1]);
    expect(moveLine(s, 9, 0, 0)).toBe(s);
    // Taken away, the other is left; and the last gone, the map has no lines to speak of.
    const one = removeLine(s, 0);
    expect(one.changes!.lines).toEqual([s.changes!.lines![1]]);
    expect(removeLine(one, 0).changes).not.toHaveProperty('lines');
    // Clearing a map takes its roads with everything else, and leaves its rivers: they are its water.
    expect(cleared(s).changes!.lines).toEqual([s.changes!.lines![0]]);
  });

  it('leaves what the map finds for itself, turns it off, or makes it the GM’s own', () => {
    expect(first.rivers.length).toBeGreaterThan(0);
    expect(first.roads.length).toBeGreaterThan(0);
    // Turned off, the map has only what is drawn on it; turned on again, it finds them as it did.
    const none = findsOwn(findsOwn(NEW_WORLD, 'rivers', false), 'roads', false);
    expect(none.changes!.only).toEqual(['rivers', 'roads']);
    expect(makeWorld(none)).toMatchObject({ rivers: [], roads: [] });
    const again = findsOwn(none, 'rivers', true);
    expect(again.changes!.only).toEqual(['roads']);
    expect(makeWorld(again).rivers).toHaveLength(first.rivers.length);
    expect(findsOwn(again, 'roads', true).changes).not.toHaveProperty('only');
    // Made the GM's own, each river found is a line through the same country, and the map finds no more.
    const own = ownLines(NEW_WORLD, 'rivers');
    expect(own.changes!.only).toEqual(['rivers']);
    expect(own.changes!.lines!.filter((l) => l.kind === 'river')).toHaveLength(first.rivers.length);
    const map = makeWorld(own);
    expect(map.rivers).toHaveLength(first.rivers.length);
    first.rivers.forEach((river, i) => {
      const [a, b] = [river[0], map.rivers[i][0]];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `river ${i} begins where it did`).toBeLessThan(3);
      const [c, d] = [river[river.length - 1], map.rivers[i][map.rivers[i].length - 1]];
      expect(Math.hypot(c[0] - d[0], c[1] - d[1]), `river ${i} ends where it did (or at the sheet's edge, if it ran off it)`).toBeLessThan(12);
    });
    // A river drawn before is still there, once.
    const both = ownLines(addLine(NEW_WORLD, 'river', course)!, 'rivers');
    expect(both.changes!.lines).toHaveLength(first.rivers.length + 1);
    // Roads found are tracks, and sea ways where they cross water.
    const ways = ownLines(NEW_WORLD, 'roads');
    expect(ways.changes!.lines!.map((l) => l.kind).sort()).toEqual(first.roads.map((r) => (r.sea ? 'seaway' : 'track')).sort());
    expect(makeWorld(ways).roads).toEqual([]);
    expect(makeWorld(ways).ways).toHaveLength(first.roads.length);
    // Asked twice, it is done once.
    expect(ownLines(ways, 'roads')).toEqual(ways);
  });

  it('gives Oros its one way: dotted from the Rift across Kaelmar, over the Black Tides, and into the Hollow Marches', () => {
    const c = OROS_WORLD.settings.changes!;
    expect(c.lines!.map((l) => l.kind)).toEqual(['track', 'seaway', 'track']);
    expect(c.only).toEqual(['roads']);
    expect(OROS_WORLD.roads).toBe(true);
    const oros = makeWorld(OROS_WORLD.settings);
    expect(oros.roads).toEqual([]);
    expect(oros.ways).toHaveLength(3);
    // Each piece begins where the last ended, and it goes from the west of the sheet to the east.
    expect(c.lines![1].pts[0]).toEqual(c.lines![0].pts[c.lines![0].pts.length - 1]);
    expect(c.lines![2].pts[0]).toEqual(c.lines![1].pts[c.lines![1].pts.length - 1]);
    expect(c.lines![2].pts[c.lines![2].pts.length - 1][0] - c.lines![0].pts[0][0]).toBeGreaterThan(1000);
    const svg = drawWorld(oros, { title: OROS_WORLD.title, roads: OROS_WORLD.roads }).svg;
    expect(svg).toMatch(/stroke="#d8c8a2" stroke-width="2\.6" stroke-dasharray="0\.1 8"/);
  });
});

/** A PNG of a given size, all one colour. */
function png(w: number, h: number): Buffer {
  const crc = (buf: Buffer) => {
    let c = ~0;
    for (const b of buf) {
      c ^= b;
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    return ~c >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const [len, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
    len.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('IDAT', zlib.deflateSync(Buffer.alloc((w * 3 + 1) * h))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

describe('the roads drawn on a kept world map (1.1.8)', () => {
  it('are routes on its Atlas map, made afresh when it is drawn again, and the GM’s own routes left', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    const keep = (world: unknown, map?: number) => {
      const r = request(gm).post('/api/world-maps').field('world', JSON.stringify(world));
      return (map == null ? r : r.field('map', String(map))).attach('image', png(400, 225), 'world.png');
    };
    let s = NEW_WORLD;
    for (const kind of ['river', 'road', 'track', 'seaway', 'wall'] as const) s = addLine(s, kind, [[1000, 563], [1500, 281.5]])!; // prettier-ignore
    const kept: KeptWorld = { settings: s, title: 'Ostmark', borders: true, roads: true, links: NO_LINKS };
    const made = await keep(kept);
    expect(made.status, JSON.stringify(made.body)).toBe(200);
    const id = made.body.map.id as number;
    const routes = () =>
      ctx.db.prepare(`SELECT kind, label, points, layer, hidden FROM map_shapes WHERE map_id = ? ORDER BY id`).all(id) as {
        kind: string;
        label: string;
        points: string;
        layer: string;
        hidden: number;
      }[];
    // A road, a track and a sea way are ways to travel; a river and a wall are not.
    expect(routes().map((r) => r.label)).toEqual(['Road', 'Track', 'Sea way']);
    for (const r of routes()) {
      expect(r).toMatchObject({ kind: 'route', hidden: 1 });
      // From the middle of the picture to three quarters across and a quarter down: the Atlas measures up from the bottom.
      expect(JSON.parse(r.points)).toEqual([[200, 112.5], [300, 168.8]]); // prettier-ignore
    }
    // A route the GM drew there is left when the map is drawn again; the map's own are made afresh, as it now is.
    await request(gm)
      .post('/api/map-shapes')
      .send({ map_id: id, kind: 'route', label: 'The pilgrim road', points: [[10, 10], [50, 50]] }); // prettier-ignore
    ctx.db
      .prepare(
        `INSERT INTO map_shapes (map_id, kind, label, points, layer, hidden) SELECT ?, 'route', 'Mine', '[[1,1],[2,2]]', 'Routes', 1 WHERE NOT EXISTS (SELECT 1 FROM map_shapes WHERE map_id = ? AND label = 'The pilgrim road')`,
      )
      .run(id, id);
    const mine = routes().filter((r) => r.layer !== 'Ways of the map').length;
    expect(mine).toBe(1);
    await keep({ ...kept, settings: { ...s, changes: { ...s.changes!, lines: s.changes!.lines!.filter((l) => l.kind !== 'track') } } }, id);
    expect(
      routes()
        .filter((r) => r.layer === 'Ways of the map')
        .map((r) => r.label),
    ).toEqual(['Road', 'Sea way']);
    expect(routes().filter((r) => r.layer !== 'Ways of the map')).toHaveLength(1);
  });
});
