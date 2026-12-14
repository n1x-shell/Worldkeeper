/**
 * The security review of 1.1.36 (release plan step 4, docs/SECURITY.md): what someone on the network can reach on the
 * table, and what a file brought in can do. Each finding fixed then is held here, with the checks that already held.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import AdmZip from 'adm-zip';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { tempContext, tempDir } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { AppContext } from '../server/src/context.js';
import { forgetWrongCodes } from '../server/src/player/codeGuesses.js';
import { readPack } from '../server/src/repo/rulesPacks.js';
import { scanFivetools } from '../server/src/repo/fivetools.js';
import { budget, entryBytes, MB } from '../server/src/lib/zip.js';
import { stageRestore, createBackup } from '../server/src/backup/backup.js';
import { importInstallation } from '../server/src/backup/installation.js';
import { availablePacks, forgetPacks } from '../server/src/packs/registry.js';
import { readWorldbook } from '../server/src/packs/share.js';
import { applyMaps } from '../server/src/mapAdditions.js';
import { applyPictures } from '../server/src/additions.js';
import { readNotesZip } from '../server/src/import/notes.js';
import { sniffImage } from '../server/src/lib/images.js';
import { decodePicture } from '../server/src/repo/portraits.js';
import { createEntity } from '../server/src/repo/entities.js';

afterEach(() => forgetWrongCodes());

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('0000000d49484452000000100000001008060000001ff3ff61', 'hex'), Buffer.alloc(64)]);

/** A GM app, and the table beside it, with a campaign, a character and the built client's stand-in. */
async function table() {
  const ctx = tempContext();
  const gm = createApp(ctx);
  const camp = (await request(gm).post('/api/campaigns').send({ title: 'The Loose Thread' })).body as { id: number };
  const ch = (await request(gm).post('/api/characters').send({ campaign_id: camp.id, name: 'Wren', species: 'Human', class_name: 'Rogue', level: 3 })).body as { id: number };
  const page = (await request(gm).get(`/api/characters/${ch.id}/page`)).body as { code: string };
  const handbook = (await request(gm).get(`/api/campaigns/${camp.id}/handbook`)).body as { code: string };
  const site = tempDir();
  fs.writeFileSync(path.join(site, 'index.html'), '<!doctype html><title>app</title>');
  fs.writeFileSync(path.join(site, '.env'), 'SECRET=1');
  fs.writeFileSync(path.join(ctx.paths.uploadsDir, 'map-1-secret.png'), PNG);
  const player = createApp(new AppContext(ctx.paths, 'player'), { staticDir: site });
  return { ctx, gm, player, camp, ch, code: page.code, handbook: handbook.code };
}

