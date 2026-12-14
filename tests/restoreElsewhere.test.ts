/**
 * Restore on another computer (1.1.36, release plan step 4, data safety drills). A library with something of
 * everything in it (records, their pictures, an Atlas map, a drawn world map, a battle map, a campaign with its
 * characters, a handout and its handbook) is backed up in one data folder and brought back in a fresh one somewhere
 * else, as a new computer would have it: under another user's folder, with spaces and accents in the path. All of it
 * comes back, the same to the byte, and nothing in it points at the folder it came from.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import AdmZip from 'adm-zip';
import { tempDir } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { resolvePaths } from '../server/src/config.js';
import { AppContext } from '../server/src/context.js';
import { TABLES } from '../server/src/backup/exporter.js';
import { NEW_WORLD, type KeptWorld } from '../shared/world/index.js';
import { makePlan } from '../shared/plan/index.js';

/** A PNG of a given size, all one colour (`shade` tells pictures apart). */
function png(w: number, h: number, shade = 0): Buffer {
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
    chunk('IDAT', zlib.deflateSync(Buffer.alloc((w * 3 + 1) * h, shade))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const binary = (res: request.Response, cb: (e: Error | null, b: Buffer) => void) => {
  const chunks: Buffer[] = [];
  res.on('data', (c: Buffer) => chunks.push(c));
  res.on('end', () => cb(null, Buffer.concat(chunks)));
};

/** A data folder on "another computer": somewhere else, under a name with spaces and accents in it. */
function elsewhere(): string {
  const dir = path.join(tempDir('wk-other-'), 'Users', 'Zoë Brennan', 'Application Data', 'The Worldkeeper');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Everything the library holds, row for row (the database's own bookkeeping and what is only this computer's left out). */
function contents(ctx: AppContext) {
  const out: Record<string, unknown[]> = {};
  for (const t of TABLES) {
    if (t === 'recent_views') continue;
    let rows = ctx.db.prepare(`SELECT * FROM ${t}`).all() as Record<string, unknown>[];
    // Which update notice was said, and when, is the computer's, not the world's.
    if (t === 'settings') rows = rows.filter((r) => !['upgrade_notice'].includes(String(r.key)));
    // What comes with the app is written afresh each time a library opens: when it was, is not the GM's.
    rows = rows.map((r) => (r.origin === 'builtin' ? { ...r, updated_at: null } : r));
    out[t] = rows;
  }
  return out;
}

/** Every text in the database, to look for a path in. */
function everyText(ctx: AppContext): string {
  const tables = (ctx.db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).all() as { name: string }[]).map((t) => t.name);
  const parts: string[] = [];
  for (const t of tables) {
    try {
      for (const r of ctx.db.prepare(`SELECT * FROM "${t}"`).all() as Record<string, unknown>[]) for (const v of Object.values(r)) if (typeof v === 'string') parts.push(v);
    } catch {
      /* a virtual table's shadow */
    }
  }
  return parts.join('\n');
}

const pictures = (ctx: AppContext) =>
  Object.fromEntries(
    fs
      .readdirSync(ctx.paths.uploadsDir)
      .sort()
      .map((f) => [f, fs.readFileSync(path.join(ctx.paths.uploadsDir, f)).toString('base64')]),
  );

/** A library with something of everything in it. */
async function richLibrary() {
  const ctx = new AppContext(resolvePaths(tempDir('wk-home-')));
  const gm = createApp(ctx);
  const make = async (o: Record<string, unknown>) => {
    const r = await request(gm)
      .post('/api/entities')
      .send({ realm: 'world', ...o });
    expect(r.status).toBe(200);
    return r.body as { id: string };
  };
  // Records, linked to each other, one of them with two pictures.
  const town = await make({ name: 'Saltmere', type: 'settlement', body: '## A first look\n\nA harbour town.\n\n## Secrets (GM only)\n\nSmugglers.' });
  const keeper = await make({ name: 'Old Hob', type: 'npc', parent_id: town.id, body: `Keeps the light at Saltmere [${town.id}].` });
  const vault = await make({ name: 'The Sunken Vault', type: 'dungeon', parent_id: town.id });
  for (const [i, caption] of ['The harbour at dawn', 'The lighthouse'].entries())
    expect(
      (
        await request(gm)
          .post(`/api/entities/${town.id}/images`)
          .field('caption', caption)
          .attach('image', png(8, 6, 10 + i), { filename: 'p.png', contentType: 'image/png' })
      ).status,
    ).toBe(200);
  // An Atlas map with its picture and a pin.
  const map = (await request(gm).post('/api/maps').send({ name: 'The Coast' })).body as { id: number };
  expect(
    (
      await request(gm)
        .post(`/api/maps/${map.id}/image`)
        .attach('image', png(40, 30, 40), { filename: 'coast.png', contentType: 'image/png' })
    ).status,
  ).toBe(200);
  expect((await request(gm).post('/api/markers').send({ map_id: map.id, entity_id: town.id, label: 'Saltmere', x: 10, y: 12 })).status).toBe(200);
  // A world map drawn by the app.
  const kept: KeptWorld = {
    settings: { ...NEW_WORLD, names: { lands: [], realms: [], towns: ['Saltmere'], sea: '' } },
    title: 'Ostmark',
    borders: true,
    roads: false,
    links: { lands: [], realms: [], towns: [town.id], sea: null },
  };
  expect(
    (
      await request(gm)
        .post('/api/world-maps')
        .field('world', JSON.stringify(kept))
        .attach('image', png(400, 225, 60), 'world.png')
    ).status,
  ).toBe(200);
  // A battle map of the vault, kept and made a map.
  const info = (await request(gm).get(`/api/entities/${vault.id}/plan`)).body;
  await request(gm).put(`/api/entities/${vault.id}/plan`).send(info.suggested);
  const plan = makePlan(info.suggested);
  const battle = await request(gm)
    .post(`/api/entities/${vault.id}/plan/map`)
    .field('plan', JSON.stringify({ squares: plan.w, feet: plan.feet, areas: plan.areas.map((a) => ({ n: a.n, name: a.name, x: a.x, y: a.y })) }))
    .attach('image', png(plan.w * 10, plan.h * 10, 80), { filename: 'plan.png', contentType: 'image/png' });
  expect(battle.status).toBe(200);
  // A campaign, its characters (one with a portrait), a session, a handout with a picture, and its handbook.
  const camp = (await request(gm).post('/api/campaigns').send({ title: 'The Loose Thread' })).body as { id: number };
  const kit = (await request(gm).post('/api/characters').send({ campaign_id: camp.id, name: 'Kit' })).body as { id: number };
  await request(gm).post('/api/characters').send({ campaign_id: camp.id, name: 'Brakka' });
  const portrait = `data:image/png;base64,${png(6, 6, 120).toString('base64')}`;
  expect((await request(gm).post(`/api/characters/${kit.id}/portrait`).send({ image: portrait })).status).toBe(200);
  expect((await request(gm).post('/api/sessions').send({ campaign_id: camp.id, number: 1, title: 'Into the vault' })).status).toBe(200);
  const handout = (await request(gm).post('/api/handouts').send({ campaign_id: camp.id, title: 'A torn letter' })).body as { id: number };
  expect(
    (
      await request(gm)
        .post(`/api/handouts/${handout.id}/image`)
        .attach('image', png(5, 7, 160), { filename: 'letter.png', contentType: 'image/png' })
    ).status,
  ).toBe(200);
  const code = (await request(gm).get(`/api/campaigns/${camp.id}/handbook`)).body.code as string;
  expect(code).toBeTruthy();
  expect(
    (
      await request(gm)
        .post(`/api/entities/${town.id}/reveals`)
        .send({ campaign_id: camp.id, sections: ['A first look'] })
    ).status,
  ).toBe(200);
  ctx.db.prepare('UPDATE entities SET revealed = 1 WHERE id = ?').run(keeper.id);
  return { ctx, gm, town, keeper, vault, camp, kit, code, map };
}

/** What the table shows of the campaign at its handbook address. */
async function handbook(ctx: AppContext, code: string) {
  const table = createApp(new AppContext(ctx.paths, 'player'));
  const list = await request(table).get(`/api/player/c/${code}/entities`);
  expect(list.status).toBe(200);
  return ((Array.isArray(list.body) ? list.body : list.body.entities) as { name: string }[]).map((e) => e.name).sort();
}

describe('a backup restored on another computer', () => {
  it('brings back every record, picture, map, battle map, campaign, character and handbook, pointing at nothing of the old computer', async () => {
    const home = await richLibrary();
    const before = contents(home.ctx);
    const picturesBefore = pictures(home.ctx);
    // Pictures of records, the Atlas map, the world map, the battle map, the portrait and the handout.
    expect(Object.keys(picturesBefore).length).toBeGreaterThanOrEqual(7);
    const shownBefore = await handbook(home.ctx, home.code);
    expect(shownBefore).toContain('Old Hob');

    // Backed up, and the file carried away (downloaded) to the other computer.
    const made = (await request(home.gm).post('/api/backups').send({ reason: 'manual' }).expect(200)).body as { file: string };
    const file = (await request(home.gm).get(`/api/backups/${made.file}`).buffer(true).parse(binary)).body as Buffer;
    expect(file.length).toBeGreaterThan(1000);
    // Nothing in the backup names the folder it was made in.
    const root = home.ctx.paths.rootDir;
    expect(file.includes(Buffer.from(root))).toBe(false);
    expect(new AdmZip(file).getEntries().some((e) => e.entryName.includes(os.tmpdir()))).toBe(false);

    // The other computer: a new installation, its first library still empty.
    const there = new AppContext(resolvePaths(elsewhere()));
    const gm = createApp(there);
    const r = await request(gm).post('/api/backups/restore-upload').attach('backup', file, made.file);
    expect(r.status, JSON.stringify(r.body)).toBe(200);

    // Everything, row for row, and every picture, byte for byte.
    expect(contents(there)).toEqual(before);
    expect(pictures(there)).toEqual(picturesBefore);
    // Nothing points at the old computer's folder.
    expect(everyText(there)).not.toContain(root);
    expect(everyText(there)).not.toContain(path.basename(root));
    // And the app shows it: the records, the maps with their pictures, the campaign, its characters and handbook.
    expect(((await request(gm).get('/api/entities')).body as { name: string }[]).map((e) => e.name).sort()).toEqual(['Old Hob', 'Saltmere', 'The Sunken Vault']);
    const maps = (await request(gm).get('/api/maps')).body as { id: number; name: string; image_file: string | null }[];
    expect(maps.map((m) => m.name).sort()).toEqual(['Ostmark', 'The Coast', 'The Sunken Vault: battle map']);
    for (const m of maps) expect((await request(gm).get(`/api/uploads/${m.image_file}`)).status).toBe(200);
    const images = (await request(gm).get(`/api/entities/${home.town.id}/images`)).body as { file: string; caption: string }[];
    expect(images.map((i) => i.caption)).toEqual(['The harbour at dawn', 'The lighthouse']);
    for (const i of images) expect((await request(gm).get(`/api/uploads/${i.file}`)).status).toBe(200);
    const detail = (await request(gm).get(`/api/maps/${home.map.id}/detail`)).body as { markers: { label: string }[] };
    expect(detail.markers.map((m) => m.label)).toContain('Saltmere');
    const plan = (await request(gm).get(`/api/entities/${home.vault.id}/plan`)).body as { saved: unknown; map: { name: string } | null };
    expect(plan.saved).toBeTruthy();
    expect(plan.map?.name).toBe('The Sunken Vault: battle map');
    const chars = (await request(gm).get(`/api/characters?campaign_id=${home.camp.id}`)).body as { name: string; sheet?: string | { portrait?: string } }[];
    expect(chars.map((c) => c.name).sort()).toEqual(['Brakka', 'Kit']);
    expect(await handbook(there, home.code)).toEqual(shownBefore);
  });

  it('“back up everything” carries the same to another computer, as libraries of its own', async () => {
    const home = await richLibrary();
    const before = contents(home.ctx);
    const picturesBefore = pictures(home.ctx);
    const file = (await request(home.gm).get('/api/libraries/everything').buffer(true).parse(binary)).body as Buffer;
    expect(file.includes(Buffer.from(home.ctx.paths.rootDir))).toBe(false);

    const there = new AppContext(resolvePaths(elsewhere()));
    const gm = createApp(there);
    const r = await request(gm).post('/api/libraries/everything').attach('file', file, 'everything.zip');
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const added = (r.body.result.libraries as { id: string }[])[0];
    expect((await request(gm).post(`/api/libraries/${added.id}/open`)).status).toBe(200);
    expect(there.paths.rootDir).not.toBe(home.ctx.paths.rootDir);
    expect(contents(there)).toEqual(before);
    expect(pictures(there)).toEqual(picturesBefore);
    expect(everyText(there)).not.toContain(home.ctx.paths.rootDir);
    expect(await handbook(there, home.code)).toEqual(await handbook(home.ctx, home.code));
  });
});
