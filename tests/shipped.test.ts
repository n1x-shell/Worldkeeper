/**
 * Only this version's files (1.1.13, server/src/shipped.ts). On Windows an update writes the new files over the old
 * and removes nothing; the app removes what a past version left when it starts, and publishes only its own files.
 * What is removed is removed for good, so these tests are mostly about what must NOT be removed.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { tempContext, tempDir } from './helpers.js';
import { APP_VERSION } from '../shared/version.js';
import { SHIPPED_LIST, SHIPPED_ROOTS, handbookShips, leftOvers, leftOversLine, readShipped, removeLeftOvers } from '../server/src/shipped.js';
import { buildPlayerSite } from '../server/src/publish/site.js';
import { SHIPPED_LIST as BUILD_LIST, SHIPPED_ROOTS as BUILD_ROOTS, shippedDrift, shippedFiles, writeShipped } from '../scripts/shipped-list.mjs';

const put = (base: string, rel: string, text = rel) => {
  fs.mkdirSync(path.dirname(path.join(base, rel)), { recursive: true });
  fs.writeFileSync(path.join(base, rel), text);
};
const has = (base: string, rel: string) => fs.existsSync(path.join(base, rel));

/** What a version ships, as the build lays it out. */
const SHIPS = [
  'server/index.mjs',
  'server/node_modules/better-sqlite3/lib/index.js',
  'server/node_modules/better-sqlite3/prebuilds/win32-x64.node',
  'client/index.html',
  'client/assets/index-NEW1.js',
  'player-site/index.html',
  'player-site/sw.js',
  'player-site/assets/index-NEW2.js',
  'additions/templates/npc.md',
  'packs/oros/pack.json',
  'packs/oros/lore/a-place.md',
];
/** What an older version left in the same folders: an update on Windows wrote over them and removed nothing. */
const LEFT = [
  'server/node_modules/better-sqlite3/build/Release/better_sqlite3.node',
  'client/assets/index-OLD1.js',
  'client/assets/Old-chunk.js',
  'player-site/assets/index-OLD2.js',
  'player-site/assets/MapExplorer-OLD.js',
  'additions/old-kind/thing.json',
  'packs/renamed-since/pack.json',
  'packs/renamed-since/lore/deep/er/page.md',
  'packs/oros/lore/dropped-page.md',
];
/** What is in the app's folder beside the five: the programs, the uninstaller. Never the app's to remove. */
const BESIDE = ['worldkeeper.exe', 'worldkeeper-node.exe', 'uninstall.exe', 'other/kept.txt'];

function installed(o: { left?: boolean; version?: string } = {}) {
  const base = tempDir('wk-shipped-');
  for (const f of SHIPS) put(base, f);
  writeShipped(base, o.version ?? APP_VERSION);
  if (o.left !== false) for (const f of LEFT) put(base, f, 'x'.repeat(1000));
  for (const f of BESIDE) put(base, f);
  return { base, serverDir: path.join(base, 'server') };
}

describe('the list of what ships', () => {
  it('is written by the build with every file of the five folders, and itself', () => {
    const { base } = installed({ left: false });
    const list = JSON.parse(fs.readFileSync(path.join(base, 'server', SHIPPED_LIST), 'utf8')) as { version: string; files: string[] };
    expect(list.version).toBe(APP_VERSION);
    expect(list.files).toEqual([...SHIPS, `server/${SHIPPED_LIST}`].sort());
    expect(shippedFiles(base)).toEqual(list.files);
    expect(shippedDrift(base)).toEqual([]);
    // Nothing beside the five folders is in it.
    expect(list.files.some((f) => BESIDE.includes(f))).toBe(false);
  });

  it('is the same list, of the same folders, to the build and to the app', () => {
    expect(BUILD_LIST).toBe(SHIPPED_LIST);
    expect(BUILD_ROOTS).toEqual([...SHIPPED_ROOTS]);
    // What the build lists, the app finds complete and in order: nothing missing, nothing to remove.
    const { serverDir } = installed({ left: false });
    expect(removeLeftOvers(serverDir)).toEqual({ listed: SHIPS.length + 1, removed: 0, bytes: 0, kept: 0, missing: [] });
    expect(leftOversLine()).toBe(`the app’s own files: ${SHIPS.length + 1}, as shipped`);
  });

  it('says so when the folders stop matching it', () => {
    const { base } = installed({ left: false });
    fs.rmSync(path.join(base, 'client/assets/index-NEW1.js'));
    put(base, 'packs/oros/extra.md');
    expect(shippedDrift(base)).toEqual(['gone: client/assets/index-NEW1.js', 'not listed: packs/oros/extra.md']);
  });

  it.skipIf(process.platform === 'win32')('stops the build on a link, which it cannot describe', () => {
    const { base } = installed({ left: false });
    fs.symlinkSync(path.join(base, 'client/index.html'), path.join(base, 'client/link.html'));
    expect(() => shippedFiles(base)).toThrow(/client\/link\.html is not a plain file/);
  });

  it('is not read where it is not a list of the app', () => {
    const dir = tempDir('wk-shipped-');
    const write = (v: unknown) => fs.writeFileSync(path.join(dir, SHIPPED_LIST), typeof v === 'string' ? v : JSON.stringify(v));
    expect(readShipped(dir)).toBeNull(); // not there: run from source
    const good = ['server/index.mjs', 'client/index.html'];
    write({ version: '1.0.0', files: good });
    expect(readShipped(dir)).toEqual({ version: '1.0.0', files: good });
    for (const bad of [
      'not json',
      null,
      { files: good },
      { version: '1.0.0', files: 'server/index.mjs' },
      { version: '1.0.0', files: ['server/index.mjs'] }, // names no front page
      { version: '1.0.0', files: [...good, '../outside.txt'] },
      { version: '1.0.0', files: [...good, 'client/../../outside.txt'] },
      { version: '1.0.0', files: [...good, '/etc/passwd'] },
      { version: '1.0.0', files: [...good, 'client\\assets\\x.js'] },
      { version: '1.0.0', files: [...good, 'elsewhere/x.js'] },
      { version: '1.0.0', files: [...good, 'client'] },
      { version: '1.0.0', files: [...good, 7] },
    ]) {
      write(bad);
      expect(readShipped(dir), JSON.stringify(bad)).toBeNull();
    }
  });
});