describe('the table server, as anyone on the network meets it', () => {
  it('has none of the GM’s routes, and no file outside what players were given', async () => {
    const { player } = await table();
    for (const url of [
      '/api/entities',
      '/api/campaigns',
      '/api/backups',
      '/api/settings',
      '/api/table',
      '/api/libraries',
      '/api/uploads/map-1-secret.png',
      '/api/publish/settings',
      '/api/diagnostics',
    ])
      expect((await request(player).get(url)).status, url).toBe(404);
    // A picture no player was given, by its name, and every way of climbing out of the pictures folder.
    for (const url of [
      '/api/player/uploads/map-1-secret.png',
      '/api/player/uploads/..%2Fworldkeeper.db',
      '/api/player/uploads/..%2F..%2Fshared%2Fsecrets.json',
      '/api/player/uploads/%2e%2e',
      '/api/player/uploads/x.svg',
    ])
      expect((await request(player).get(url)).status, url).toBe(404);
    // The pages: a hidden file is never sent, and a path that climbs is the handbook's page.
    expect((await request(player).get('/.env')).text).not.toContain('SECRET');
    expect((await request(player).get('/player/../../.env')).text).not.toContain('SECRET');
    expect((await request(player).get('/player/%2e%2e/%2e%2e/.env')).text).not.toContain('SECRET');
  });

  it('marks every answer, refusals too, as not to be framed, sniffed or read by other sites', async () => {
    const { player } = await table();
    for (const res of [await request(player).get('/player'), await request(player).get('/api/player/info'), await request(player).get('/api/player/info').set('Host', 'evil.example')]) {
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('DENY');
      expect(res.headers['cross-origin-resource-policy']).toBe('same-origin');
      expect(res.headers['referrer-policy']).toBe('no-referrer');
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    }
    const csp = String((await request(player).get('/player')).headers['content-security-policy']);
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    // No other site may read or write through a visitor's browser.
    const pre = await request(player).options('/api/player/info').set('Origin', 'http://evil.example').set('Access-Control-Request-Method', 'PATCH');
    expect(pre.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('refuses another site’s pages and another site’s name for it', async () => {
    const { player, code } = await table();
    expect((await request(player).patch(`/api/player/me/${code}`).set('Origin', 'http://evil.example').send({ notes: 'x' })).status).toBe(403);
    expect((await request(player).get('/api/player/info').set('Host', 'evil.example')).status).toBe(403);
    expect((await request(player).patch(`/api/player/me/${code}`).send({ notes: 'mine' })).status).toBe(200);
  });

  it('takes no more from a player than a portrait and a sheet', async () => {
    const { player, code } = await table();
    const big = await request(player)
      .patch(`/api/player/me/${code}`)
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ notes: 'x'.repeat(5 * MB) }));
    expect(big.status).toBe(413);
    expect(big.body.error).not.toMatch(/entity|payload/i);
  });

  it('lets a player change only what is theirs on their own page', async () => {
    const { player, code, ctx } = await table();
    expect(
      (
        await request(player)
          .patch(`/api/player/me/${code}`)
          .send({ character: { level: 20 } })
      ).status,
    ).toBe(400);
    expect((await request(player).patch(`/api/player/me/${code}`).send({ thinning: 6 })).status).toBe(400);
    const roll = (await request(player).post(`/api/player/me/${code}/roll`).send({ expression: '1d20', hidden: true })).body as { hidden: boolean };
    expect(roll.hidden).toBe(false);
    expect((await request(player).post(`/api/player/me/${code}/roll`).send({ expression: '100000d100000' })).status).toBe(400);
    expect((ctx.db.prepare('SELECT level FROM characters').get() as { level: number }).level).toBe(3);
  });

  it('makes a device that guesses codes wait, whatever code it tries next, until the table is closed', async () => {
    const { player, gm, code, handbook } = await table();
    expect((await request(player).get(`/api/player/c/${handbook}/info`)).status).toBe(200);
    for (let i = 0; i < 15; i++) {
      expect((await request(player).get(`/api/player/c/ZZZZ${String(i).padStart(4, '2').replace(/[01]/g, '3')}/info`)).status).toBe(404);
      expect((await request(player).get(`/api/player/me/QQQQ${String(i).padStart(4, '2').replace(/[01]/g, '3')}`)).status).toBe(404);
    }
    // Thirty wrong: now even the right codes wait.
    const wait = await request(player).get(`/api/player/c/${handbook}/info`);
    expect(wait.status).toBe(429);
    expect(wait.body.error).toMatch(/Wait ten minutes/);
    expect((await request(player).get(`/api/player/me/${code}`)).status).toBe(429);
    expect((await request(player).get(`/api/player/C/${handbook}/info`)).status).toBe(429);
    // What needs no code is still answered.
    expect((await request(player).get('/api/player/info')).status).toBe(200);
    // The GM's own app asks no one for codes, and so never makes anyone wait.
    expect((await request(gm).get(`/api/player/me/${code}`)).status).toBe(200);
    // Closing the table forgives.
    forgetWrongCodes();
    expect((await request(player).get(`/api/player/c/${handbook}/info`)).status).toBe(200);
  });

  it('tells a player only that something went wrong, never what (the GM still sees it)', async () => {
    const { player, gm, ctx } = await table();
    ctx.db.exec('DROP TABLE map_markers');
    const res = await request(player).get('/api/player/maps');
    if (res.status === 500) {
      expect(res.body.error).toBe('Something went wrong on the GM’s computer. Try again, or tell your GM.');
      expect((await request(gm).get('/api/player/maps')).body.error).toMatch(/map_markers/);
    }
    // Either it failed, and said so plainly, or nothing in it needed that table: never the library's insides.
    expect(JSON.stringify(res.body)).not.toMatch(/sqlite|no such table|[A-Za-z]:\\|\/tmp\//i);
  });

  it('keeps a name with SQL and HTML in it as the words it is', async () => {
    const { ctx, player } = await table();
    const name = `Robert'); DROP TABLE entities;-- <script>alert(1)</script><img src=x onerror=alert(2)>`;
    createEntity(ctx.db, { id: 'SET-0001', name, type: 'settlement', realm: 'world', canon_status: 'CANON', aliases: [], tags: [], fields: [], body: '## A first look\n\nMills.', notes: '' } as never);
    ctx.db.prepare('UPDATE entities SET revealed = 1').run();
    const list = (await request(player).get('/api/player/entities')).body as { name: string }[];
    expect(list.map((e) => e.name)).toEqual([name]);
    expect((await request(player).get(`/api/player/search?q=${encodeURIComponent("'); DROP")}`)).body).toHaveLength(1);
    expect((ctx.db.prepare('SELECT COUNT(*) n FROM entities').get() as { n: number }).n).toBe(1);
  });
});

describe('what a file brought in can do', () => {
  /** A ZIP entry that says it is `size` bytes and must not be read. */
  const liar = (size: number) => ({
    entryName: 'pack/huge.md',
    header: { size },
    getData: () => {
      throw new Error('read a file that says it is too large');
    },
  });

  it('never unpacks a file that says it is larger than its kind ever is (a ZIP bomb)', () => {
    expect(() => entryBytes(liar(3 * 1024 * MB) as never, 8 * MB, 'That pack')).toThrow(/too large to read \(pack\/huge\.md\)/);
    const read = budget(10 * MB, 'That pack');
    const small = { entryName: 'a.md', header: { size: 6 * MB }, getData: () => Buffer.alloc(1) };
    read(small as never, 8 * MB);
    expect(() => read(small as never, 8 * MB)).toThrow(/more than can be read at once/);
  });

  it('refuses a rules pack or a 5etools copy with a file bigger than any page of rules', () => {
    const pack = new AdmZip();
    pack.addFile('pack/pack.md', Buffer.from('Pack: Bomb\n'));
    pack.addFile('pack/spells/a.md', Buffer.alloc(9 * MB, 0x20));
    expect(() => readPack(pack.toBuffer())).toThrow(/too large to read/);
    const copy = new AdmZip();
    copy.addFile('data/races.json', Buffer.alloc(65 * MB, 0x20));
    expect(() => scanFivetools(copy.toBuffer())).toThrow(/too large to read/);
  });

  it('restores from a backup only pictures with plain names', () => {
    const ctx = tempContext();
    const zip = new AdmZip(fs.readFileSync(path.join(ctx.paths.backupsDir, createBackup(ctx.db, ctx.paths).file)));
    zip.addFile('uploads/map-1.png', PNG);
    zip.addFile('uploads/.hidden', Buffer.from('x'));
    const staged = stageRestore(ctx.paths, zip.toBuffer());
    expect(staged.uploads.map((u) => u.name)).toEqual(['map-1.png']);
  });

  it('takes from a "back up everything" file no pack with a built-in pack’s id, and no pack’s patterns', () => {
    const ctx = tempContext();
    const zip = new AdmZip();
    zip.addFile('manifest.json', Buffer.from(JSON.stringify({ app: 'worldkeeper-installation', format: 1, libraries: [] })));
    zip.addFile('shared/packs/worldkeeper/pack.json', Buffer.from(JSON.stringify({ id: 'worldkeeper', name: 'Not the real one', realms: [], types: [] })));
    zip.addFile(
      'shared/packs/the-isle/pack.json',
      Buffer.from(JSON.stringify({ id: 'the-isle', name: 'The Isle', realms: [], types: [], importProfile: { locator: '(a+)+$' }, cleaning: { drop: ['(x+x+)+y'] }, rulesPack: 'worldkeeper' })),
    );
    expect(importInstallation(ctx, zip.toBuffer()).packs).toEqual(['the-isle']);
    expect(fs.existsSync(path.join(ctx.paths.sharedDir, 'packs', 'worldkeeper'))).toBe(false);
    forgetPacks();
    const isle = availablePacks().find((p) => p.manifest.id === 'the-isle')!;
    expect(isle.source).toBe('installed');
    expect(isle.manifest).not.toHaveProperty('importProfile');
    expect(isle.manifest).not.toHaveProperty('cleaning');
    expect(isle.manifest).not.toHaveProperty('rulesPack');
    expect(availablePacks().find((p) => p.manifest.id === 'worldkeeper')!.source).toBe('bundled');
    forgetPacks();
  });

  it('refuses a worldbook file whose name climbs out, or that Windows would write somewhere else', () => {
    const book = (file: string) => {
      const zip = new AdmZip();
      zip.addFile('pack.json', Buffer.from(JSON.stringify({ id: 'the-isle', name: 'The Isle', realms: [], types: [] })));
      zip.addFile(file, Buffer.from('# A note'));
      return zip.toBuffer();
    };
    expect(() => readWorldbook(book('lore/world/a.md'))).not.toThrow();
    for (const bad of ['lore/../../evil.md', 'lore/world/a.md:hidden.md', 'lore/world/a?.md', 'lore/world./a.md'])
      expect(() => readWorldbook(book(bad)), bad).toThrow(/in a place it can't|a file a worldbook doesn't hold/);
  });

  it('reads a worldbook’s map picture only from beside its pins', () => {
    const ctx = tempContext();
    const dir = tempDir();
    const maps = path.join(dir, 'book', 'maps');
    fs.mkdirSync(maps, { recursive: true });
    fs.writeFileSync(path.join(dir, 'private.png'), PNG);
    fs.writeFileSync(path.join(maps, 'world.pins.json'), JSON.stringify({ name: 'Stolen', image: '../../private.png', pins: [] }));
    expect(() => applyMaps(ctx.db, ctx.paths.uploadsDir, maps, { onlyRevealed: false })).toThrow(/isn't in its folder/);
    expect(fs.readdirSync(ctx.paths.uploadsDir)).toEqual([]);
  });

  it('keeps a worldbook’s pictures only if they are pictures, named for what they are', () => {
    const ctx = tempContext();
    createEntity(ctx.db, { id: 'SET-0001', name: 'Harrowgate', type: 'settlement', realm: 'world', canon_status: 'CANON', aliases: [], tags: [], fields: [], body: '', notes: '' } as never);
    const dir = tempDir();
    fs.mkdirSync(path.join(dir, 'lore'));
    fs.mkdirSync(path.join(dir, 'pictures'));
    fs.writeFileSync(path.join(dir, 'pictures', 'gate.jpeg'), Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]));
    fs.writeFileSync(path.join(dir, 'pictures', 'page.png'), '<html><script>alert(1)</script></html>');
    fs.writeFileSync(
      path.join(dir, 'lore', 'pictures.json'),
      JSON.stringify({
        pictures: [
          { id: 'SET-0001', file: 'gate.jpeg' },
          { id: 'SET-0001', file: 'page.png' },
        ],
      }),
    );
    expect(applyPictures(ctx.db, path.join(dir, 'lore'), ctx.paths.uploadsDir)).toBe(1);
    expect(fs.readdirSync(ctx.paths.uploadsDir)).toEqual([expect.stringMatching(/^record-SET-0001-[0-9a-f]+\.jpg$/)]);
  });

  it('reads notes only from inside their own folder', () => {
    const zip = new AdmZip();
    zip.addFile('vault/a.md', Buffer.from('# A'));
    zip.addFile('vault/.obsidian/x.md', Buffer.from('# hidden'));
    const buf = zip.toBuffer();
    // Names a ZIP tool would refuse to write, put into the archive's own list by hand.
    const patched = Buffer.from(buf.toString('latin1').replaceAll('vault/.obsidian/x.md', '../../../../e.md'.padEnd(20, '/')), 'latin1');
    const notes = readNotesZip(patched).notes.map((n) => n.path);
    expect(notes).toEqual(['a.md']);
  });

  it('never keeps a picture that can carry script (SVG), whatever it is called', () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect(sniffImage(svg)).toBeNull();
    expect(() => decodePicture(`data:image/svg+xml;base64,${svg.toString('base64')}`)).toThrow();
    expect(() => decodePicture(`data:image/png;base64,${svg.toString('base64')}`)).toThrow(/not a picture/);
  });
});

