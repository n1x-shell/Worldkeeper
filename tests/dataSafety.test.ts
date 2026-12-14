/**
 * Data safety drills (1.1.36, release plan step 4): a library moved between Windows, macOS and Linux; a library or a
 * file from a newer version of the app; power lost during a save. (Restoring on another computer is
 * restoreElsewhere.test.ts.)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import AdmZip from 'adm-zip';
import { tempContext, tempDir } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { resolvePaths } from '../server/src/config.js';
import { AppContext } from '../server/src/context.js';
import { LATEST_SCHEMA, NewerLibraryError } from '../server/src/db/migrations.js';
import { exportCampaign, exportFullWorldZip, exportMarkdownZip, exportPlayerZip, NEWER_FILE } from '../server/src/backup/exporter.js';
import { portableName, uniqueNames } from '../server/src/lib/fileNames.js';
import { clearUnfinishedWrites, copyFileSafely, isUnfinishedWrite, tempNameFor, writeFileSafely } from '../server/src/lib/safeWrite.js';
import { convertNotes, readNotesZip } from '../server/src/import/notes.js';
import { readZip } from '../server/src/import/scan.js';
import { types } from '../server/src/repo/recordTypes.js';
import { addWorldbookFile, WORLDBOOK_FORMAT } from '../server/src/packs/share.js';
import { availablePacks, forgetPacks } from '../server/src/packs/registry.js';
import { installedPacksDir } from '../server/src/packs/paths.js';
import { createBackup, listBackups } from '../server/src/backup/backup.js';

const PNG = (shade: number) => Buffer.concat([Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489', 'hex'), Buffer.alloc(32, shade)]);
const hash = (f: string) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const binary = (res: request.Response, cb: (e: Error | null, b: Buffer) => void) => {
  const chunks: Buffer[] = [];
  res.on('data', (c: Buffer) => chunks.push(c));
  res.on('end', () => cb(null, Buffer.concat(chunks)));
};
/** Every name Windows refuses, or that Windows and macOS would take for another. */
const WINDOWS_REFUSES = (name: string) => /[<>:"\\|?*]/.test(name) || /[. ]$/.test(name) || /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(name);

describe('a library moved between Windows, macOS and Linux', () => {
  it('names files so that every system takes them, and none clash whatever the case', () => {
    for (const bad of ['CON', 'con.md', 'Aux', 'nul.txt', 'COM1', 'lpt9.md', 'What?', 'A: the start', 'Trailing dot.', 'Trailing space ', '...', '', 'a<b>c|d*e"f', 'tab\there'])
      expect(WINDOWS_REFUSES(portableName(bad)), `${JSON.stringify(bad)} became ${JSON.stringify(portableName(bad))}`).toBe(false);
    expect(portableName('Saltmere')).toBe('Saltmere');
    expect(portableName('Conan')).toBe('Conan');
    const name = uniqueNames();
    expect([name('Kit', '.md'), name('kit', '.md'), name('KIT', '.md'), name('Brakka', '.md'), name('CON', '.md')]).toEqual(['Kit.md', 'kit (2).md', 'KIT (3).md', 'Brakka.md', 'CON_.md']);
  });

  it('keeps every page of the handbook ZIP when names clash, or would be refused on Windows', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    for (const name of ['Kit', 'kit', 'Kit', 'CON', 'Aux.', 'Where?'])
      expect(
        (
          await request(gm)
            .post('/api/entities')
            .send({ name, type: 'npc', realm: 'world', body: `## A first look\n\n${name} here.` })
        ).status,
      ).toBe(200);
    ctx.db.prepare('UPDATE entities SET revealed = 1').run();
    const names = new AdmZip(exportPlayerZip(ctx.db))
      .getEntries()
      .map((e) => e.entryName)
      .filter((n) => n.startsWith('Player_Handbook/'));
    // Six records, six pages (a ZIP used to hold one "Kit.md" for two records of that name, and unpack "kit.md" over it).
    expect(names).toHaveLength(6);
    expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(6);
    for (const n of names) for (const part of n.split('/')) expect(WINDOWS_REFUSES(part), n).toBe(false);
  });

  it('writes the Markdown and full-world ZIPs with folder names Windows takes', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    // A realm whose key is a name Windows keeps for a device.
    const realm = (await request(gm).post('/api/realms').send({ name: 'Aux', kind: 'continent', parent_id: 'world' })).body as { id: string };
    expect(realm.id).toBe('aux');
    await request(gm).post('/api/entities').send({ name: 'The Harbour', type: 'settlement', realm: 'aux' });
    ctx.db
      .prepare(
        `INSERT INTO source_documents (path, title, kind, content, hash) VALUES ('Notes/CON.md', 'a', 'note', 'x', 'a'), ('Notes/con.md', 'b', 'note', 'y', 'b'), ('Notes/What?.md', 'c', 'note', 'z', 'c')`,
      )
      .run();
    for (const zip of [exportMarkdownZip(ctx.db), exportFullWorldZip(ctx.db, ctx.paths)]) {
      const names = new AdmZip(zip).getEntries().map((e) => e.entryName);
      for (const n of names) for (const part of n.split('/')) expect(WINDOWS_REFUSES(part), n).toBe(false);
      expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(names.length);
    }
    // And it reads back in as it was: the folder's name is only a name; the record says its realm.
    const files = readZip(exportMarkdownZip(ctx.db));
    expect(files.find((f) => f.path.includes('The_Harbour'))!.content).toMatch(/^Continent or realm: Aux$/m);
  });

  it('reads notes written on Windows: line endings, a byte-order mark and back-slashed paths', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    const zip = new AdmZip();
    zip.addFile('Vault\\Places\\Harbour.md', Buffer.from('\ufeff---\r\naliases: [The Docks]\r\ntags: [coast]\r\n---\r\n# Harbour\r\n\r\nBoats come and go.\r\n\r\n## Secrets\r\n\r\nSmugglers.\r\n'));
    const scan = (await request(gm).post('/api/import/notes/scan').attach('archive', zip.toBuffer(), 'Vault.zip')).body;
    expect(scan.notes).toBe(1);
    const preview = (
      await request(gm)
        .post('/api/import/notes/preview')
        .send({ token: scan.token, folders: { Places: 'settlement' }, fallback: 'custom', realm: scan.realms[0].name })
    ).body;
    expect((await request(gm).post('/api/import/commit').send({ token: preview.token })).status).toBe(200);
    const [e] = (await request(gm).get('/api/entities')).body as { id: string }[];
    const harbour = (await request(gm).get(`/api/entities/${e.id}`)).body.entity as { name: string; aliases: string[]; tags: string[]; body: string };
    expect(harbour.name).toBe('Harbour');
    expect(harbour.aliases).toEqual(['The Docks']);
    expect(harbour.tags).toContain('coast');
    expect(harbour.body).not.toContain('\r');
    expect(harbour.body).toContain('## Secrets');
  });

  it('gives each note the picture it names, when two differ only by case (as a Linux folder can hold)', () => {
    const ctx = tempContext();
    const zip = new AdmZip();
    zip.addFile('Vault/Places/Harbour.md', Buffer.from('# Harbour\n\n![[Map.png]]\n'));
    zip.addFile('Vault/Places/Lighthouse.md', Buffer.from('# Lighthouse\n\n![[map.png]]\n'));
    zip.addFile('Vault/Places/Map.png', PNG(1));
    zip.addFile('Vault/Places/map.png', PNG(2));
    const archive = readNotesZip(zip.toBuffer());
    const out = convertNotes(ctx.db, archive, { folders: { Places: 'settlement' }, fallback: 'custom', realm: 'world', canon: 'CANON' }, types(ctx.db));
    const idOf = (n: string) => out.files.find((f) => f.path.endsWith(`${n}.md`))!.content.match(/^ID: (\S+)/m)![1];
    const byRecord = (a: string[], b: string[]) => a[0].localeCompare(b[0]);
    expect(out.pictures.map((p) => [p.entity_id, p.path]).sort(byRecord)).toEqual(
      [
        [idOf('Harbour'), 'Places/Map.png'],
        [idOf('Lighthouse'), 'Places/map.png'],
      ].sort(byRecord),
    );
  });

  it('keeps every path it makes inside a library short enough for Windows', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    const e = (
      await request(gm)
        .post('/api/entities')
        .send({ name: 'A place with a long name '.repeat(6), type: 'settlement', realm: 'world' })
    ).body as { id: string };
    await request(gm).post(`/api/entities/${e.id}/images`).attach('image', PNG(3), { filename: 'p.png', contentType: 'image/png' });
    await request(gm).post('/api/backups').send({ reason: 'pre-update-step-99-and-a-long-reason-for-it-too' });
    const longest = (dir: string): number =>
      Math.max(0, ...fs.readdirSync(dir, { withFileTypes: true }).map((d) => (d.isDirectory() ? longest(path.join(dir, d.name)) : path.relative(ctx.paths.rootDir, path.join(dir, d.name)).length)));
    // Windows allows 260 characters in all; a data folder under a long user name takes about 90 of them.
    expect(longest(ctx.paths.rootDir)).toBeLessThan(150);
  });
});