describe('what a past version left in the app’s folders', () => {
  it('is removed when the app starts, and nothing else is', () => {
    const { base, serverDir } = installed();
    const r = removeLeftOvers(serverDir)!;
    expect(r).toEqual({ listed: SHIPS.length + 1, removed: LEFT.length, bytes: LEFT.length * 1000, kept: 0, missing: [] });
    for (const f of LEFT) expect(has(base, f), f).toBe(false);
    // Every file of this version is still there, with what it held; so is the list, and everything beside the five folders.
    for (const f of SHIPS) expect(fs.readFileSync(path.join(base, f), 'utf8'), f).toBe(f);
    expect(has(base, `server/${SHIPPED_LIST}`)).toBe(true);
    for (const f of BESIDE) expect(has(base, f), f).toBe(true);
    // Folders left empty are gone; the five folders, and folders with this version's files, are not.
    for (const d of ['server/node_modules/better-sqlite3/build', 'additions/old-kind', 'packs/renamed-since']) expect(has(base, d), d).toBe(false);
    for (const d of [...SHIPPED_ROOTS, 'client/assets', 'packs/oros/lore', 'server/node_modules/better-sqlite3/prebuilds']) expect(has(base, d), d).toBe(true);
    expect(shippedDrift(base)).toEqual([]);
    expect(leftOvers()).toBe(r);
    expect(leftOversLine()).toBe(`the app’s own files: ${SHIPS.length + 1}, and ${LEFT.length} files a past version left were removed (9 kB)`);
    // A second start finds nothing to do.
    expect(removeLeftOvers(serverDir)).toEqual({ listed: SHIPS.length + 1, removed: 0, bytes: 0, kept: 0, missing: [] });
  });

  it('is left alone when a file of this version is missing: the folder is then not known to be this version’s', () => {
    const { base, serverDir } = installed();
    fs.rmSync(path.join(base, 'packs/oros/pack.json'));
    const r = removeLeftOvers(serverDir)!;
    expect(r).toMatchObject({ removed: 0, kept: 0, missing: ['packs/oros/pack.json'] });
    for (const f of LEFT) expect(has(base, f), f).toBe(true);
    expect(leftOversLine()).toBe(`the app’s own files: 1 of ${SHIPS.length + 1} are missing (the first: packs/oros/pack.json); installing the app again puts them back`);
  });

  it('is left alone when the list is another version’s (an update that stopped half way)', () => {
    const { base, serverDir } = installed({ version: '0.0.1' });
    expect(removeLeftOvers(serverDir)).toMatchObject({ removed: 0, listFor: '0.0.1' });
    for (const f of LEFT) expect(has(base, f), f).toBe(true);
    expect(leftOversLine()).toContain('the list is for version 0.0.1');
  });

  it('is left alone where there is no list (run from source), and where the list is not one', () => {
    const { base, serverDir } = installed();
    fs.rmSync(path.join(serverDir, SHIPPED_LIST));
    expect(removeLeftOvers(serverDir)).toBeNull();
    expect(leftOvers()).toBeNull();
    expect(leftOversLine()).toBeNull();
    fs.writeFileSync(path.join(serverDir, SHIPPED_LIST), JSON.stringify({ version: APP_VERSION, files: ['server/index.mjs', 'client/index.html', '../worldkeeper.exe'] }));
    expect(removeLeftOvers(serverDir)).toBeNull();
    for (const f of [...LEFT, ...BESIDE]) expect(has(base, f), f).toBe(true);
  });

  it('never takes a file of this version for a leftover because its name is spelled with other capitals', () => {
    // Windows keeps the capitals a file was first written with: an update that writes index-new1.js over INDEX-NEW1.js
    // leaves the old spelling on the disk.
    const base = tempDir('wk-shipped-');
    for (const f of SHIPS)
      put(
        base,
        f === 'client/assets/index-NEW1.js'
          ? 'client/assets/INDEX-new1.JS'
          : f === 'packs/oros/pack.json'
            ? 'packs/Oros/pack.json'
            : f === 'packs/oros/lore/a-place.md'
              ? 'packs/Oros/lore/a-place.md'
              : f,
      );
    fs.writeFileSync(path.join(base, 'server', SHIPPED_LIST), JSON.stringify({ version: APP_VERSION, files: SHIPS }));
    expect(removeLeftOvers(path.join(base, 'server'))).toMatchObject({ removed: 0, missing: [] });
    expect(has(base, 'client/assets/INDEX-new1.JS')).toBe(true);
    expect(has(base, 'packs/Oros/pack.json')).toBe(true);
  });

  it('keeps the list even if the list does not name itself', () => {
    const base = tempDir('wk-shipped-');
    for (const f of SHIPS) put(base, f);
    fs.writeFileSync(path.join(base, 'server', SHIPPED_LIST), JSON.stringify({ version: APP_VERSION, files: SHIPS }));
    put(base, 'client/assets/old.js');
    expect(removeLeftOvers(path.join(base, 'server'))).toMatchObject({ removed: 1 });
    expect(has(base, `server/${SHIPPED_LIST}`)).toBe(true);
  });

  it.skipIf(process.platform === 'win32')('neither follows nor removes a link', () => {
    const { base, serverDir } = installed({ left: false });
    const outside = tempDir('wk-outside-');
    put(outside, 'mine/notes.txt');
    fs.symlinkSync(path.join(outside, 'mine'), path.join(base, 'packs/linked'));
    fs.symlinkSync(path.join(outside, 'mine/notes.txt'), path.join(base, 'client/assets/linked.txt'));
    expect(removeLeftOvers(serverDir)).toMatchObject({ removed: 0, kept: 0, missing: [] });
    expect(has(outside, 'mine/notes.txt')).toBe(true);
    expect(fs.lstatSync(path.join(base, 'packs/linked')).isSymbolicLink()).toBe(true);
    expect(fs.lstatSync(path.join(base, 'client/assets/linked.txt')).isSymbolicLink()).toBe(true);
  });

  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('says what it could not remove where the folder cannot be written to, and still starts', () => {
    const { base, serverDir } = installed();
    const locked = path.join(base, 'client/assets');
    fs.chmodSync(locked, 0o555);
    try {
      const r = removeLeftOvers(serverDir)!;
      expect(r.kept).toBe(2);
      expect(r.removed).toBe(LEFT.length - 2);
      expect(r.reason).toMatch(/^E(ACCES|PERM)$/);
      expect(leftOversLine()).toMatch(/and 2 files a past version left could not be removed \(E(ACCES|PERM)\); nothing uses them$/);
    } finally {
      fs.chmodSync(locked, 0o755);
    }
  });
});

