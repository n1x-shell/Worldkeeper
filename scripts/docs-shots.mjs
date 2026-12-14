/**
 * The guides' pictures, made again (1.1.39, docs/RELEASE_PLAN.md step 6): the screenshots in the README and the help
 * pages, taken from a running copy of the app on an empty data folder, the same way each time.
 *
 * Start the app on an empty data folder (it fills it: Oros, a campaign with its party, sessions and a fight, battle maps,
 * a world of one's own in a second library, a worldbook shared from it), then:
 *   node scripts/docs-shots.mjs <the GM app's address> <folder for the pictures> [name ...]
 * With names (dashboard, plan-key, ...) only those pictures are written; everything is still set up first.
 * To put them in the guides, give docs/images as the folder.
 *
 * Each picture keeps its file name. App screens are 1440 × 900 in Warm Parchment (a few, as before, in Dark Codex);
 * battle maps 1440 × 1040; phones an iPhone 13 (WebKit where Playwright has it, otherwise Chromium). Toasts and the
 * "updated to version" note are hidden. Pictures this does not make (comparisons with the painted map of Oros, put
 * together by hand) are listed at the end.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const playwright = createRequire(import.meta.url)('playwright');
const [base, outDir, ...only] = process.argv.slice(2);
if (!base || !outDir) {
  console.error('Usage: node scripts/docs-shots.mjs <the GM app’s address> <folder for the pictures> [name ...]');
  process.exit(2);
}
fs.mkdirSync(outDir, { recursive: true });
const QUALITY = 82;
// The map number of the inner-sea world (world-map-inner.jpg).
const INNER_SEED = 7;
const step = (m) => console.log('✓', m);
const fail = (m) => {
  throw new Error(m);
};
const call = async (url, method = 'GET', body) => {
  const r = await fetch(`${base}${url}`, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) fail(`${method} ${url} answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
};
const upload = async (url, file, name) => {
  const form = new FormData();
  form.append('file', new Blob([file]), name);
  const r = await fetch(`${base}${url}`, { method: 'POST', body: form });
  if (!r.ok) fail(`POST ${url} answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
};
const byName = async (name, type) => {
  const found = (await call(`/api/entities?q=${encodeURIComponent(name)}`)).find((e) => e.name === name && (!type || e.type === type));
  return found ?? fail(`no record called ${name}`);
};
const wanted = (name) => !only.length || only.includes(name);
const made = [];

// ---- The browser -----------------------------------------------------------------------------------------------------
const browser = await playwright.chromium.launch();
const errors = [];
/** What is there for a moment and not part of the screen: toasts, the note after an update, a blinking caret. */
const HIDE = `[aria-live="polite"].fixed, [data-testid="whats-new-note"] { display: none !important; } * { caret-color: transparent !important; }`;
const open = async ({ theme = 'light', viewport = { width: 1440, height: 900 }, device = null, engine = playwright.chromium, player = false } = {}) => {
  const own = engine === playwright.chromium ? null : await engine.launch();
  const ctx = await (own ?? browser).newContext(device ?? { viewport });
  if (own) ctx.on('close', () => void own.close());
  await ctx.addInitScript(
    ([key, t, css]) => {
      try {
        localStorage.setItem(key, t);
      } catch {
        // a page with no storage keeps its own theme
      }
      document.addEventListener('DOMContentLoaded', () => {
        const s = document.createElement('style');
        s.textContent = css;
        document.head.append(s);
      });
    },
    [player ? 'wk.player.theme' : 'wk.theme', theme, HIDE],
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return page;
};
/** Wait for the page to settle: no requests for a moment, fonts in, pictures decoded. */
const settle = async (page, ms = 400) => {
  await page.waitForLoadState('networkidle').catch(() => undefined);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? Promise.resolve() : i.decode().catch(() => undefined)))));
  await page.waitForTimeout(ms);
};
const save = async (page, name, opts = {}) => {
  if (!wanted(name.replace(/\.\w+$/, ''))) return;
  // A field that has the focus wears a ring a reader would take for part of the screen.
  if (opts.blur !== false) await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  delete opts.blur;
  await settle(page);
  const file = path.join(outDir, name.includes('.') ? name : `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: QUALITY, animations: 'disabled', caret: 'hide', ...opts });
  made.push(path.basename(file));
  step(path.basename(file));
};
/** A picture the app makes itself (a world map, a painted battle map), shown at the width given and saved as JPEG. */
const savePicture = async (png, name, width) => {
  if (!wanted(name)) return;
  const page = await open({ viewport: { width, height: 400 } });
  await page.setContent(`<body style="margin:0"><img id="p" style="display:block;width:${width}px" src="data:image/png;base64,${png.toString('base64')}"></body>`);
  const img = page.locator('#p');
  await img.evaluate((i) => i.decode());
  await img.screenshot({ path: path.join(outDir, `${name}.jpg`), type: 'jpeg', quality: QUALITY });
  await page.context().close();
  made.push(`${name}.jpg`);
  step(`${name}.jpg`);
};
const download = async (page, click) => {
  const [file] = await Promise.all([page.waitForEvent('download'), click()]);
  const at = path.join(os.tmpdir(), `wk-docs-${process.pid}-${Date.now()}`);
  await file.saveAs(at);
  const buf = fs.readFileSync(at);
  fs.rmSync(at, { force: true });
  return { buf, name: file.suggestedFilename() };
};
/** A page of its own for some pictures, only when one of them is wanted. */
const take = async (names, how, run) => {
  if (!names.some(wanted)) return;
  const page = await open(how);
  try {
    await run(page);
  } finally {
    await page.context().close();
  }
};
const openLibrary = async (name) => {
  const libs = await call('/api/libraries');
  const lib = libs.libraries.find((l) => l.name === name);
  if (lib && libs.open !== lib.id) await call(`/api/libraries/${lib.id}/open`, 'POST', {});
  return !!lib;
};

try {
  // ---- Oros, from the first-run wizard ------------------------------------------------------------------------------
  const fresh = (await call('/api/setup')).needed;
  if (fresh) {
    const page = await open();
    const next = () => page.getByRole('button', { name: /^Next/ }).click();
    await page.goto(base);
    await page.waitForURL(/\/start$/);
    await page.getByRole('button', { name: /Play in Oros/ }).click();
    await page.getByRole('button', { name: /Add the Oros worldbook/ }).click();
    await page.getByText('Added', { exact: true }).waitFor({ timeout: 180000 });
    await next();
    await next();
    await page.getByLabel('Campaign name').fill('The Loose Thread');
    await page.getByLabel('Party').fill('Brakka Thornweald\nOrrin Sallowmere\nTamsin Vey\nWren Ashdown');
    await next();
    await page.getByRole('button', { name: /Start playing/ }).click();
    await page.waitForURL(`${base}/campaign`);
    await page.context().close();
    const libs = await call('/api/libraries');
    await call(`/api/libraries/${libs.open}`, 'PATCH', { name: 'Oros' });
    step('Oros added from the first-run wizard, with The Loose Thread and its party');
    await setUpOros();
    step('the campaign: its party, two sessions (one live, in a fight), quests, a second campaign, reveals and battle maps');
  } else {
    await openLibrary('Oros');
    step('not a fresh data folder: using what an earlier run set up');
  }
  await orosPictures();
  // The world of one's own is made once, in a library of its own; its first pictures are taken on the way.
  if (!(await call('/api/libraries')).libraries.some((l) => l.name === 'Ostmark')) await ownWorld();
  else if (only.some((n) => ['start-world', 'getting-started'].includes(n))) console.log('  (start-world and getting-started are made only with the library Ostmark, the first time)');
  if (await openLibrary('Ostmark')) {
    await ostmarkPictures();
    await openLibrary('Oros');
    await libraryPictures();
  } else console.log('  (no library called Ostmark: an earlier run stopped before making it)');
} catch (e) {
  errors.push(`FAILED: ${e.stack ?? e.message}`);
} finally {
  await browser.close();
}

console.log(`\n${made.length} pictures written to ${outDir}.`);
console.log(
  'Not made here (put together by hand, kept as they are): world-map-closer.jpg, world-map-landmarks.jpg, world-map-named.jpg, world-map-pen.jpg and the comparisons with the painted map of Oros (world-map-oros-*.jpg).',
);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

// ---- What the pictures need ------------------------------------------------------------------------------------------

async function setUpOros() {
  const camp = (await call('/api/campaigns/active')).id;
  const chars = await call(`/api/characters?campaign_id=${camp}`);
  const pc = (first) => chars.find((c) => c.name.startsWith(first));
  const sheets = {
    Brakka: [
      'Cal',
      'Dwarf',
      'Cleric',
      {
        abilities: { STR: 14, DEX: 10, CON: 14, INT: 10, WIS: 16, CHA: 12 },
        saves: ['WIS', 'CHA'],
        skills: ['Insight', 'Medicine', 'Religion'],
        ac: 18,
        maxHp: 19,
        hp: 19,
        hitDie: 'd8',
        background: 'Acolyte',
        size: 'Medium',
        shield: true,
      },
    ],
    Orrin: [
      'Bea',
      'Elf',
      'Wizard',
      {
        abilities: { STR: 8, DEX: 14, CON: 12, INT: 16, WIS: 12, CHA: 10 },
        saves: ['INT', 'WIS'],
        skills: ['Arcana', 'History', 'Perception'],
        ac: 12,
        maxHp: 14,
        hp: 14,
        hitDie: 'd6',
        background: 'Sage',
        size: 'Medium',
      },
    ],
    Tamsin: [
      'Ash',
      'Human',
      'Fighter',
      {
        abilities: { STR: 16, DEX: 12, CON: 14, INT: 10, WIS: 12, CHA: 10 },
        saves: ['STR', 'CON'],
        skills: ['Athletics', 'Intimidation', 'Perception'],
        ac: 18,
        maxHp: 22,
        hp: 17,
        hitDie: 'd10',
        background: 'Soldier',
        size: 'Medium',
      },
    ],
    Wren: [
      'Dee',
      'Halfling',
      'Rogue',
      {
        abilities: { STR: 8, DEX: 16, CON: 12, INT: 12, WIS: 14, CHA: 12 },
        saves: ['DEX', 'INT'],
        skills: ['Investigation', 'Perception', 'Sleight of Hand', 'Stealth'],
        expertise: ['Perception', 'Stealth'],
        ac: 14,
        maxHp: 15,
        hp: 11,
        hitDie: 'd8',
        background: 'Criminal',
        size: 'Small',
      },
    ],
  };
  for (const [first, [player, species, cls, sheet]] of Object.entries(sheets))
    await call(`/api/characters/${pc(first).id}`, 'PATCH', { player, species, class_name: cls, level: 2, sheet: { speed: '30 ft.', ...sheet } });

  // The first adventure of Oros, in play in the first session, which is live; the second session is prepared.
  const adventure = (await call('/api/adventures')).find((a) => a.title === 'The Dead Man at the Crooked Nail' && a.campaign_id == null) ?? fail('no adventure The Dead Man at the Crooked Nail');
  const copy = await call(`/api/adventures/${adventure.id}/copy`, 'POST', { campaignId: camp });
  const firstScene = (await call(`/api/scenes?adventure_id=${copy.id}`))[0];
  const one = await call('/api/sessions/next', 'POST', { campaignId: camp, title: 'The Dead Man at the Crooked Nail' });
  await call(`/api/sessions/${one.id}`, 'PATCH', {
    prep: {
      ...one.prep,
      partyLocation: 'The Crooked Nail, Hollow Refuge, first light',
      goals: 'Name the dead man before sundown, and keep the factions from drawing steel inside the walls.',
      adventureIds: [copy.id],
    },
    current_scene_id: firstScene.id,
  });
  await call(`/api/sessions/${one.id}/start`, 'POST', {});
  const two = await call('/api/sessions/next', 'POST', { campaignId: camp, title: 'Two more stops' });
  await call(`/api/sessions/${two.id}`, 'PATCH', {
    prep: {
      ...two.prep,
      goals: 'Aftermath, and a reason to cross the sea. The thread tugs east, across the Black Tides, toward the second end.',
      scenes: "Back at the Nail: Mara, and what she remembers now.\nThe factions' answers: whoever got the tube, whoever didn't.\nGetting to the coast and a ship.",
      partyLocation: 'The waystone of the Crossroads of Fate, at nightfall',
      questions: 'Does the party go east at once, or spend a few days in the Refuge first? Each day the factions get a little more interested.',
    },
  });
  for (const [title, description] of [
    ['A name by sundown', 'A dead man sits at the corner table of the Crooked Nail. Nobody saw him come in, and the doors were barred all night. Mara Venn wants him named before the town hears.'],
    ['Keep the peace in the Refuge', "Every faction agent in town wants the dead man's courier tube. If one of them takes it by force inside the walls, the Lantern Truce is broken."],
  ])
    await call('/api/quests', 'POST', { campaign_id: camp, title, description, status: 'open', player_visible: true });

  // A fight in the second round, on Tamsin's turn.
  const who = (o) => ({ initiativeBonus: 0, tempHp: 0, conditions: [], concentration: null, isPC: false, hidden: false, entityId: null, notes: '', defeated: false, ...o });
  const hero = (first, initiative, more = {}) => {
    const c = pc(first);
    return who({ id: `pc-${c.id}`, name: c.name, initiative, hp: sheets[first][3].hp, maxHp: sheets[first][3].maxHp, ac: sheets[first][3].ac, isPC: true, characterId: c.id, ...more });
  };
  await call('/api/encounters', 'POST', {
    campaign_id: camp,
    session_id: one.id,
    title: 'Ambush at the Crooked Nail',
    status: 'running',
    round: 2,
    turn_index: 2,
    combatants: [
      hero('Wren', 19),
      who({ id: 'captain', name: 'Bandit Captain', playerName: 'The scarred woman', initiative: 16, hp: 52, maxHp: 65, ac: 15, statblockId: 'srd:bandit-captain', xp: 450 }),
      hero('Tamsin', 14),
      who({ id: 'bandit-1', name: 'Bandit 1', initiative: 12, hp: 4, maxHp: 11, ac: 12, statblockId: 'srd:bandit', conditions: ['Prone'], group: 'bandits', xp: 25 }),
      who({ id: 'bandit-2', name: 'Bandit 2', initiative: 12, hp: 11, maxHp: 11, ac: 12, statblockId: 'srd:bandit', group: 'bandits', xp: 25 }),
      hero('Orrin', 11, { concentration: 'Sleep' }),
      hero('Brakka', 7),
    ],
  });

  // What players know: what the published handbook of Oros shows; of Hollow Refuge, its overview to everyone and its
  // sites and services to The Loose Thread alone.
  await call('/api/handbook-reveals', 'POST', {});
  const refuge = await byName('Hollow Refuge', 'settlement');
  await call(`/api/entities/${refuge.id}`, 'PATCH', {
    revealed: true,
    revealed_sections: ['Overview'],
    summary: 'A walled refuge at the edge of the Hollow Marches, where travellers trade news for shelter.',
  });
  await call(`/api/entities/${refuge.id}/reveals`, 'POST', { campaign_id: camp, sections: ['Sites and services'] });
  for (const name of ['The Hollow Marches', 'Aetheris']) await call(`/api/entities/${(await byName(name)).id}`, 'PATCH', { revealed: true });
  const ashen = await call('/api/campaigns', 'POST', { title: 'The Ashen Road', premise: 'A caravan east, and what it carries.' });
  await call(`/api/entities/${refuge.id}/reveals`, 'POST', { campaign_id: ashen.id, sections: [] });
  for (const name of ['The Crossroads of Fate', 'Mara Venn', 'Hollow Refuge']) await call(`/api/entities/${(await byName(name)).id}`, 'PATCH', { favorite: true });

  // Battle maps: a dungeon with a key, a town in districts with an inn of its own and a way down, a ship, a place adrift.
  const realm = (id) => id;
  const vault = await call('/api/entities', 'POST', {
    name: 'The Sunken Vault',
    type: 'dungeon',
    realm: realm('aetheris'),
    summary: 'A drowned treasury under the Hollow Marches, dry again for the first time in a century.',
    body: '## Rooms\n\n1. **Entry stair**\n2. **Guard room**\n3. **Great hall**\n4. **Crypt**\n5. **Shrine**\n6. **Well room**\n7. **Treasury**\n8. **Cells**\n9. **Gallery**\n10. **Barracks**\n11. **Warden’s room**\n',
  });
  const vaultPlan = (await call(`/api/entities/${vault.id}/plan`)).suggested;
  const item = (id, kind, title, more) => ({ id, kind, title, text: '', ...more });
  await call(`/api/entities/${vault.id}/plan`, 'PUT', {
    ...vaultPlan,
    key: vaultPlan.names.map((name, i) => ({
      id: `room-${i + 1}`,
      name,
      drawnAs: name,
      aloud: i === 1 ? 'Two benches and an overturned table. The ashes in the brazier are still warm, and somebody has been at the wall with a chisel.' : '',
      items:
        i === 1
          ? [
              item('watch', 'encounter', 'The night watch', {
                text: 'They stand in the alcoves until the door to the hall is touched.',
                creatures: [
                  { name: 'Skeleton', count: 4, id: 'srd:skeleton' },
                  { name: 'Ghoul', count: 1, id: 'srd:ghoul' },
                ],
              }),
              item('needle', 'trap', 'Needle in the lock', { text: 'On the iron-bound chest. Seen by anyone who looks into the keyhole with a light.', dc: 15, damage: '2d10 poison' }),
              item('chest', 'loot', 'In the chest', {
                coins: '140 gp, 60 sp',
                things: [
                  { name: 'Potion of Healing', count: 2 },
                  { name: 'Keys to the cells', count: 1 },
                ],
              }),
            ]
          : [],
    })),
  });
  const ford = await call('/api/entities', 'POST', {
    name: 'Marrow Ford',
    type: 'settlement',
    realm: realm('aetheris'),
    summary: 'A walled market town at the ford of the Marrow, where the west road crosses.',
    fields: [['Population', '9000']],
    body: [
      '## Overview\n\nA walled market town at the ford of the river Marrow, where the west road crosses it. Six wards, a market square and an inn for every gate.',
      '## Places\n\n1. **Market square**\n2. **The Drowned Lantern**\n3. **The ford bridge**\n4. **Toll house**\n5. **Temple of the Ferryman**\n6. **Tanners’ row**\n7. **West gate**\n8. **Granary**',
    ].join('\n\n'),
  });
  const inn = await call('/api/entities', 'POST', {
    name: 'The Drowned Lantern',
    type: 'building',
    realm: realm('aetheris'),
    parent_id: ford.id,
    summary: 'An inn on the market square, and the cellar under it.',
    body: [
      '## Overview\n\nAn inn on the market square of Marrow Ford, with rooms upstairs and a deep cellar.',
      '## Rooms\n\n1. **Common room**\n2. **Kitchen**\n3. **Taproom**\n4. **Stable**\n5. **Guest room**\n6. **Guest room**\n7. **Guest room**\n8. **Guest room**\n9. **Keeper’s room**\n10. **Cellar**\n11. **Cold store**',
    ].join('\n\n'),
  });
  const run = await call('/api/entities', 'POST', {
    name: 'The Smugglers’ Run',
    type: 'dungeon',
    realm: realm('aetheris'),
    summary: 'Tunnels from the inn’s cellar to the river.',
    body: '## Rooms\n\n1. **Foot of the stairs**\n2. **Store**\n3. **The long tunnel**\n4. **River door**\n',
  });
  const fordPlan = (await call(`/api/entities/${ford.id}/plan`)).suggested;
  await call(`/api/entities/${ford.id}/plan`, 'PUT', {
    ...fordPlan,
    key: fordPlan.names.map((name, i) => ({ id: `place-${i + 1}`, name, drawnAs: name, aloud: '', items: [], ...(i === 1 ? { record: inn.id } : {}) })),
  });
  const innPlan = (await call(`/api/entities/${inn.id}/plan`)).suggested;
  const cellar = innPlan.names.findIndex((n) => /cellar/i.test(n));
  await call(`/api/entities/${inn.id}/plan`, 'PUT', {
    ...innPlan,
    key: innPlan.names.map((name, i) => ({
      id: `room-${i + 1}`,
      name,
      drawnAs: name,
      aloud: '',
      items: i === cellar ? [item('down', 'way', 'Stairs down', { text: 'Behind the racks, a door that was bricked up and is not any more.', entity: run.id })] : [],
    })),
  });
  await call(`/api/entities/${run.id}/plan`, 'PUT', (await call(`/api/entities/${run.id}/plan`)).suggested);
  // Kept as first drawn: the rest of the plans in the pictures.
  const keep = async (id) => call(`/api/entities/${id}/plan`, 'PUT', (await call(`/api/entities/${id}/plan`)).suggested);
  const starwind = await call('/api/entities', 'POST', {
    name: 'The Starwind',
    type: 'landmark',
    realm: realm('ethereal'),
    fields: [['Used for', 'A ship of the void']],
    summary: 'A ship that sails between the stars.',
    body: '## Overview\n\nA three-decked ship that sails the void among the stars.',
  });
  const archive = await call('/api/entities', 'POST', {
    name: 'The Unmoored Archive',
    type: 'dungeon',
    realm: realm('ethereal'),
    summary: 'A library adrift between worlds, its rooms come loose from one another.',
    body: '## Overview\n\nA library adrift between worlds. Its rooms float apart in the mist; a door opens on another that shares its letter.\n\n## Rooms\n\n1. **Entry stair**\n2. **Reading room**\n3. **Hall of pillars**\n4. **Map room**\n5. **Bindery**\n6. **Catalogue**\n7. **Long gallery**\n',
  });
  for (const id of [starwind.id, archive.id, (await byName('Zepharyos', 'settlement')).id]) await keep(id);
  // Hollow Refuge drawn as the guide shows it: a walled town by a river.
  await call(`/api/entities/${refuge.id}/plan`, 'PUT', { ...(await call(`/api/entities/${refuge.id}/plan`)).suggested, town: 'town', water: 'river', walled: true });
}

async function orosPictures() {
  const camp = (await call('/api/campaigns/active')).id;
  const refuge = await byName('Hollow Refuge', 'settlement');
  const maps = await call('/api/maps');
  const world = maps.find((m) => m.name === 'The World');
  const ethereal = maps.find((m) => m.name === 'The Ethereal Realm');

  await take(['dashboard'], {}, async (page) => {
    // A few records looked at first, for "Pick up where you left off".
    for (const name of ['The Blind Seer', 'Mara Venn', 'Celestial Order', 'The Crossroads of Fate', 'The Hollow Marches', 'Hollow Refuge']) {
      await page.goto(`${base}/e/${(await byName(name)).id}`);
      await page.getByRole('button', { name: 'More actions' }).waitFor();
    }
    await page.getByRole('link', { name: 'World Dashboard' }).first().click();
    await page.getByText('Pick up where you left off').waitFor();
    // The checklist for a first session is done with: closed, as a GM who has played a while has it.
    const hide = page.getByRole('button', { name: 'Hide Getting started' });
    if (await hide.count()) {
      await hide.click();
      await page.getByText('Getting started').waitFor({ state: 'detached' });
    }
    await save(page, 'dashboard');
  });

  await take(['record', 'quick-peek', 'reveal-per-campaign'], {}, async (page) => {
    await page.goto(`${base}/e/${refuge.id}`);
    await page.getByRole('button', { name: 'More actions' }).waitFor();
    await save(page, 'record');
    await page.getByRole('link', { name: 'The Hollow Marches' }).first().hover();
    await page.getByRole('button', { name: /Open beside/ }).waitFor();
    await save(page, 'quick-peek');
    await page.mouse.move(5, 500);
    // Who knows what: Hollow Refuge revealed to The Loose Thread only.
    await page.getByRole('tab', { name: /Reveal to players/ }).click();
    await page.getByText(/what the loose thread’s players see/i).waitFor();
    await save(page, 'reveal-per-campaign');
  });

  await take(['handbook-address', 'session-prep', 'party'], {}, async (page) => {
    await page.goto(`${base}/campaign`);
    await page
      .getByText('The players’ handbook', { exact: true })
      .first()
      .evaluate((h) => {
        h.scrollIntoView({ block: 'start' });
        document.getElementById('main-scroll')?.scrollBy(0, -80);
      });
    await save(page, 'handbook-address');
    const sessions = await call(`/api/sessions?campaign_id=${camp}`);
    await page.goto(`${base}/session/${sessions.find((s) => s.number === 2).id}`);
    await page.getByText('Two more stops').first().waitFor();
    await save(page, 'session-prep');
    await page.goto(`${base}/campaign/party`);
    await page.getByText('Brakka Thornweald').first().click();
    await page.getByRole('heading', { name: 'Brakka Thornweald' }).waitFor();
    await save(page, 'party');
  });

  // In Dark Codex: the live session, the world map with Hollow Refuge's panel open, and the Ethereal Realm.
  await take(['live-session', 'atlas', 'ethereal'], { theme: 'dark' }, async (page) => {
    await page.goto(`${base}/campaign/live`);
    await page.getByText('Tamsin Vey').first().waitFor();
    await save(page, 'live-session');
    await page.goto(`${base}/atlas/explore/${world.id}`);
    await page.getByPlaceholder('Find a place on this map').fill('Hollow Refuge');
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'Hollow Refuge' }).first().waitFor();
    await page.waitForTimeout(1200);
    await save(page, 'atlas');
    await page.goto(`${base}/atlas/explore/${ethereal.id}`);
    await page.waitForTimeout(1500);
    await save(page, 'ethereal');
  });

  // A region's borders being drawn on the map.
  await take(['region'], {}, async (page) => {
    await page.goto(`${base}/atlas/explore/${world.id}`);
    await page.getByPlaceholder('Find a place on this map').fill('The Hollow Marches');
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'The Hollow Marches' }).first().waitFor();
    await page.getByRole('button', { name: 'Reshape its outline' }).click();
    await page.waitForTimeout(1200);
    await save(page, 'region.jpeg');
  });

  // The handbook, as players see it, with the fight's initiative: on a computer, and on a phone in Dark Codex.
  if (['handbook', 'handbook-phone-entry', 'handbook-phone-map'].some(wanted)) {
    await call('/api/table', 'POST', { open: true });
    const handbook = await call(`/api/campaigns/${camp}/handbook`);
    const table = `http://127.0.0.1:${handbook.port}/player/c/${handbook.code}`;
    await take(['handbook'], { player: true }, async (page) => {
      await page.goto(table);
      await page
        .getByText(/Tamsin Vey.s turn/)
        .first()
        .waitFor({ timeout: 15000 });
      await save(page, 'handbook');
    });
    const { defaultBrowserType: _, ...iphone } = playwright.devices['iPhone 13'];
    let engine = playwright.chromium;
    try {
      if (fs.existsSync(playwright.webkit.executablePath())) engine = playwright.webkit;
    } catch {
      // no WebKit here: the phone is drawn by Chromium
    }
    await take(['handbook-phone-entry', 'handbook-phone-map'], { theme: 'dark', device: iphone, engine, player: true }, async (page) => {
      await page.goto(`${table}/e/${refuge.id}`);
      await page
        .getByRole('heading', { name: /Hollow Refuge/ })
        .first()
        .waitFor({ timeout: 15000 });
      await save(page, 'handbook-phone-entry');
      await page.goto(`${table}/maps/${world.id}`);
      await page.waitForTimeout(2000);
      await save(page, 'handbook-phone-map');
    });
    await call('/api/table', 'POST', { open: false });
  }

  // Battle maps, at 1440 × 1040.
  const plan = async (page, name) => {
    await page.goto(`${base}/e/${(await byName(name)).id}/plan`);
    await page.getByTestId('plan-drawing').waitFor();
    await page.getByTestId('plan-drawing').evaluate((i) => i.decode());
  };
  const tall = { viewport: { width: 1440, height: 1040 } };
  await take(['plan', 'plan-key'], tall, async (page) => {
    await plan(page, 'The Sunken Vault');
    await save(page, 'plan');
    await page.getByTestId('plan-room').nth(1).click();
    await page.getByTestId('key-room').waitFor();
    await page.getByTestId('key-room').evaluate((r) => {
      r.scrollIntoView({ block: 'start' });
      document.getElementById('main-scroll')?.scrollBy(0, -90);
    });
    await save(page, 'plan-key');
  });
  for (const [name, file] of [
    ['Hollow Refuge', 'plan-town'],
    ['Marrow Ford', 'plan-districts'],
    ['The Starwind', 'plan-ship'],
    ['Zepharyos', 'plan-aloft'],
    ['The Unmoored Archive', 'plan-adrift'],
  ])
    await take([file], tall, async (page) => {
      await plan(page, name);
      await save(page, file);
    });
  await take(['plan-joined'], tall, async (page) => {
    await plan(page, 'The Drowned Lantern');
    await page.locator('[data-testid="plan-room"][title$=". Cellar"]').click();
    await page.getByTestId('key-room').waitFor();
    await page.getByTestId('key-room').evaluate((r) => {
      r.scrollIntoView({ block: 'start' });
      document.getElementById('main-scroll')?.scrollBy(0, -60);
    });
    await save(page, 'plan-joined');
  });
  // Painted, as pictures of their own.
  for (const [name, file] of [
    ['The Sunken Vault', 'plan-painted'],
    ['Marrow Ford', 'plan-painted-town'],
  ])
    await take([file], tall, async (page) => {
      await plan(page, name);
      await page.getByLabel('Style').selectOption('painted');
      const inked = async () => decodeURIComponent((await page.getByTestId('plan-drawing').getAttribute('src')) ?? '');
      for (let tries = 0; tries < 100 && !(await inked()).includes('<image'); tries++) await page.waitForTimeout(100);
      const { buf } = await download(page, () => page.getByTestId('plan-png').click());
      await page.getByLabel('Style').selectOption('ink');
      await savePicture(buf, file, 1100);
    });
  // Changed by hand: two rooms locked in place, and the treasury picked, with handles on its sides. A room picked in
  // the key is the one chosen when changing by hand begins.
  await take(['plan-edit'], tall, async (page) => {
    await plan(page, 'The Sunken Vault');
    for (const n of [2, 3]) {
      await page.getByTestId('plan-room').nth(n).click();
      await page.getByTestId('plan-edit').click();
      const lock = page.getByTestId('plan-lock-room');
      if ((await lock.textContent())?.includes('Lock in place')) await lock.click();
      await page.getByTestId('plan-edit-done').click();
    }
    await page.getByTestId('plan-room').nth(6).click();
    await page.getByTestId('plan-edit').click();
    await page.getByTestId('plan-chosen').waitFor();
    await page.getByTestId('plan-editor').evaluate((e) => e.scrollIntoView());
    await save(page, 'plan-edit');
  });

  // The world map page, on the map of Oros, with Kaelholm picked; the sheet itself.
  await take(['world-map-by-hand', 'world-map-zoom', 'world-map-oros'], { viewport: { width: 1500, height: 900 } }, async (page) => {
    await page.goto(`${base}/atlas/world-map`);
    await page.getByTestId('world-drawing').waitFor();
    const kaelholm = await page.locator('input[value="Kaelholm"]').elementHandle();
    await kaelholm.click();
    await save(page, 'world-map-by-hand');
    if (wanted('world-map-oros')) {
      const oros = await download(page, () => page.getByTestId('world-png').click());
      await savePicture(oros.buf, 'world-map-oros', 1400);
    }
    if (wanted('world-map-zoom')) {
      // Three times as large: picking Kaelholm again brings it into view on the larger sheet.
      for (let i = 0; i < 3; i++) await page.getByTestId('world-zoom-in').click();
      await kaelholm.click();
      await save(page, 'world-map-zoom');
    }
  });

  // A world made by the app round an inner sea, from a fixed map number so that it comes out the same each time.
  await take(['world-map-inner'], { viewport: { width: 1500, height: 900 } }, async (page) => {
    await page.goto(`${base}/atlas/world-map`);
    await page.getByTestId('world-drawing').waitFor();
    await page.getByTestId('world-start-made').click();
    await page.getByLabel('The shape of it').selectOption('inner');
    await page.getByLabel('Map number').fill(String(INNER_SEED));
    await page.getByLabel('Map number').blur();
    await settle(page);
    const inner = await download(page, () => page.getByTestId('world-png').click());
    await savePicture(inner.buf, 'world-map-inner', 1400);
  });
}

