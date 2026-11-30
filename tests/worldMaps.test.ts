/** World maps drawn by the app, kept (1.1.1): an Atlas map with what it was made from beside it, and pins to its records. */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { exportJson } from '../server/src/backup/exporter.js';
import { NEW_WORLD, makeWorld, type KeptWorld } from '../shared/world/index.js';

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

async function setup() {
  const ctx = tempContext();
  const gm = createApp(ctx);
  const made = async (name: string, type: string) => ((await request(gm).post('/api/entities').send({ name, type, realm: 'world' })).body as { id: string }).id;
  const [refuge, marches, gone] = [await made('Hollow Refuge', 'settlement'), await made('The Hollow Marches', 'region'), await made('A place since archived', 'settlement')];
  ctx.db.prepare('UPDATE entities SET archived = 1 WHERE id = ?').run(gone);
  const kept: KeptWorld = {
    settings: { ...NEW_WORLD, names: { lands: [], realms: ['The Hollow Marches'], towns: ['Hollow Refuge', 'Somewhere'], sea: '' } },
    title: 'Ostmark',
    borders: true,
    roads: false,
    links: { lands: [], realms: [marches], towns: [refuge, gone], sea: null },
  };
  const keep = (world: unknown, map?: number, image = png(400, 225)) => {
    const r = request(gm).post('/api/world-maps').field('world', JSON.stringify(world));
    return (map == null ? r : r.field('map', String(map))).attach('image', image, 'world.png');
  };
  return { ctx, gm, kept, keep, refuge, marches };
}

describe('a drawn world map, kept', () => {
  it('becomes an Atlas map for the GM alone, with a pin on each part that is a record', async () => {
    const { gm, kept, keep, refuge, marches } = await setup();
    const r = await keep(kept);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ map: { name: 'Ostmark' }, updated: false, pins: 2 });
    const id = r.body.map.id as number;
    const detail = (await request(gm).get(`/api/maps/${id}/detail`)).body;
    expect(detail.map).toMatchObject({ name: 'Ostmark', kind: 'image', width: 400, height: 225, player_visible: false });
    expect(detail.drawn).toBe(true);
    // Where the pins are comes from the map itself: the city where it stands, the realm where it is named.
    const world = makeWorld(kept.settings);
    const city = detail.markers.find((m: { entity_id: string }) => m.entity_id === refuge);
    expect(city).toMatchObject({ label: 'Hollow Refuge', category: 'world', hidden: true, x: Math.round((world.towns[0].x / 2000) * 400), y: Math.round((1 - world.towns[0].y / 1126) * 225) });
    expect(detail.markers.find((m: { entity_id: string }) => m.entity_id === marches)).toMatchObject({ label: 'THE HOLLOW MARCHES', category: 'world' });
    // What it was made from comes back as it was kept.
    expect((await request(gm).get(`/api/maps/${id}/world`)).body.kept).toEqual(kept);
  });

  it('is drawn again in place: the same map, a new picture, its own pins replaced and the GM’s left', async () => {
    const { ctx, gm, kept, keep, refuge } = await setup();
    const id = (await keep(kept)).body.map.id as number;
    const first = (await request(gm).get(`/api/maps/${id}/detail`)).body.map.image_file as string;
    await request(gm).post('/api/markers').send({ map_id: id, label: 'A camp of my own', x: 10, y: 10 });
    const again = await keep({ ...kept, title: 'Ostmark, redrawn', links: { ...kept.links, realms: [null] } }, id, png(800, 450));
    expect(again.body).toMatchObject({ map: { id, name: 'Ostmark, redrawn' }, updated: true, pins: 1 });
    const detail = (await request(gm).get(`/api/maps/${id}/detail`)).body;
    expect(detail.map).toMatchObject({ width: 800, height: 450 });
    expect(detail.markers.map((m: { label: string }) => m.label).sort()).toEqual(['A camp of my own', 'Hollow Refuge']);
    expect(detail.markers.find((m: { entity_id: string }) => m.entity_id === refuge).x).toBeGreaterThan(400 * 0.2);
    // The old picture is gone from the library's folder, and the new one is there.
    expect(fs.existsSync(path.join(ctx.paths.uploadsDir, first))).toBe(false);
    expect(fs.existsSync(path.join(ctx.paths.uploadsDir, detail.map.image_file))).toBe(true);
    expect((await request(gm).get('/api/maps')).body).toHaveLength(1);
  });

  it('is told apart from a map that was brought in, and goes with its map', async () => {
    const { ctx, gm, kept, keep } = await setup();
    const own = ((await request(gm).post('/api/maps').send({ name: 'A map I brought', kind: 'image' })).body as { id: number }).id;
    expect((await request(gm).get(`/api/maps/${own}/world`)).body).toEqual({ kept: null });
    expect((await request(gm).get(`/api/maps/${own}/detail`)).body.drawn).toBe(false);
    // A map that was brought in is not drawn over.
    expect((await keep(kept, own)).status).toBe(404);
    expect((await request(gm).get('/api/maps/999/world')).status).toBe(404);
    const id = (await keep(kept)).body.map.id as number;
    expect(JSON.stringify(exportJson(ctx.db))).toContain('"world_maps"');
    await request(gm).delete(`/api/maps/${id}`);
    expect(ctx.db.prepare('SELECT COUNT(*) AS n FROM world_maps').get()).toEqual({ n: 0 });
  });

  it('refuses what is not a map’s details or a PNG, and keeps nothing', async () => {
    const { ctx, gm, kept, keep } = await setup();
    const before = fs.readdirSync(ctx.paths.uploadsDir).length;
    expect((await keep({ ...kept, settings: { ...kept.settings, realms: 99 } })).status).toBe(400);
    expect((await keep({ ...kept, settings: { ...kept.settings, layout: 'cube' } })).status).toBe(400);
    expect((await keep({ ...kept, title: 'x'.repeat(41) })).status).toBe(400);
    expect((await keep(kept, undefined, Buffer.from('not a picture'))).status).toBe(400);
    expect((await request(gm).post('/api/world-maps').field('world', '{').attach('image', png(4, 4), 'w.png')).status).toBe(400);
    expect((await request(gm).post('/api/world-maps').field('world', JSON.stringify(kept))).status).toBe(400);
    expect((await request(gm).get('/api/maps')).body).toEqual([]);
    expect(fs.readdirSync(ctx.paths.uploadsDir).length).toBe(before);
  });
});
