/**
 * A map picture of your own (1.1.29, UX review 2.17): the places to pin on a map, a local map joined to its place's
 * pin, a map's larger map changed without making a circle, and every pin shown to players at once.
 */
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { usefulPlacement } from '../server/src/repo/maps.js';

function library() {
  const ctx = tempContext();
  const gm = createApp(ctx);
  const made = async (name: string, type: string, extra: Record<string, unknown> = {}) =>
    (
      (
        await request(gm)
          .post('/api/entities')
          .send({ name, type, realm: 'world', ...extra })
      ).body as { id: string }
    ).id;
  const map = async (body: Record<string, unknown>) => (await request(gm).post('/api/maps').send(body)).body as { id: number; joined: { pin: string; map: string } | null };
  return { ctx, gm, made, map };
}

type Row = { id: string; name: string; placement: string[]; elsewhere: string[] };

describe('the places to pin on a map', () => {
  it('lists places with no pin on this map, those pinned on another map last and named with it', async () => {
    const { gm, made, map } = library();
    const mill = await made('Harrowmere', 'settlement');
    const tarn = await made('Glass Tarn', 'landmark');
    const vale = await map({ name: 'The Vale of Amber' });
    const town = await map({ name: 'Harrowmere town' });
    await request(gm).post('/api/markers').send({ map_id: vale.id, entity_id: mill, x: 10, y: 10 });
    const onTown = (await request(gm).get(`/api/maps/unplaced?map_id=${town.id}`)).body as Row[];
    expect(onTown.map((r) => r.id)).toEqual([tarn, mill]);
    expect(onTown[1].elsewhere).toEqual(['The Vale of Amber']);
    const onVale = (await request(gm).get(`/api/maps/unplaced?map_id=${vale.id}`)).body as Row[];
    expect(onVale.map((r) => r.id)).toEqual([tarn]);
    // Without a map, as before: places with no pin anywhere.
    expect(((await request(gm).get('/api/maps/unplaced')).body as Row[]).map((r) => r.id)).toEqual([tarn]);
  });

  it("keeps to the map's realm unless all are asked for", async () => {
    const { gm, made } = library();
    const here = await made('Harrowmere', 'settlement');
    const isles = (await request(gm).post('/api/realms').send({ name: 'The Sunken Isles', kind: 'continent', parent_id: 'world' })).body as { id: string };
    const there = await made('Faraway', 'settlement', { realm: isles.id });
    const inWorld = ((await request(gm).get('/api/maps/unplaced?realm=world')).body as Row[]).map((r) => r.id);
    expect(inWorld).toContain(here);
    expect(inWorld).not.toContain(there);
    expect(((await request(gm).get('/api/maps/unplaced')).body as Row[]).map((r) => r.id)).toEqual(expect.arrayContaining([here, there]));
  });

  it("leaves out a placement that is empty or the worldbook's filler", () => {
    expect(usefulPlacement('east of the river')).toBe(true);
    expect(usefulPlacement('')).toBe(false);
    expect(usefulPlacement('  ')).toBe(false);
    expect(usefulPlacement('UNDEFINED unless described above')).toBe(false);
  });
});

describe('a local map', () => {
  it("is joined to its place's pin on the larger map when made", async () => {
    const { gm, made, map } = library();
    const mill = await made('Harrowmere', 'settlement');
    const vale = await map({ name: 'The Vale of Amber' });
    const pin = (await request(gm).post('/api/markers').send({ map_id: vale.id, entity_id: mill, x: 10, y: 10 })).body as { id: number };
    const town = await map({ name: 'Harrowmere town', parent_map_id: vale.id, entity_id: mill });
    expect(town.joined).toEqual({ pin: 'Harrowmere', map: 'The Vale of Amber' });
    expect((await request(gm).get(`/api/markers/${pin.id}`)).body.child_map_id).toBe(town.id);
    // A second map of the same place does not take the pin from the first.
    const again = await map({ name: 'Harrowmere by night', parent_map_id: vale.id, entity_id: mill });
    expect(again.joined).toBeNull();
    expect((await request(gm).get(`/api/markers/${pin.id}`)).body.child_map_id).toBe(town.id);
  });

  it('is joined when its larger map or record is set later, and is not joined with neither', async () => {
    const { gm, made, map } = library();
    const mill = await made('Harrowmere', 'settlement');
    const vale = await map({ name: 'The Vale of Amber' });
    const pin = (await request(gm).post('/api/markers').send({ map_id: vale.id, entity_id: mill, label: 'Mill town', x: 10, y: 10 })).body as { id: number };
    const town = await map({ name: 'Harrowmere town', entity_id: mill });
    expect(town.joined).toBeNull();
    const set = await request(gm).patch(`/api/maps/${town.id}`).send({ parent_map_id: vale.id });
    expect(set.status).toBe(200);
    expect(set.body.joined).toEqual({ pin: 'Mill town', map: 'The Vale of Amber' });
    expect((await request(gm).get(`/api/markers/${pin.id}`)).body.child_map_id).toBe(town.id);
  });
});

describe("a map's settings", () => {
  it('renames a map, and refuses to make it part of itself or of its own local map', async () => {
    const { gm, map } = library();
    const vale = await map({ name: 'Ambervale: the world' });
    const town = await map({ name: 'Harrowmere town', parent_map_id: vale.id });
    const street = await map({ name: 'Mill Street', parent_map_id: town.id });
    expect((await request(gm).patch(`/api/maps/${vale.id}`).send({ name: 'The Vale of Amber' })).body.name).toBe('The Vale of Amber');
    expect((await request(gm).patch(`/api/maps/${vale.id}`).send({ parent_map_id: vale.id })).status).toBe(400);
    const circle = await request(gm).patch(`/api/maps/${vale.id}`).send({ parent_map_id: street.id });
    expect(circle.status).toBe(400);
    expect(circle.body.error).toMatch(/part of itself/);
    expect((await request(gm).patch(`/api/maps/${street.id}`).send({ parent_map_id: vale.id })).status).toBe(200);
    expect((await request(gm).patch(`/api/maps/${street.id}`).send({ parent_map_id: null })).body.parent_map_id).toBeNull();
  });

  it('shows every pin on a map to players at once', async () => {
    const { gm, map } = library();
    const vale = await map({ name: 'The Vale of Amber' });
    const other = await map({ name: 'Elsewhere' });
    for (const label of ['Glass Tarn', 'Port Sable']) await request(gm).post('/api/markers').send({ map_id: vale.id, label, x: 1, y: 1 });
    await request(gm).post('/api/markers').send({ map_id: other.id, label: 'Kept back', x: 1, y: 1 });
    const r = await request(gm).post(`/api/maps/${vale.id}/show-pins`);
    expect(r.body).toEqual({ shown: 2 });
    const pins = (await request(gm).get(`/api/markers?map_id=${vale.id}`)).body as { hidden: boolean }[];
    expect(pins.every((p) => !p.hidden)).toBe(true);
    expect(((await request(gm).get(`/api/markers?map_id=${other.id}`)).body as { hidden: boolean }[])[0].hidden).toBe(true);
    await request(gm).patch(`/api/maps/${vale.id}`).send({ player_visible: true });
    const players = (await request(gm).get('/api/player/maps')).body as { name: string; markers: unknown[] }[];
    expect(players.find((m) => m.name === 'The Vale of Amber')?.markers.length).toBe(2);
  });
});