describe('publishing the handbook from an app updated in place', () => {
  it('takes only this version’s files, and names no other for reading offline', () => {
    const { base } = installed();
    const siteDir = path.join(base, 'player-site');
    const ships = handbookShips(siteDir)!;
    expect(ships('assets/index-NEW2.js')).toBe(true);
    expect(ships('assets/index-OLD2.js')).toBe(false);
    expect(ships('index.html')).toBe(true);

    const ctx = tempContext();
    process.env.WORLDKEEPER_PLAYER_SITE_DIR = siteDir;
    try {
      const { files } = buildPlayerSite(ctx.db, ctx.paths);
      const paths = files.map((f) => f.path);
      expect(paths).toEqual(expect.arrayContaining(['index.html', 'sw.js', 'assets/index-NEW2.js', 'data/player.json', 'precache.json']));
      expect(paths.filter((p) => /OLD/.test(p))).toEqual([]);
      const offline = JSON.parse(files.find((f) => f.path === 'precache.json')!.data.toString()) as string[];
      expect(offline).toContain('assets/index-NEW2.js');
      expect(offline.filter((p) => /OLD/.test(p))).toEqual([]);

      // Without a list beside it (run from source, where each build empties the folder) every file is taken, as before.
      fs.rmSync(path.join(base, 'server', SHIPPED_LIST));
      expect(handbookShips(siteDir)).toBeNull();
      expect(buildPlayerSite(ctx.db, ctx.paths).files.map((f) => f.path)).toContain('assets/index-OLD2.js');
    } finally {
      delete process.env.WORLDKEEPER_PLAYER_SITE_DIR;
    }
  });

  it('takes every file where the list is not this version’s, or the folder is not the app’s own', () => {
    const { base } = installed({ version: '0.0.1' });
    expect(handbookShips(path.join(base, 'player-site'))).toBeNull();
    const other = installed();
    fs.renameSync(path.join(other.base, 'player-site'), path.join(other.base, 'handbook'));
    expect(handbookShips(path.join(other.base, 'handbook'))).toBeNull();
  });
});
