/**
 * Size check (1.1.36, release plan step 4): a library of 10,000 records with pictures, an Atlas map with a thousand
 * pins on a large picture, and a world map at its limits, timed in the real app: the API calls behind the main pages,
 * and the pages themselves in a browser.
 *
 *   npm run build
 *   npx tsx scripts/size-check.ts [--port 4870] [--records 10000] [--pictures 2500] [--keep] [--json out.json] [--shots folder]
 *
 * It makes its library in a new temporary folder (never in the project), starts the app on it, and stops it and
 * removes the folder when done (`--keep` leaves the folder). Not part of CI: it takes a few minutes. What it reports is
 * this computer's: on a modest laptop expect two to four times as long.
 *
 * "Too slow" here: an API call over 1 second, or a page over 3 seconds until it has drawn and is still, on this
 * computer. Each is marked SLOW in the table and the script ends with an error.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolvePaths } from '../server/src/config.js';
import { AppContext } from '../server/src/context.js';
import { createEntity } from '../server/src/repo/entities.js';
import { addImage } from '../server/src/repo/entityImages.js';
import { saveWorld } from '../server/src/repo/worldMaps.js';
import { maps, markers } from '../server/src/repo/maps.js';
import { handbookCode } from '../server/src/repo/handbookCodes.js';
import { BRUSHES, LANDMARKS, MOST_HAND_TOWNS, MOST_LANDMARKS, MOST_LINES, MOST_LINE_POINTS, MOST_REALMS, MOST_STROKES, SHEET, type KeptWorld } from '../shared/world/index.js';

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const PORT = Number(arg('port', '4870'));
const TABLE_PORT = PORT + 1;
const RECORDS = Number(arg('records', '10000'));
const PICTURES = Number(arg('pictures', '2500'));
const KEEP = process.argv.includes('--keep');
const JSON_OUT = arg('json', '');
const SHOTS = arg('shots', '');
const API_LIMIT = 1000;
const PAGE_LIMIT = 3000;
const root = path.resolve(import.meta.dirname, '..');

// ---- Pictures --------------------------------------------------------------------------------------------------------
function crc(buf: Buffer) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const [len, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
  len.writeUInt32BE(data.length);
  sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
};
/** A PNG: noise (as a photograph or a painted map is, to a compressor) over a gradient. */
function png(w: number, h: number, noise: number): Buffer {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  const rnd = randomBytes(Math.min(raw.length, 1 << 20));
  for (let y = 0; y < h; y++) {
    const row = y * (w * 3 + 1);
    for (let x = 0; x < w * 3; x++) raw[row + 1 + x] = ((x * 7 + y * 3) & 0xff) ^ (rnd[(row + x) % rnd.length] & noise);
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 1 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---- The library -----------------------------------------------------------------------------------------------------
const TYPES = ['npc', 'settlement', 'landmark', 'faction', 'item', 'event'] as const;
const WORDS = ['ash', 'river', 'crown', 'hollow', 'iron', 'ember', 'salt', 'thorn', 'glass', 'winter', 'marsh', 'candle', 'raven', 'tide', 'stone', 'oath'];
const word = (n: number) => WORDS[n % WORDS.length];
const nameOf = (i: number) => `${word(i)[0].toUpperCase()}${word(i).slice(1)} ${word(i * 7 + 3)} ${i}`;

/** A world map with everything a kept map can hold, at the most of each. */
function worldAtItsLimits(townIds: string[]): KeptWorld {
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const at = () => ({ x: Math.round(r() * SHEET.w), y: Math.round(r() * SHEET.h) });
  const towns = [...Array(MOST_REALMS).keys()].map(() => ({ ...at(), capital: true })).concat([...Array(MOST_HAND_TOWNS).keys()].map(() => ({ ...at(), capital: false })));
  return {
    title: 'The Whole World',
    borders: true,
    roads: true,
    settings: {
      seed: 4242,
      layout: 'two',
      sea: 'some',
      mountains: 'many',
      woods: 'many',
      fine: true,
      realms: MOST_REALMS,
      towns: MOST_HAND_TOWNS,
      names: { lands: ['Aldmark', 'Ostreach'], realms: [...Array(MOST_REALMS).keys()].map((i) => `Realm ${i + 1}`), towns: towns.map((_, i) => `Town ${i + 1}`), sea: 'The Grey Sea' },
      changes: {
        towns,
        labels: [],
        strokes: [...Array(MOST_STROKES).keys()].map((i) => ({ ...at(), r: 10 + Math.round(r() * 60), what: BRUSHES[i % (BRUSHES.length - 1)] })),
        landmarks: [...Array(MOST_LANDMARKS).keys()].map((i) => ({ ...at(), kind: LANDMARKS[i % LANDMARKS.length], name: `Landmark ${i + 1}` })),
        lines: [...Array(MOST_LINES).keys()].map((i) => {
          const s = at();
          return {
            kind: (['river', 'road', 'track', 'border'] as const)[i % 4],
            pts: [...Array(MOST_LINE_POINTS).keys()].map((k) => [Math.min(SHEET.w, s.x + k * 4), Math.min(SHEET.h, s.y + Math.round(Math.sin(k / 6) * 30))] as [number, number]),
          };
        }),
      },
    },
    links: { lands: [null, null], realms: [...Array(MOST_REALMS).keys()].map(() => null), towns: towns.map((_, i) => townIds[i] ?? null), sea: null },
  };
}

function makeLibrary(dir: string) {
  const ctx = new AppContext(resolvePaths(dir));
  const ids: string[] = [];
  const t0 = performance.now();
  ctx.db.transaction(() => {
    for (let i = 0; i < RECORDS; i++) {
      const links = i > 3 ? [ids[i - 1], ids[Math.floor(i / 2)], ids[(i * 31) % i]] : [];
      const e = createEntity(ctx.db, {
        type: TYPES[i % TYPES.length],
        realm: 'world',
        name: nameOf(i),
        summary: `The ${word(i + 5)} of the ${word(i * 3)} ${word(i + 9)}.`,
        body: `## A first look\n\nBy the ${word(i)} ${word(i + 1)}, where the ${word(i * 5)} meets the ${word(i + 2)}. ${links.map((id) => `See [${id}].`).join(' ')}\n\n## Under the surface\n\nOnly the ${word(i * 11)} know of the ${word(i + 4)} ${word(i * 13)}.`,
        tags: [`place/${word(i)}`, `theme/${word(i * 3 + 1)}`],
        parent_id: i > 10 ? ids[Math.floor(i / 10)] : null,
      } as never);
      ids.push(e.id);
    }
    ctx.db.prepare(`UPDATE entities SET revealed = 1, revealed_sections = '["A first look"]' WHERE rowid % 3 = 0`).run();
  })();
  const made = performance.now() - t0;
  // Pictures: one on every few records, each about the size of a small photograph.
  const t1 = performance.now();
  const every = Math.max(1, Math.floor(RECORDS / Math.max(1, PICTURES)));
  let pictureBytes = 0;
  ctx.db.transaction(() => {
    for (let i = 0, n = 0; i < RECORDS && n < PICTURES; i += every, n++) {
      const file = `record-${ids[i]}-${randomBytes(6).toString('hex')}.png`;
      const data = png(160, 120, 0x3f);
      pictureBytes += data.length;
      fs.writeFileSync(path.join(ctx.paths.uploadsDir, file), data);
      addImage(ctx.db, ids[i], file, { caption: `A picture of ${nameOf(i)}`, player_visible: i % 2 === 0 });
    }
  })();
  // An Atlas map on a large picture, with a thousand pins on records.
  const atlasImage = png(5000, 3500, 0x0f);
  const atlasFile = `map-big-${randomBytes(6).toString('hex')}.png`;
  fs.writeFileSync(path.join(ctx.paths.uploadsDir, atlasFile), atlasImage);
  const atlas = maps.create(ctx.db, { name: 'The Known Lands', kind: 'image', image_file: atlasFile, width: 5000, height: 3500, player_visible: true }) as { id: number };
  ctx.db.transaction(() => {
    for (let i = 0; i < 1000; i++) markers.create(ctx.db, { map_id: atlas.id, entity_id: ids[i * 7], label: nameOf(i * 7), x: (i * 37) % 5000, y: (i * 53) % 3500 });
  })();
  // A world map at its limits (its picture as large as the maker draws one).
  const world = saveWorld(ctx.db, ctx.paths.uploadsDir, { buffer: png(4000, 2252, 0x1f), ext: '.png', width: 4000, height: 2252 }, worldAtItsLimits(ids.filter((_, i) => i % 6 === 1)), null) as {
    map: { id: number };
  };
  // A campaign, its party, and its handbook.
  const camp = ctx.db.prepare(`INSERT INTO campaigns (title) VALUES ('The Long Road')`).run().lastInsertRowid as number;
  for (const n of ['Kit', 'Brakka', 'Ilse Varn', 'Tomas Reed']) ctx.db.prepare('INSERT INTO characters (campaign_id, name) VALUES (?, ?)').run(camp, n);
  ctx.db.prepare(`INSERT INTO settings (key, value) VALUES ('active_campaign', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(String(camp));
  const code = handbookCode(ctx.db, camp);
  const picturesMade = performance.now() - t1;
  ctx.db.close();
  return { ids, atlas: atlas.id, world: world.map.id, code, made, picturesMade, pictureBytes, atlasBytes: atlasImage.length };
}

// ---- Timing ----------------------------------------------------------------------------------------------------------
const rows: { what: string; first: number; median: number; limit: number; note?: string }[] = [];
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

async function api(base: string, what: string, url: string, init?: RequestInit, times = 5) {
  const took: number[] = [];
  let size = 0;
  for (let i = 0; i < times; i++) {
    const t = performance.now();
    const r = await fetch(`${base}${url}`, init);
    const body = await r.arrayBuffer();
    took.push(performance.now() - t);
    if (!r.ok) throw new Error(`${url} answered ${r.status}: ${Buffer.from(body).toString('utf8').slice(0, 200)}`);
    size = body.byteLength;
  }
  rows.push({ what, first: Math.round(took[0]), median: Math.round(median(took)), limit: API_LIMIT, note: `${Math.round(size / 1024)} KB` });
}

async function main() {
  if (!fs.existsSync(path.join(root, 'dist', 'index.html'))) throw new Error('Build the app first: npm run build');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wk-size-'));
  console.log(`Making a library of ${RECORDS} records and ${PICTURES} pictures in ${dir} …`);
  let lib: ReturnType<typeof makeLibrary>;
  try {
    lib = makeLibrary(dir);
  } catch (e) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw e;
  }
  console.log(
    `  records in ${Math.round(lib.made / 1000)} s; pictures, maps and campaign in ${Math.round(lib.picturesMade / 1000)} s (${Math.round(lib.pictureBytes / 1048576)} MB of record pictures, a ${Math.round(lib.atlasBytes / 1048576)} MB Atlas map)`,
  );

  const server = spawn(process.execPath, ['--import', 'tsx', path.join(root, 'server/src/index.ts')], {
    cwd: root,
    env: { ...process.env, PORT: String(PORT), WORLDKEEPER_TABLE_PORT: String(TABLE_PORT), WORLDKEEPER_NO_UPDATE_CHECK: '1', WORLDKEEPER_DATA_DIR: dir, NODE_ENV: 'production' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  const base = `http://127.0.0.1:${PORT}`;
  let browser: { close(): Promise<void> } | null = null;
  try {
    const started = performance.now();
    for (;;) {
      if (performance.now() - started > 60_000) throw new Error('The app did not start');
      const ok = await fetch(`${base}/api/health`).then(
        (r) => r.ok,
        () => false,
      );
      if (ok) break;
      await new Promise((r) => setTimeout(r, 200));
    }
    rows.push({ what: 'the app starting on this library', first: Math.round(performance.now() - started), median: Math.round(performance.now() - started), limit: 15_000 });
    await fetch(`${base}/api/setup/skip`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    await fetch(`${base}/api/table`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    const busy = lib.ids[5];

    // The API calls behind the main pages.
    await api(base, 'API: the app’s start (meta)', '/api/meta');
    await api(base, 'API: every record (lists, search box)', '/api/entities');
    await api(base, 'API: one kind of record (a list)', '/api/entities?type=npc');
    await api(base, 'API: a search', '/api/search?q=ember+crown');
    await api(base, 'API: a record half the world points at', `/api/entities/${busy}`);
    await api(base, 'API: a record’s pictures', `/api/entities/${lib.ids[0]}/images`);
    await api(base, 'API: a picture', `/api/uploads/${((await (await fetch(`${base}/api/entities/${lib.ids[0]}/images`)).json()) as { file: string }[])[0].file}`);
    await api(base, 'API: the Atlas list', '/api/maps');
    await api(base, 'API: the Atlas map with 1,000 pins', `/api/maps/${lib.atlas}/detail`);
    await api(
      base,
      'API: the Atlas map’s 5000×3500 picture',
      `/api/uploads/${((await (await fetch(`${base}/api/maps/${lib.atlas}/detail`)).json()) as { map: { image_file: string } }).map.image_file}`,
    );
    await api(base, 'API: the relationship graph, two steps out', `/api/graph?focus=${busy}&depth=2`);
    await api(base, 'API: the world map at its limits (what it was made from)', `/api/maps/${lib.world}/world`);
    await api(base, 'API: the dashboard', '/api/dashboard');
    await api(base, 'API: the timeline', '/api/timeline');
    await api(base, 'API: saving an edit', `/api/entities/${lib.ids[9000 % RECORDS]}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ summary: 'Changed for the size check.' }),
    });
    const table = `http://127.0.0.1:${TABLE_PORT}`;
    await api(table, 'API (table): the handbook’s list of records', `/api/player/c/${lib.code}/entities`);
    const shown = (await (await fetch(`${table}/api/player/c/${lib.code}/entities`)).json()) as { id: string }[] | { entities: { id: string }[] };
    const list = Array.isArray(shown) ? shown : shown.entities;
    const one = list[Math.floor(list.length / 2)].id;
    await api(table, 'API (table): a record in the handbook', `/api/player/c/${lib.code}/entities/${one}`);
    await api(base, 'API: a backup of it all', '/api/backups', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"reason":"manual"}' }, 1);
    rows[rows.length - 1].limit = 60_000;

    // The pages, in a browser: from asking for the page until it has drawn and is still.
    // Playwright as the e2e scripts find it (it is not one of the app's own packages).
    type Page = {
      goto(url: string, o: object): Promise<unknown>;
      waitForLoadState(s: string): Promise<void>;
      waitForSelector(s: string, o: object): Promise<unknown>;
      evaluate(code: string): Promise<unknown>;
      screenshot(o: object): Promise<unknown>;
      on(event: string, f: (e: unknown) => void): void;
    };
    const { chromium } = createRequire(import.meta.url)('playwright') as { chromium: { launch(): Promise<{ newContext(o: object): Promise<{ newPage(): Promise<Page> }>; close(): Promise<void> }> } };
    const b = await chromium.launch();
    browser = b;
    const page = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    const timePage = async (what: string, url: string, ready?: string) => {
      const took: number[] = [];
      for (let i = 0; i < 3; i++) {
        const t = performance.now();
        await page.goto(url, { waitUntil: 'load' });
        await page.waitForLoadState('networkidle');
        if (ready) await page.waitForSelector(ready, { timeout: 30_000 });
        // Until the page has nothing more to do: drawing a large map or graph keeps it busy after the last answer.
        await page.evaluate('new Promise((r) => requestIdleCallback(() => r(), { timeout: 30000 }))');
        took.push(performance.now() - t);
      }
      rows.push({ what, first: Math.round(took[0]), median: Math.round(median(took)), limit: PAGE_LIMIT });
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        await page.screenshot({ path: path.join(SHOTS, `size-${rows.length}.png`) });
      }
    };
    await timePage('Page: the start page (dashboard)', `${base}/`);
    await timePage('Page: a list of every record', `${base}/browse/all`);
    await timePage('Page: search', `${base}/search?q=ember%20crown`);
    await timePage('Page: a record half the world points at', `${base}/e/${busy}`);
    await timePage('Page: the Atlas', `${base}/atlas`);
    await timePage('Page: the Atlas map with 1,000 pins', `${base}/atlas/${lib.atlas}`, '.leaflet-container');
    await timePage('Page: the relationship graph', `${base}/graph?focus=${busy}`);
    await timePage('Page: the world map maker, at its limits', `${base}/atlas/world-map?map=${lib.world}`, '[data-testid="world-atlas"]:not([disabled])');
    await timePage('Page: the players’ handbook (table)', `${table}/player/c/${lib.code}`);
    if (errors.length) console.log(`Errors in the pages:\n  ${errors.join('\n  ')}`);
  } finally {
    await browser?.close();
    server.kill();
    await new Promise((r) => server.once('exit', r));
    if (KEEP) console.log(`The library is kept in ${dir}`);
    else fs.rmSync(dir, { recursive: true, force: true });
  }

  const slow = rows.filter((r) => r.median > r.limit);
  const w = Math.max(...rows.map((r) => r.what.length));
  console.log(`\n${'What'.padEnd(w)}  first ms  median ms  limit ms`);
  for (const r of rows)
    console.log(
      `${r.what.padEnd(w)}  ${String(r.first).padStart(8)}  ${String(r.median).padStart(9)}  ${String(r.limit).padStart(8)}${r.median > r.limit ? '  SLOW' : ''}${r.note ? `  (${r.note})` : ''}`,
    );
  console.log(`\n${os.cpus().length} × ${os.cpus()[0]?.model ?? 'processor'}, ${Math.round(os.totalmem() / 1073741824)} GB, Node ${process.version}, ${os.platform()}`);
  if (JSON_OUT)
    fs.writeFileSync(
      JSON_OUT,
      JSON.stringify({ records: RECORDS, pictures: PICTURES, rows, machine: { cpus: os.cpus().length, model: os.cpus()[0]?.model, memGb: Math.round(os.totalmem() / 1073741824) } }, null, 2),
    );
  if (slow.length) {
    console.error(`\nToo slow: ${slow.map((r) => r.what).join('; ')}`);
    process.exitCode = 1;
  }
}

await main();