describe('text from a record, a note or a worldbook, as the app shows it', () => {
  const hostile = [
    '<script>alert(1)</script>',
    '<img src=x onerror="alert(2)">',
    '[click](javascript:alert(3))',
    '[data](data:text/html;base64,PHNjcmlwdD5hbGVydCg0KTwvc2NyaXB0Pg==)',
    '<iframe src="https://evil.example"></iframe>',
    '![x](javascript:alert(5))',
  ].join('\n\n');

  it('is never HTML, and keeps no link that runs script', () => {
    const html = renderToStaticMarkup(createElement(ReactMarkdown, { urlTransform: defaultUrlTransform }, hostile));
    // Real tags, attributes that run script, and links that do: none (the words themselves are shown, escaped).
    expect(html).not.toMatch(/<script|<iframe|<img[^>]*\bsrc=|<[^>]*\son\w+=|href="(javascript|data):/i);
    expect(html).toContain('&lt;script&gt;');
  });

  it('goes through the safe renderer everywhere in the app', () => {
    const files: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const full = path.join(d, e.name);
        if (e.isDirectory()) walk(full);
        else if (/\.tsx?$/.test(e.name)) files.push(full);
      }
    };
    walk(path.resolve(import.meta.dirname, '../client/src'));
    const all = files.map((f) => [path.relative(path.resolve(import.meta.dirname, '..'), f), fs.readFileSync(f, 'utf8')] as const);
    // No raw HTML in Markdown, anywhere.
    expect(all.filter(([, s]) => /from ['"]rehype-raw['"]|allowDangerousHtml|skipHtml\s*=\s*\{?\s*false/.test(s)).map(([f]) => f)).toEqual([]);
    // HTML is written by hand only from the app's own drawings (the map's pins), never from a record's words.
    expect(all.filter(([, s]) => s.includes('dangerouslySetInnerHTML')).map(([f]) => f.split(path.sep).join('/'))).toEqual(['client/src/components/map/MapView.tsx']);
    // Every Markdown renderer keeps the safe link check.
    for (const [f, s] of all) for (const m of s.matchAll(/<ReactMarkdown\b[^>]*>/g)) expect(m[0], f).not.toMatch(/urlTransform=\{\(?[^}]*=>\s*\w+\s*\}/);
  });
});