describe('a library from a newer version', () => {
  /** A library whose database a newer version has been at, closed. */
  function newerLibrary() {
    const ctx = tempContext();
    ctx.db.prepare(`INSERT INTO entities (id, type, realm, name) VALUES ('NPC-0001', 'npc', 'world', 'Old Hob')`).run();
    ctx.db.prepare('INSERT INTO schema_migrations (version, name) VALUES (?, ?)').run(LATEST_SCHEMA() + 3, 'from the future');
    ctx.db.pragma('journal_mode = DELETE');
    ctx.db.close();
    return ctx.paths;
  }

  it('is refused untouched, with what to do', () => {
    const paths = newerLibrary();
    const before = hash(paths.dbFile);
    const files = fs.readdirSync(paths.dataDir).sort();
    let error: unknown;
    try {
      const opened = new AppContext(resolvePaths(paths.rootDir));
      opened.db.close();
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(NewerLibraryError);
    expect((error as Error).message).toMatch(/newer version of The Worldkeeper.*Install the newest version.*Nothing has been changed/);
    // Not a byte of it written: not even the switch to the app's way of keeping a database.
    expect(hash(paths.dbFile)).toBe(before);
    expect(fs.readdirSync(paths.dataDir).sort()).toEqual(files);
  });

  it('when opened from the Libraries page, is refused and the GM stays where they were', async () => {
    const paths = newerLibrary();
    const before = hash(paths.dbFile);
    const ctx = tempContext();
    const gm = createApp(ctx);
    // Moved in beside this installation's own library.
    const made = (await request(gm).post('/api/libraries').send({ name: 'From the new laptop' })).body.library as { id: string };
    fs.copyFileSync(paths.dbFile, path.join(ctx.paths.rootDir, 'libraries', made.id, 'worldkeeper.db'));
    const r = await request(gm).post(`/api/libraries/${made.id}/open`);
    expect(r.status).toBe(409);
    expect(r.body.error).toMatch(/newer version.*Install the newest version/);
    expect(ctx.paths.libraryId).not.toBe(made.id);
    expect((await request(gm).get('/api/meta')).status).toBe(200);
    expect(hash(path.join(ctx.paths.rootDir, 'libraries', made.id, 'worldkeeper.db'))).toBe(before);
    // Its count still shows in the list (read without changing it).
    const listed = ((await request(gm).get('/api/libraries')).body.libraries as { id: string; records: number | null }[]).find((l) => l.id === made.id)!;
    expect(listed.records).toBe(1);
  });

  it('refuses its backups and shared files, bringing nothing in', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    await request(gm).post('/api/entities').send({ name: 'Saltmere', type: 'settlement', realm: 'world' });
    const camp = (await request(gm).post('/api/campaigns').send({ title: 'North' })).body as { id: number };

    // A backup.
    const backup = createBackup(ctx.db, ctx.paths, 'manual');
    const zip = new AdmZip(path.join(ctx.paths.backupsDir, backup.file));
    const manifest = JSON.parse(zip.readAsText('manifest.json'));
    zip.updateFile('manifest.json', Buffer.from(JSON.stringify({ ...manifest, schemaVersion: LATEST_SCHEMA() + 1 })));
    const r1 = await request(gm).post('/api/backups/restore-upload').attach('backup', zip.toBuffer(), 'b.wkbackup.zip');
    expect(r1.status).toBe(400);
    expect(r1.body.error).toMatch(/newer version.*Nothing has been changed.*Install the newest version/);

    // A whole world, as a new library.
    const world = new AdmZip(exportFullWorldZip(ctx.db, ctx.paths));
    const json = JSON.parse(world.readAsText('worldkeeper.json'));
    world.updateFile('worldkeeper.json', Buffer.from(JSON.stringify({ ...json, schemaVersion: LATEST_SCHEMA() + 1 })));
    const count = (await request(gm).get('/api/libraries')).body.libraries.length;
    const r2 = await request(gm).post('/api/libraries/import').attach('file', world.toBuffer(), 'world.zip');
    expect(r2.status).toBe(400);
    expect(r2.body.error).toBe(NEWER_FILE);
    expect((await request(gm).get('/api/libraries')).body.libraries.length).toBe(count);

    // A campaign.
    const c = { ...exportCampaign(ctx.db, camp.id), format: 3 };
    const r3 = await request(gm)
      .post('/api/import/json')
      .attach('file', Buffer.from(JSON.stringify(c)), 'campaign.json');
    expect(r3.status).toBe(400);
    expect(r3.body.error).toBe(NEWER_FILE);
    expect(((await request(gm).get('/api/campaigns')).body as unknown[]).length).toBe(1);

    // "Back up everything" holding a library from a newer version.
    const all = new AdmZip((await request(gm).get('/api/libraries/everything').buffer(true).parse(binary)).body as Buffer);
    const lib = all.getEntries().find((e) => e.entryName.endsWith('/worldkeeper.db'))!;
    const t = path.join(tempDir(), 'n.db');
    fs.writeFileSync(t, lib.getData());
    const Database = (await import('better-sqlite3')).default;
    const db = new Database(t);
    db.prepare('INSERT INTO schema_migrations (version, name) VALUES (?, ?)').run(LATEST_SCHEMA() + 1, 'from the future');
    db.close();
    all.updateFile(lib.entryName, fs.readFileSync(t));
    const r4 = await request(gm).post('/api/libraries/everything').attach('file', all.toBuffer(), 'everything.zip');
    expect(r4.status).toBe(400);
    expect(r4.body.error).toBe(NEWER_FILE);
    expect((await request(gm).get('/api/libraries')).body.libraries.length).toBe(count);
  });
});

