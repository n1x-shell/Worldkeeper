/**
 * Replacing a map's picture: a larger or smaller picture of the same shape moves every pin, outline, road and trail
 * stop to the same place on the new picture; a picture of another shape leaves them where they were.
 */
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { campaigns } from '../server/src/repo/campaigns.js';

// Only the header of a PNG of the given size: enough for the map's size.
const png = (w: number, h: number) => {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
};

async function mapWithParts() {
  const ctx = tempContext();
  const app = createApp(ctx);
  const map = (await request(app).post('/api/maps').send({ name: 'The Vale' })).body as { id: number };
  const first = await request(app).post(`/api/maps/${map.id}/image`).attach('image', png(2000, 1200), { filename: 'vale.png', contentType: 'image/png' });
  expect(first.status).toBe(200);
  expect(first.body.moved).toBe(false);
  const pin = (await request(app).post('/api/markers').send({ map_id: map.id, label: 'Mill', x: 1000, y: 600 })).body as { id: number };
  const road = (
    await request(app)
      .post('/api/shapes')
      .send({
        map_id: map.id,
        kind: 'route',
        points: [
          [200, 100],
          [1800, 1100],
        ],
      })
  ).body as { id: number };
  const c = campaigns.create(ctx.db, { title: 'Table' }) as { id: number };
  ctx.db.prepare('INSERT INTO map_travel (campaign_id, map_id, x, y) VALUES (?, ?, ?, ?)').run(c.id, map.id, 400, 300);
  const where = async () => {
    const d = (await request(app).get(`/api/maps/${map.id}/detail`)).body as { markers: { id: number; x: number; y: number }[]; shapes: { id: number; points: [number, number][] }[] };
    const stop = ctx.db.prepare('SELECT x, y FROM map_travel WHERE map_id = ?').get(map.id) as { x: number; y: number };
    return { pin: d.markers.find((m) => m.id === pin.id)!, road: d.shapes.find((s) => s.id === road.id)!.points, stop };
  };
  return { app, map, where };
}

describe('replacing a map picture', () => {
  it('moves everything on the map to fit a picture of the same shape', async () => {
    const { app, map, where } = await mapWithParts();
    const up = await request(app).post(`/api/maps/${map.id}/image`).attach('image', png(1000, 600), { filename: 'vale-small.png', contentType: 'image/png' });
    expect(up.status).toBe(200);
    expect(up.body.moved).toBe(true);
    expect(up.body.width).toBe(1000);
    const w = await where();
    expect([w.pin.x, w.pin.y]).toEqual([500, 300]);
    expect(w.road).toEqual([
      [100, 50],
      [900, 550],
    ]);
    expect([w.stop.x, w.stop.y]).toEqual([200, 150]);
  });

  it('leaves everything where it was for a picture of another shape', async () => {
    const { app, map, where } = await mapWithParts();
    const up = await request(app).post(`/api/maps/${map.id}/image`).attach('image', png(1000, 1000), { filename: 'square.png', contentType: 'image/png' });
    expect(up.status).toBe(200);
    expect(up.body.moved).toBe(false);
    const w = await where();
    expect([w.pin.x, w.pin.y]).toEqual([1000, 600]);
    expect(w.road[1]).toEqual([1800, 1100]);
    expect([w.stop.x, w.stop.y]).toEqual([400, 300]);
  });
});