async function ownWorld() {
  // A second library, a world of one's own, from the wizard.
  await call('/api/libraries', 'POST', { name: 'Ostmark', open: true });
  const page = await open();
  const next = () => page.getByRole('button', { name: /^Next/ }).click();
  await page.goto(base);
  await page.waitForURL(/\/start$/);
  await page.getByRole('button', { name: /Build my own world/ }).click();
  await page.getByLabel('World name').fill('Ostmark');
  await page.getByLabel('Pitch').fill('A cold world of iron kings, where the old roads still remember who built them.');
  await page.getByRole('radio', { name: 'Set it now' }).click();
  await page.getByLabel('Starting year').fill('1247');
  await page.getByLabel('Year name').fill('AR');
  await next();
  await page.getByRole('radio', { name: /Several continents/ }).click();
  await page.getByLabel('Continent 1').fill('Vael');
  await page.getByLabel('Continent 2').fill('Durn');
  await page.getByRole('button', { name: 'Add a plane' }).click();
  await page.getByLabel('Plane 3').fill('The Drowned Court');
  await save(page, 'start-world');
  await next();
  await page.getByText('SRD 5.2.1').waitFor();
  await next();
  await page.getByLabel('Campaign name').fill('The Iron Crown');
  await page.getByLabel('Town name').fill('Harrowgate');
  await page.getByLabel('Party').fill('Ash\nBree\nCorvin');
  await next();
  await next();
  await page.getByRole('button', { name: /Create my world/ }).click();
  await page.waitForURL(`${base}/campaign`);
  await page.getByText('Getting started').waitFor();
  await save(page, 'getting-started');
  await page.context().close();
  step('Ostmark, a world of one’s own, made in a library of its own');
}