describe('power lost during a save', () => {
  it('waits for each save to reach the disk, in the library and in the books’ rules it shares', () => {
    const ctx = tempContext();
    expect(ctx.db.pragma('journal_mode', { simple: true })).toBe('wal');
    expect(ctx.db.pragma('shared.journal_mode', { simple: true })).toBe('wal');
    // FULL (2): a save the GM saw finish is on the disk; NORMAL (1) could lose the last ones when the power goes.
    expect(ctx.db.pragma('synchronous', { simple: true })).toBe(2);
    expect(ctx.db.pragma('shared.synchronous', { simple: true })).toBe(2);
  });

  it('writes a file whole or not at all, and cleans up after itself', () => {
    const dir = tempDir();
    const f = path.join(dir, 'app.json');
    writeFileSafely(f, '{"a":1}');
    writeFileSafely(f, '{"a":2}');
    expect(fs.readFileSync(f, 'utf8')).toBe('{"a":2}');
    copyFileSafely(f, path.join(dir, 'copy.json'));
    expect(fs.readFileSync(path.join(dir, 'copy.json'), 'utf8')).toBe('{"a":2}');
    expect(fs.readdirSync(dir).sort()).toEqual(['app.json', 'copy.json']);
    // A write that fails leaves the old file, and no temporary one.
    expect(() => writeFileSafely(path.join(dir, 'no-such-folder', 'x.json'), 'x')).toThrow();
    expect(fs.readdirSync(dir).sort()).toEqual(['app.json', 'copy.json']);
    // What a write stopped half-way leaves is known for what it is, and only that is cleared away.
    const left = tempNameFor(f);
    fs.writeFileSync(left, '{"a":');
    expect(isUnfinishedWrite(path.basename(left))).toBe(true);
    expect(isUnfinishedWrite('app.json')).toBe(false);
    expect(isUnfinishedWrite('record-NPC-0001-0a1b2c3d4e5f.png')).toBe(false);
    expect(clearUnfinishedWrites(dir)).toBe(1);
    expect(fs.readdirSync(dir).sort()).toEqual(['app.json', 'copy.json']);
  });

  it('leaves the old file or the new, never half of one, when the app is killed in the middle of writing', async () => {
    const dir = tempDir();
    const target = path.join(dir, 'map.png');
    const SIZE = 4 * 1024 * 1024;
    fs.writeFileSync(target, Buffer.alloc(SIZE, 0x61));
    const helper = path.resolve(__dirname, '../server/src/lib/safeWrite.ts');
    // A process that writes the file over and over, alternating its content, until it is killed.
    const code = `const { writeFileSafely } = await import(${JSON.stringify(helper)});
const SIZE = ${SIZE};
const bufs = [Buffer.alloc(SIZE, 0x61), Buffer.alloc(SIZE, 0x62)];
process.stdout.write('ready\\n');
for (let i = 0; ; i++) writeFileSafely(${JSON.stringify(target)}, bufs[i % 2]);`;
    for (let round = 0; round < 6; round++) {
      const child = spawn(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', code], { stdio: ['ignore', 'pipe', 'inherit'] });
      await new Promise<void>((resolve) => child.stdout.once('data', () => resolve()));
      await new Promise((r) => setTimeout(r, 20 + round * 37));
      child.kill('SIGKILL');
      await new Promise((r) => child.once('exit', r));
      const got = fs.readFileSync(target);
      expect(got.length).toBe(SIZE);
      expect(got[0] === 0x61 || got[0] === 0x62).toBe(true);
      expect(got.every((b) => b === got[0])).toBe(true);
      clearUnfinishedWrites(dir);
      expect(fs.readdirSync(dir)).toEqual(['map.png']);
    }
  }, 60_000);

  it('makes backups through a temporary file, and clears what a stopped write left when the library opens', () => {
    const ctx = tempContext();
    const b = createBackup(ctx.db, ctx.paths, 'manual');
    expect(fs.readdirSync(ctx.paths.backupsDir)).toEqual([b.file]);
    // A picture and a backup cut off by a power cut.
    const pic = tempNameFor(path.join(ctx.paths.uploadsDir, 'record-NPC-0001-0a1b2c3d4e5f.png'));
    const zip = tempNameFor(path.join(ctx.paths.backupsDir, 'worldkeeper-x-manual.wkbackup.zip'));
    fs.writeFileSync(pic, 'half');
    fs.writeFileSync(zip, 'half');
    // Neither is a backup, nor goes into one.
    expect(listBackups(ctx.paths).map((x) => x.file)).toEqual([b.file]);
    const again = createBackup(ctx.db, ctx.paths, 'manual');
    expect(new AdmZip(path.join(ctx.paths.backupsDir, again.file)).getEntries().some((e) => e.entryName.includes('writing'))).toBe(false);
    ctx.db.close();
    new AppContext(resolvePaths(ctx.paths.rootDir)).db.close();
    expect(fs.existsSync(pic)).toBe(false);
    expect(fs.existsSync(zip)).toBe(false);
  });

  it('keeps a worldbook on the computer when replacing it was stopped half-way', () => {
    const ctx = tempContext();
    const dir = installedPacksDir()!;
    // A worldbook added, then the earlier copy moved aside for a new one when the power went.
    const pack = (version: string) => {
      const z = new AdmZip();
      z.addFile('pack.json', Buffer.from(JSON.stringify({ id: 'the-isle', name: 'The Isle', version, realms: [], types: [] })));
      return z.toBuffer();
    };
    addWorldbookFile(pack('1.0.0'));
    expect(fs.existsSync(path.join(dir, 'the-isle', 'pack.json'))).toBe(true);
    fs.renameSync(path.join(dir, 'the-isle'), path.join(dir, 'the-isle.replaced'));
    forgetPacks();
    expect(availablePacks().some((p) => p.manifest.id === 'the-isle')).toBe(true);
    expect(fs.existsSync(path.join(dir, 'the-isle', 'pack.json'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'the-isle.replaced'))).toBe(false);
    // Replaced whole, no copy left aside.
    addWorldbookFile(pack('1.0.1'));
    expect(JSON.parse(fs.readFileSync(path.join(dir, 'the-isle', 'pack.json'), 'utf8')).version).toBe('1.0.1');
    expect(fs.readdirSync(dir).filter((d) => d.startsWith('the-isle'))).toEqual(['the-isle']);
    ctx.db.close();
  });

  it('refuses a worldbook shared from a newer version, and adds nothing (1.1.37)', () => {
    const ctx = tempContext();
    const dir = installedPacksDir()!;
    const pack = (format: number) => {
      const z = new AdmZip();
      const shared = { format, made_at: '2027-01-01T00:00:00Z', app_version: '9.0.0', gm_only_left_out: false, built_on: [], counts: {} };
      z.addFile('pack.json', Buffer.from(JSON.stringify({ id: 'the-far-isle', name: 'The Far Isle', version: '1.0.0', realms: [], types: [], shared })));
      return z.toBuffer();
    };
    expect(() => addWorldbookFile(pack(WORLDBOOK_FORMAT + 1))).toThrow(NEWER_FILE);
    expect(fs.existsSync(path.join(dir, 'the-far-isle'))).toBe(false);
    // One in this version's shape is taken, whichever version made it.
    addWorldbookFile(pack(WORLDBOOK_FORMAT));
    expect(fs.existsSync(path.join(dir, 'the-far-isle', 'pack.json'))).toBe(true);
    ctx.db.close();
  });
});
