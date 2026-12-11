/** The table display (v0.9.9, docs/BETA_PLAN.md B4): what the GM puts on the screen at the table. */
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { AppContext } from '../server/src/context.js';

/** Enough of a PNG for the app to know it's one. */
function png() {
  const b = Buffer.alloc(34);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(4, 16);
  b.writeUInt32BE(4, 20);
  return b;
}

async function table() {
  const ctx = tempContext();
  const gm = createApp(ctx);
  const camp = (await request(gm).post('/api/campaigns').send({ title: 'The Iron Crown' })).body as { id: number };
  await request(gm).put('/api/campaigns/active').send({ id: camp.id });
  const player = createApp(new AppContext(ctx.paths, 'player'));
  const shown = async () => (await request(player).get('/api/player/display')).body as { kind: string; [k: string]: unknown };
  const put = (body: object) => request(gm).put(`/api/campaigns/${camp.id}/display`).send(body);
  return { ctx, gm, player, camp, shown, put };
}

describe('the table display', () => {
  it('shows the title card until the GM chooses', async () => {
    const { gm, camp, shown } = await table();
    expect(await shown()).toMatchObject({ kind: 'title', title: 'The Iron Crown' });
    expect((await request(gm).get(`/api/campaigns/${camp.id}/display`)).body).toMatchObject({ display: { kind: 'title' }, maps: [], handouts: [] });
  });

  it('the title card carries the campaign’s own date, not today’s', async () => {
    const { ctx, camp, shown } = await table();
    ctx.db.prepare('UPDATE campaigns SET "current_date" = ? WHERE id = ?').run('Spring Equinox, 300 AB', camp.id);
    expect(await shown()).toEqual({ kind: 'title', title: 'The Iron Crown', date: 'Spring Equinox, 300 AB' });
  });

  it('a handout shown is a handout given; taken back, the title card returns', async () => {
    const { gm, camp, shown, put } = await table();
    const h = (await request(gm).post('/api/handouts').send({ campaign_id: camp.id, title: 'A sealed letter', body: 'Come at once.' })).body as { id: number };
    expect((await request(gm).get(`/api/campaigns/${camp.id}/display`)).body.handouts).toMatchObject([{ id: h.id, title: 'A sealed letter', pushed_at: null }]);
    expect((await put({ kind: 'handout', handout_id: h.id })).status).toBe(200);
    expect(await shown()).toEqual({ kind: 'handout', title: 'A sealed letter', body: 'Come at once.', image_file: null });
    // Players have it on their phones too.
    expect(((await request(gm).get(`/api/handouts/${h.id}`)).body as { pushed_at: string | null }).pushed_at).toBeTruthy();
    await request(gm).post(`/api/handouts/${h.id}/push`).send({ pushed: false });
    expect((await shown()).kind).toBe('title');
    expect((await put({ kind: 'handout', handout_id: 9999 })).status).toBe(404);
  });

  it('shows a map only once players can see it, and stops when they no longer can', async () => {
    const { gm, camp, shown, put } = await table();
    const map = (await request(gm).post('/api/maps').send({ name: 'The Vale' })).body as { id: number };
    expect((await put({ kind: 'map', map_id: map.id })).status).toBe(400);
    await request(gm).patch(`/api/maps/${map.id}`).send({ player_visible: true });
    expect((await request(gm).get(`/api/campaigns/${camp.id}/display`)).body.maps).toEqual([{ id: map.id, name: 'The Vale' }]);
    expect((await put({ kind: 'map', map_id: map.id })).status).toBe(200);
    expect(await shown()).toEqual({ kind: 'map', map_id: map.id, title: 'The Vale', nofog: false });
    await request(gm).patch(`/api/maps/${map.id}`).send({ player_visible: false });
    expect((await shown()).kind).toBe('title');
  });

  it('says how much of the map on the screen is found, and can show it whole (1.1.20, live-11)', async () => {
    const { gm, camp, shown, put } = await table();
    const map = (await request(gm).post('/api/maps').send({ name: 'The Vale' })).body as { id: number };
    await request(gm).patch(`/api/maps/${map.id}`).send({ player_visible: true });
    const places: string[] = [];
    for (const name of ['Ashby', 'Brook', 'Cray', 'Dunmore', 'Elm']) {
      const e = (await request(gm).post('/api/entities').send({ name, type: 'settlement', realm: 'world', body: '' })).body as { id: string };
      places.push(e.id);
      expect((await request(gm).post('/api/markers').send({ map_id: map.id, entity_id: e.id, label: name, x: 10, y: 10, hidden: false })).status).toBe(200);
    }
    // A label with no record is not a place to find; a pin players can't see yet is (the GM marks it found in the Atlas).
    await request(gm).post('/api/markers').send({ map_id: map.id, label: 'Here be wolves', x: 5, y: 5, hidden: false });
    const hiddenPlace = (await request(gm).post('/api/entities').send({ name: 'Hollow', type: 'settlement', realm: 'world', body: '' })).body as { id: string };
    await request(gm).post('/api/markers').send({ map_id: map.id, entity_id: hiddenPlace.id, label: 'Hollow', x: 6, y: 6 });
    await put({ kind: 'map', map_id: map.id });
    const options = async () => (await request(gm).get(`/api/campaigns/${camp.id}/display`)).body as { found: { places: number; found: number; dark: boolean } | null };
    // No session running: the display shows no darkness.
    expect((await options()).found).toEqual({ places: 6, found: 0, dark: false });
    const s = (await request(gm).post('/api/sessions/next').send({ campaignId: camp.id })).body as { id: number };
    await request(gm).post(`/api/sessions/${s.id}/start`);
    await request(gm).post('/api/exploration/discover').send({ campaign_id: camp.id, map_id: map.id, entity_id: places[0] });
    expect((await options()).found).toEqual({ places: 6, found: 1, dark: true });
    // The whole map, no fog: kept with the map, and sent to the display.
    expect((await put({ kind: 'map', map_id: map.id, nofog: true })).status).toBe(200);
    expect(await shown()).toEqual({ kind: 'map', map_id: map.id, title: 'The Vale', nofog: true });
    expect((await request(gm).get(`/api/campaigns/${camp.id}/display`)).body.display).toEqual({ kind: 'map', map_id: map.id, nofog: true });
    // Nothing about a map when something else is on the screen.
    await put({ kind: 'title' });
    expect((await options()).found).toBeNull();
  });

  it('shows a record’s picture only if it is for players, on a record they know', async () => {
    const { gm, shown, put } = await table();
    const keep = (await request(gm).post('/api/entities').send({ name: 'Brennhold', type: 'settlement', realm: 'world', body: '## A first look\n\nA keep on a cliff.' })).body as { id: string };
    const pic = (await request(gm).post(`/api/entities/${keep.id}/images`).attach('image', png(), { filename: 'p.png', contentType: 'image/png' })).body as { id: number; file: string };
    // GM only, then for players but on a record they don't know: refused both times.
    expect((await put({ kind: 'picture', image_id: pic.id })).status).toBe(400);
    await request(gm).patch(`/api/entity-images/${pic.id}`).send({ player_visible: true, caption: 'From the sea' });
    expect((await put({ kind: 'picture', image_id: pic.id })).status).toBe(400);
    await request(gm).patch(`/api/entities/${keep.id}`).send({ revealed: true, reason: 'test' });
    expect((await put({ kind: 'picture', image_id: pic.id })).status).toBe(200);
    expect(await shown()).toEqual({ kind: 'picture', title: 'Brennhold', caption: 'From the sea', file: pic.file });
    // Unticked again: the display lets go of it.
    await request(gm).patch(`/api/entity-images/${pic.id}`).send({ player_visible: false });
    expect((await shown()).kind).toBe('title');
  });

  it('puts a battle map up in one go, shown to this campaign, never fogged, its pins as they were (1.1.30, plans-2)', async () => {
    const { ctx, gm, player, camp, shown, put } = await table();
    const inn = (await request(gm).post('/api/entities').send({ name: 'The Gilded Goose', type: 'building', realm: 'world', body: '' })).body as { id: string };
    const map = (await request(gm).post('/api/maps').send({ name: 'The Gilded Goose: battle map' })).body as { id: number };
    const pin = (await request(gm).post('/api/markers').send({ map_id: map.id, label: '1. Common room', x: 10, y: 10, category: 'plan' })).body as { id: number };
    ctx.db.prepare('INSERT INTO place_plans (entity_id, settings, map_id) VALUES (?, ?, ?)').run(inn.id, '{}', map.id);
    // Hidden from players: refused, unless asked to show it as it goes up.
    expect((await put({ kind: 'map', map_id: map.id })).status).toBe(400);
    expect((await put({ kind: 'map', map_id: 9999, reveal: true })).status).toBe(404);
    expect((await put({ kind: 'map', map_id: map.id, reveal: true })).status).toBe(200);
    // Shown to this campaign only, not to everyone; what is kept is the choice, not the asking.
    expect((ctx.db.prepare('SELECT player_visible v FROM maps WHERE id = ?').get(map.id) as { v: number }).v).toBe(0);
    expect((await request(gm).get(`/api/campaigns/${camp.id}/display`)).body).toMatchObject({ display: { kind: 'map', map_id: map.id }, maps: [{ id: map.id, battle_map: true }] });
    expect((await request(gm).get(`/api/campaigns/${camp.id}/display`)).body.display.reveal).toBeUndefined();
    // With a session live, a battle map is still drawn without fog, on the display and in the handbook.
    const s = (await request(gm).post('/api/sessions/next').send({ campaignId: camp.id })).body as { id: number };
    await request(gm).post(`/api/sessions/${s.id}/start`);
    expect(await shown()).toEqual({ kind: 'map', map_id: map.id, title: 'The Gilded Goose: battle map', nofog: true });
    expect((await request(gm).get(`/api/campaigns/${camp.id}/display`)).body.found).toEqual({ places: 0, found: 0, dark: false });
    const theirs = ((await request(player).get('/api/player/maps')).body as { id: number; exploration: unknown; markers: { id: number }[] }[]).find((m) => m.id === map.id);
    expect(theirs?.exploration).toBeNull();
    // Its numbered pins stay hidden, as the players' copy has no numbers.
    expect(theirs?.markers.some((m) => m.id === pin.id)).toBe(false);
    // The GM's map says what record it was made from.
    expect((await request(gm).get(`/api/maps/${map.id}/detail`)).body.battle_map_of).toBe(inn.id);
    // Where the party is (1.1.30): nowhere yet for this campaign, with no tables for it.
    expect((await request(gm).get(`/api/campaigns/${camp.id}/where`)).body).toEqual({ place: null, label: '', region: null, level: 1, tables: [] });
    expect((await request(gm).get('/api/campaigns/9999/where')).status).toBe(404);
  });

  it('reveals a record and its picture as the picture goes up, when asked (1.1.30, plans-9)', async () => {
    const { gm, shown, put } = await table();
    const inn = (await request(gm).post('/api/entities').send({ name: 'The Gilded Goose', type: 'building', realm: 'world', body: '' })).body as { id: string };
    const pic = (await request(gm).post(`/api/entities/${inn.id}/images`).attach('image', png(), { filename: 'p.png', contentType: 'image/png' })).body as { id: number; file: string };
    const refused = await put({ kind: 'picture', image_id: pic.id });
    expect(refused.status).toBe(400);
    expect(refused.body.error ?? refused.text).toMatch(/Players see it/);
    await request(gm).patch(`/api/entity-images/${pic.id}`).send({ player_visible: true });
    expect(JSON.stringify((await put({ kind: 'picture', image_id: pic.id })).body)).toMatch(/Reveal to players tab/);
    await request(gm).patch(`/api/entity-images/${pic.id}`).send({ player_visible: false });
    expect((await put({ kind: 'picture', image_id: pic.id, reveal: true })).status).toBe(200);
    expect(await shown()).toMatchObject({ kind: 'picture', title: 'The Gilded Goose', file: pic.file });
    // Revealed to this campaign, not to everyone; the picture is for players now.
    expect(((await request(gm).get(`/api/entities/${inn.id}`)).body as { entity: { revealed: boolean } }).entity.revealed).toBeFalsy();
    expect(((await request(gm).get(`/api/entities/${inn.id}/images`)).body as { player_visible: boolean }[])[0].player_visible).toBe(true);
    expect((await put({ kind: 'picture', image_id: 9999, reveal: true })).status).toBe(404);
  });

  it('is each campaign’s own, and the GM’s routes aren’t on the table server', async () => {
    const { ctx, gm, player, camp, put } = await table();
    const other = (await request(gm).post('/api/campaigns').send({ title: 'Elsewhere' })).body as { id: number };
    const h = (await request(gm).post('/api/handouts').send({ campaign_id: other.id, title: 'Theirs' })).body as { id: number };
    // Another campaign's handout can't be put on this one's display.
    expect((await put({ kind: 'handout', handout_id: h.id })).status).toBe(404);
    await request(gm).put(`/api/campaigns/${other.id}/display`).send({ kind: 'handout', handout_id: h.id });
    await request(gm).get(`/api/campaigns/${other.id}/overview`);
    const code = (ctx.db.prepare('SELECT handbook_code c FROM campaigns WHERE id = ?').get(other.id) as { c: string | null }).c;
    if (code) expect((await request(player).get(`/api/player/c/${code}/display`)).body).toMatchObject({ kind: 'handout', title: 'Theirs' });
    expect((await request(player).get('/api/player/display')).body).toMatchObject({ kind: 'title', title: 'The Iron Crown' });
    expect((await request(player).put(`/api/campaigns/${camp.id}/display`).send({ kind: 'title' })).status).toBe(404);
    expect((await put({ kind: 'nonsense' })).status).toBe(400);
  });
});