async function ostmarkPictures() {
  // A new NPC, guided to its last step, and the same as Markdown.
  await take(['new-guided', 'new-advanced'], {}, async (page) => {
    await page.goto(`${base}/new?type=npc`);
    await page.getByLabel('Name', { exact: true }).fill('Maren Holt');
    for (const [label, value] of Object.entries({ Pronouns: 'she/her', Species: 'Human', Looks: 'Salt-white hair, a ferryman’s coat two sizes too big', Home: 'Harrowgate' })) {
      const field = page.getByLabel(label, { exact: true });
      if (await field.count()) await field.first().fill(value);
    }
    await page.getByRole('button', { name: /^Next/ }).click();
    await page.getByLabel('Who they are').fill('The ferry-keeper of Harrowgate, who knows every face that crosses the river and forgets none. She drinks at @[The Lantern Inn] most nights.');
    await page.getByRole('list', { name: 'Steps' }).getByRole('button').last().click();
    await save(page, 'new-guided');
    await page.getByRole('radio', { name: 'Advanced' }).click();
    await save(page, 'new-advanced');
  });

  // Sharing Ostmark as a worldbook; the file made is then on this computer, for the other library's Worldbooks.
  await take(['share-worldbook', 'worldbooks'], {}, async (page) => {
    await page.goto(`${base}/worldbooks`);
    await page.getByRole('button', { name: /Share as a worldbook/ }).click();
    await page.getByLabel('Name', { exact: true }).fill('Ostmark');
    await page.getByLabel(/^By/).fill('The Ostmark table');
    await page.getByLabel('What it is').fill('A cold world of iron kings, where the old roads still remember who built them.');
    await page.getByLabel(/^Licence/).fill('CC BY 4.0');
    await save(page, 'share-worldbook');
    const book = await download(page, () => page.getByRole('link', { name: /Make the .worldbook/ }).click());
    if (!(await call('/api/setting-packs')).packs.some((p) => p.name === 'Ostmark')) await upload('/api/worldbooks/add', book.buf, book.name);
  });
}

async function libraryPictures() {
  const libs = await call('/api/libraries');
  const copy = 'Oros (a copy to try things in)';
  if (!libs.libraries.some((l) => l.name === copy)) await call(`/api/libraries/${libs.open}/duplicate`, 'POST', { name: copy });
  await take(['worldbooks', 'libraries'], {}, async (page) => {
    await page.goto(`${base}/worldbooks`);
    await page.getByText('Ostmark').first().waitFor();
    await save(page, 'worldbooks');
    await page.goto(`${base}/libraries`);
    await page.locator(`input[value="${copy}"]`).waitFor();
    await page.getByRole('button', { name: 'Library', exact: true }).click();
    await page.getByRole('group', { name: 'Libraries' }).waitFor();
    await save(page, 'libraries');
  });
}
