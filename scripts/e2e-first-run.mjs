/**
 * The first run in a real browser (docs/OWN_WORLD_PLAN.md §2.6): a fresh install, one way or the other, Next, Next, Finish.
 * Start the app on an empty data folder first, then:
 *   node scripts/e2e-first-run.mjs <baseUrl> own [screenshotDir]
 *   node scripts/e2e-first-run.mjs <baseUrl> setting [screenshotDir]
 * "own" builds a world of one's own (shape, calendar, a campaign with a town and party, a map, the records that teach,
 * then removes them); "setting" adds the Oros worldbook (the whole world, with no file to choose) and starts a campaign in it.
 */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

const [base = 'http://127.0.0.1:4310', mode = 'own', shots = null] = process.argv.slice(2);
const errors = [];
const step = (m) => console.log('✓', m);
const shot = async (page, name) => shots && (fs.mkdirSync(shots, { recursive: true }), await page.screenshot({ path: path.join(shots, `${name}.png`) }));
const api = (url, init) => fetch(`${base}${url}`, init).then((r) => r.json());
const post = (url, body) => api(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

/** A small PNG to upload as the world's map. */
function mapPng() {
  const w = 400;
  const h = 250;
  const rows = [];
  for (let y = 0; y < h; y++) {
    const row = Buffer.alloc(1 + w * 3);
    for (let x = 0; x < w; x++) row.set([60 + Math.floor((x * 120) / w), 110 + Math.floor((y * 80) / h), 70], 1 + x * 3);
    rows.push(row);
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const file = path.join(os.tmpdir(), `wk-e2e-map-${process.pid}.png`);
  fs.writeFileSync(
    file,
    Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]),
  );
  return file;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(`console: ${m.text()}`));
const next = () => page.getByRole('button', { name: /^Next/ }).click();

try {
  if (!(await api('/api/setup')).needed) throw new Error('This library is not fresh: start the app on an empty data folder');
  await page.goto(base);
  await page.waitForURL(/\/start$/);
  await page.getByRole('heading', { name: 'How would you like to start?' }).waitFor();
  await shot(page, '01-welcome');
  step('a fresh library opens on Start your world');

  if (mode === 'own') {
    await page.getByRole('button', { name: /Build my own world/ }).click();
    await page.getByLabel('World name').fill('Ostmark');
    await page.getByLabel('Pitch').fill('A cold world of iron kings and drowned gods.');
    await page.getByRole('radio', { name: 'Set it now' }).click();
    await page.getByLabel('Starting year').fill('1247');
    await page.getByLabel('Year name').fill('AR');
    await page.getByText('First Month 1, 1247 AR').waitFor();
    await shot(page, '02-world');
    await next();
    await page.getByRole('radio', { name: /A world and another plane/ }).click();
    await page.getByLabel('Continent 1').fill('Vael');
    await page.getByLabel('Plane 2').fill('The Drowned Court');
    await shot(page, '03-shape');
    await next();
    await page.getByText('SRD 5.2.1').waitFor();
    await next();
    await page.getByLabel('Campaign name').fill('The Iron Crown');
    await page.getByLabel('Town name').fill('Harrowgate');
    await page.getByLabel('Party').fill('Ash\nBree\nCorvin');
    await next();
    await page.getByLabel('Map image').setInputFiles(mapPng());
    await next();
    await shot(page, '04-finish');
    await page.getByRole('button', { name: /Create my world/ }).click();
    await page.waitForURL(`${base}/campaign`); // the wizard ends on the campaign it made (1.1.21)
    await page.getByText('Getting started').waitFor();
    await shot(page, '05-dashboard');
    const realms = (await api('/api/realms')).map((r) => r.name);
    if (!['Ostmark', 'Vael', 'The Drowned Court'].every((n) => realms.includes(n))) throw new Error(`realms: ${realms}`);
    const camp = await api(`/api/campaigns/${(await api('/api/campaigns/active')).id}`);
    if (camp.title !== 'The Iron Crown' || !camp.starting_location_id) throw new Error('campaign');
    const chars = await api(`/api/characters?campaign_id=${camp.id}`);
    if (chars.length !== 3) throw new Error(`party: ${chars.length}`);
    const maps = await api('/api/maps');
    const pins = await api(`/api/markers?map_id=${maps[0]?.id}`);
    if (maps.length !== 1 || pins.length !== 1) throw new Error('map and its pin');
    if ((await api('/api/meta')).canonReview !== false) throw new Error('own world should be Canon at once');
    step('own world: Next, Next, Finish made the world, its shape and calendar, a campaign with a town and party, a map with a pin');
    await page.getByRole('link', { name: 'Read Start Here' }).click();
    await page.getByRole('link', { name: 'The Lantern Inn' }).first().waitFor();
    await shot(page, '06-start-here');
    await page.getByRole('link', { name: 'World Dashboard' }).first().click();
    await page.getByRole('button', { name: /Remove the tutorial records/ }).click();
    await page.getByRole('button', { name: 'Remove them' }).click();
    await page.getByText(/Removed 5 tutorial records/).waitFor();
    const left = (await api('/api/entities')).map((e) => e.name);
    if (left.join() !== 'Harrowgate') throw new Error(`after removing the tutorial records: ${left}`);
    step('the records that teach: Start Here links to them, and they go in one click; the town stays');
    // A record of each kind a GM makes opens (an item of one's own once broke its page), and the workshop works:
    // a stat block of its own on a creature, and rules of its own on an item.
    const realm = (await api('/api/entities'))[0].realm;
    const make = (name, type) => post('/api/entities', { name, type, realm, body: '## A first look\n\nSeen once.' });
    for (const [name, type] of [
      ['The Gate Warden', 'creature'],
      ['The Ost Blade', 'item'],
      ['The Crown of Ost', 'artifact'],
      ['Mother Ilse', 'npc'],
      ['The Hall of Blades', 'landmark'],
      ['The Wardens', 'faction'],
    ]) {
      const e = await make(name, type);
      await page.goto(`${base}/e/${e.id}`);
      await page.getByRole('button', { name: 'More actions' }).waitFor();
      if (await page.getByText('This screen hit an error').count()) throw new Error(`the page of a ${type} of one's own hit an error`);
      if (type === 'creature') {
        await page.getByRole('button', { name: 'Give it a stat block' }).click();
        await page.getByRole('radio', { name: 'Its own' }).click();
        await page.getByLabel('Armor Class').fill('17');
        await page.getByLabel('Hit Points').fill('9d10+27');
        await page.getByRole('button', { name: 'Save' }).click();
        await page.getByTestId('statblock-editor').waitFor({ state: 'detached' });
        await page.getByText('76 (9d10 + 27)').waitFor();
      }
      if (type === 'item') {
        await page.getByRole('button', { name: 'Give it rules' }).click();
        await page.getByLabel('What it does').fill('You have a +1 bonus to attack and damage rolls made with it.');
        await page.getByRole('button', { name: 'Save' }).click();
        await page.getByTestId('homebrew-editor').waitFor({ state: 'detached' });
        await page.getByText('You have a +1 bonus').waitFor();
        if (!(await api('/api/books/items?q=ost%20blade')).some((i) => i.source === 'Your own')) throw new Error('the item of one’s own is not among the items');
      }
    }
    step('records of one’s own open (creature, item, artifact, person, place, group); a stat block and an item’s rules are made');

    // The plan of a place (v0.9.24): drawn from the record's rooms, kept, and taken away as a picture of so many
    // pixels to a square. The picture is made by the browser itself, which no other test can stand in for.
    const vault = await post('/api/entities', {
      name: 'The Sunken Vault',
      type: 'dungeon',
      realm: (await api('/api/realms'))[0]?.id ?? 'world',
      body: '## Rooms\n\n1. **Entry stair**\n2. **Guard room**\n3. **Great hall**\n4. **Crypt**\n5. **Treasury**\n',
    });
    await page.goto(`${base}/e/${vault.id}`);
    await page.getByTestId('plan-panel').getByRole('link', { name: 'Draw a battle map' }).click();
    await page.getByTestId('plan-drawing').waitFor();
    const keyed = await page.getByTestId('plan-key').locator('li').count();
    if (keyed !== 5) throw new Error(`the plan has ${keyed} numbered places for a record that lists 5 rooms`);
    await page.getByTestId('plan-keep').getByRole('button', { name: 'Keep this battle map' }).click();
    await page.getByTestId('plan-keep').getByRole('button', { name: 'Kept' }).waitFor();
    const drawn = await page.getByTestId('plan-drawing').getAttribute('src');
    await page.getByTestId('plan-another').click();
    if ((await page.getByTestId('plan-drawing').getAttribute('src')) === drawn) throw new Error('"Draw another" drew the same plan');
    // Not kept, so the browser asks before the page is reloaded (1.1.16): leave it.
    page.once('dialog', (d) => void d.accept());
    await page.reload();
    await page.getByTestId('plan-drawing').waitFor();
    // The one drawn and not kept is offered back (1.1.16): thrown away here, for the one kept.
    await page.getByTestId('plan-offered').getByRole('button', { name: 'Discard it' }).click();
    if ((await page.getByTestId('plan-drawing').getAttribute('src')) !== drawn) throw new Error('the plan kept is not the plan shown on coming back');
    const plan = (await api(`/api/entities/${vault.id}/plan`)).saved;
    if (!plan || plan.names.length !== 5) throw new Error('the plan was not kept with the record');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('plan-png').click()]);
    const file = path.join(os.tmpdir(), `wk-e2e-plan-${Date.now()}.png`);
    await download.saveAs(file);
    const png = fs.readFileSync(file);
    fs.rmSync(file, { force: true });
    const [across, down] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    const size = await page.getByTestId('plan-drawing').evaluate((img) => [img.naturalWidth, img.naturalHeight]);
    if (png.subarray(1, 4).toString() !== 'PNG' || across !== size[0] || down !== size[1] || across % 70 || down % 70)
      throw new Error(`the plan's picture is ${across} × ${down} pixels, not the ${size.join(' × ')} of the drawing at 70 pixels to a square`);
    if (download.suggestedFilename() !== 'The Sunken Vault.png') throw new Error(`the plan's picture is called ${download.suggestedFilename()}`);
    // Painted (v0.9.29): the same plan on stone and rock from photographs, as a picture of the same size; ink is the one it comes back to.
    await page.getByLabel('Style').selectOption('painted');
    const inked = async () => decodeURIComponent((await page.getByTestId('plan-drawing').getAttribute('src')) ?? '');
    for (let tries = 0; tries < 80 && !(await inked()).includes('<image'); tries++) await page.waitForTimeout(100);
    if (!(await inked()).includes('<image')) throw new Error('the painted style has no pictures in it');
    const paintedSize = await page.getByTestId('plan-drawing').evaluate((img) =>
      img.decode().then(
        () => [img.naturalWidth, img.naturalHeight],
        () => [0, 0],
      ),
    );
    if (paintedSize.join() !== size.join()) throw new Error(`painted, the plan is ${paintedSize.join(' × ')}, not ${size.join(' × ')}`);
    if ((await page.getByLabel('Paper').count()) || (await page.getByLabel('Rock').count())) throw new Error('painted, the plan still asks about paper and rock');
    const [paintedFile] = await Promise.all([page.waitForEvent('download'), page.getByTestId('plan-png').click()]);
    const paintedPath = path.join(os.tmpdir(), `wk-e2e-plan-painted-${Date.now()}.png`);
    await paintedFile.saveAs(paintedPath);
    const paintedPng = fs.readFileSync(paintedPath);
    fs.rmSync(paintedPath, { force: true });
    if (paintedPng.readUInt32BE(16) !== across || paintedPng.length < png.length * 2)
      throw new Error(`the painted picture is ${paintedPng.length} bytes beside ink's ${png.length}: the photographs are not in it`);
    // Dressing is on until it is turned off, and the picture is plainer without it.
    const dressedSheet = await inked();
    if (!dressedSheet.includes('url(#t-glow)')) throw new Error('the painted plan has no torchlight');
    await page.getByLabel('Dressing').uncheck();
    for (let tries = 0; tries < 40 && (await inked()).length >= dressedSheet.length; tries++) await page.waitForTimeout(100);
    if ((await inked()).length >= dressedSheet.length) throw new Error('turning dressing off took nothing out of the drawing');
    await page.getByLabel('Dressing').check();
    await shot(page, '08a-plan-painted');
    await page.reload();
    await page.getByTestId('plan-drawing').waitFor();
    if ((await page.getByLabel('Style').inputValue()) !== 'painted') throw new Error('the style was not remembered');
    await page.getByLabel('Style').selectOption('ink');
    for (let tries = 0; tries < 40 && (await inked()).includes('<image'); tries++) await page.waitForTimeout(100);
    if ((await inked()).includes('<image')) throw new Error('ink still has the photographs in it');
    await page.getByRole('button', { name: 'Make it a map in the Atlas' }).click();
    await page.getByRole('link', { name: 'Open the map' }).waitFor();
    const made = (await api(`/api/entities/${vault.id}/plan`)).map;
    const detail = await api(`/api/maps/${made.id}/detail`);
    if (detail.map.width !== across || detail.markers.length !== 5 || detail.markers.some((m) => !m.hidden)) throw new Error('the Atlas map of the plan: its size or its pins are wrong');
    step(`a plan: drawn from the record’s five rooms, kept, drawn the same on coming back, saved as a ${across} × ${down} picture, made a map with five hidden pins`);
    // Its key (v0.9.25): a room opened from the drawing, something keyed to it, kept without being asked, and there
    // on coming back.
    await page.goto(`${base}/e/${vault.id}/plan`);
    await page.getByTestId('plan-drawing').waitFor();
    await page.getByTestId('plan-room').nth(1).click();
    const room = page.getByTestId('key-room');
    if ((await room.getByLabel('Its name').inputValue()) !== 'Guard room') throw new Error('the second number on the plan did not open the second room of the key');
    await room.getByLabel('Read aloud').fill('Two benches and an overturned table.');
    await room.getByRole('group', { name: 'Add to Guard room' }).getByRole('button', { name: 'Encounter' }).click();
    await room.getByRole('combobox', { name: 'Creature' }).fill('Skeleton');
    await room.getByLabel('How many').fill('3');
    await room.getByRole('group', { name: 'Suggest for Guard room' }).getByRole('button', { name: 'Trap' }).click();
    await room.getByTestId('key-item').nth(1).waitFor();
    // Kept a moment after the last change, without being asked: looked for until it is there.
    let second;
    for (let tries = 0; tries < 40; tries++) {
      second = (await api(`/api/entities/${vault.id}/plan`)).saved.key?.[1];
      if (second?.items.length === 2 && second.items[0].creatures[0].count === 3) break;
      await page.waitForTimeout(250);
    }
    if (!second || second.aloud !== 'Two benches and an overturned table.' || second.items.map((i) => i.kind).join() !== 'encounter,trap')
      throw new Error(`the key was not kept as it was written: ${JSON.stringify(second)}`);
    await page.getByTestId('plan-kept-state').getByText('Kept', { exact: true }).waitFor();
    if (second.items[0].creatures[0].id !== 'srd:skeleton' || second.items[0].creatures[0].count !== 3) throw new Error('the creature typed was not matched to its stat block');
    if (!second.items[1].dc || !second.items[1].title) throw new Error('the suggested trap has no difficulty or no name');
    // Keying a room does not move a wall.
    if ((await page.getByTestId('plan-drawing').evaluate((img) => [img.naturalWidth, img.naturalHeight])).join() !== size.join()) throw new Error('keying a room redrew the plan');
    await page.reload();
    await page
      .getByTestId('plan-key')
      .getByRole('button', { name: /Guard room.*Encounter.*Trap/s })
      .waitFor();
    await page.getByRole('button', { name: 'Write the key into the record' }).click();
    await page.getByText('The key is in the record’s text').waitFor();
    const written = (await api(`/api/entities/${vault.id}`)).entity.body;
    if (!/## Key to the battle map \(GM only\)[\s\S]*### 2\. Guard room[\s\S]*> Two benches[\s\S]*- \*\*Encounter:\*\* 3 × Skeleton\.[\s\S]*- \*\*Trap \(DC \d+/.test(written))
      throw new Error(`the key in the record's text is not as keyed:\n${written}`);
    await shot(page, '08-plan');
    step('its key: a room opened from the drawing, an encounter and a suggested trap keyed to it, kept unasked, there on coming back, written into the record for the GM only');

    // Changed by hand (v0.9.26), with the keyboard alone: a room drawn in the top corner of the sheet, which is always
    // free ground. It gets a number and a place in the key, is kept unasked as a drawing, and is there on coming back.
    const places = (await api(`/api/entities/${vault.id}/plan`)).saved.key.length;
    await page.getByTestId('plan-edit').click();
    await page.getByTestId('plan-tool-room').click();
    await page.getByTestId('plan-surface').focus();
    for (let i = 0; i < 80; i++) await page.keyboard.press('ArrowUp');
    for (let i = 0; i < 80; i++) await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page
      .getByTestId('plan-said')
      .getByText(`A new room, numbered ${places + 1}.`)
      .waitFor();
    const named = page.getByTestId('key-room').getByLabel('Its name');
    if ((await named.inputValue()) !== 'A new room') throw new Error('the room drawn by hand did not open in the key');
    await named.fill('Hidden shrine');
    // A door from it to the passage or room below, if there is one beside it, is not needed for this: a thing in it is.
    await page.getByTestId('plan-tool-thing').click();
    await page.getByLabel('What to set down').selectOption('altar');
    await page.getByTestId('plan-surface').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('plan-said').getByText('Altar set down.').waitFor();
    let byHand;
    for (let tries = 0; tries < 40; tries++) {
      byHand = (await api(`/api/entities/${vault.id}/plan`)).saved;
      if (byHand.drawn?.features.some((f) => f.kind === 'altar') && byHand.key?.[places]?.name === 'Hidden shrine') break;
      await page.waitForTimeout(250);
    }
    if (!byHand?.drawn || byHand.drawn.areas.length !== places + 1 || byHand.key.length !== places + 1 || byHand.key[places].name !== 'Hidden shrine')
      throw new Error(`the plan changed by hand was not kept as drawn: ${JSON.stringify({ areas: byHand?.drawn?.areas.length, key: byHand?.key?.length })}`);
    if (byHand.key[1].items.length !== 2) throw new Error('drawing a room lost what was keyed to another');
    await page.getByTestId('plan-undo').click();
    await page.getByTestId('plan-undo').click();
    if ((await page.getByTestId('plan-key').locator('ol > li').count()) !== places) throw new Error('undo did not take the new room away again');
    await page.getByRole('button', { name: 'Redo' }).click();
    await page.getByRole('button', { name: 'Redo' }).click();
    await shot(page, '08b-plan-by-hand');
    await page.getByTestId('plan-edit-done').click();
    await page.reload();
    await page.getByTestId('plan-by-hand-note').waitFor();
    if ((await page.getByTestId('plan-room').count()) !== places + 1) throw new Error('the room drawn by hand was not there on coming back');
    step('its plan changed by hand with the keyboard: a room drawn and named, an altar set down in it, undone and redone, kept unasked as a drawing, there on coming back');

    // Joined plans (v0.9.27): a level below, reached from one of its places. It is a record kept under this one with a
    // plan of its own; each plan has a link to the other.
    await page.getByTestId('plan-below').click();
    await page.getByTestId('plan-below-form').getByLabel('What the level below is called').fill('The Lower Vault');
    await page.getByTestId('plan-below-add').click();
    await page.getByTestId('plan-join-way').waitFor();
    const upper = (await api(`/api/entities/${vault.id}/plan`)).saved;
    const wayDown = upper.key.flatMap((r) => r.items).find((i) => i.kind === 'way');
    if (!wayDown?.entity || wayDown.title !== 'Stairs down') throw new Error(`no way on was keyed for the level below: ${JSON.stringify(wayDown)}`);
    const lower = await api(`/api/entities/${wayDown.entity}/plan`);
    if (lower.entity.name !== 'The Lower Vault' || !lower.saved?.from || lower.joined.from[0]?.id !== vault.id || lower.joined.within?.id !== vault.id)
      throw new Error(`the level below is not joined to the one above: ${JSON.stringify(lower.joined)}`);
    await page.getByTestId('plan-join-way').click();
    await page.getByTestId('plan-join-from').waitFor();
    await page.getByTestId('plan-drawing').waitFor();
    await shot(page, '08c-plan-below');
    await page.getByTestId('plan-join-from').click();
    await page.getByTestId('plan-by-hand-note').waitFor();
    step('a level below added from one of its places: a record under it with a plan of its own, a way on keyed here, and a link each way');

    // The lie of the land, and a ship (v0.9.28): a battle map for no record yet, on Atlas → Battle maps (1.1.15; it was
    // the Generators page's Places tab, whose old address leads there). A ship is drawn at sea; in the void its sheet
    // is black; kept as a record, it is that ship on that ground.
    await page.goto(`${base}/generators?tab=places`);
    await page.waitForURL(/\/atlas\/battle-map$/);
    await page.getByTestId('plan-drawing').waitFor();
    // A name is suggested to suit what the plan is of (1.1.5): a dungeon's is from the lists of the dark and the old; a
    // ship is called as a sign is; and asked again it is another. (The check on a dungeon's name was that it did not
    // begin with "The". One name in those lists does, "The Last Ember", so one run in about 130 failed by chance.)
    await page.getByTestId('plan-suggest-name').click();
    const dungeonName = await page.getByTestId('plan-called').inputValue();
    const darkLists = Object.values(JSON.parse(fs.readFileSync(new URL('../shared/placenames/towns.json', import.meta.url), 'utf8'))).filter((l) => l.fits.dungeon || l.fits.ruin);
    if (!darkLists.length || !darkLists.some((l) => l.names.includes(dungeonName))) throw new Error(`the name suggested for a dungeon: "${dungeonName}"`);
    await page.getByLabel('A battle map of a').selectOption('ship');
    await page.getByTestId('plan-suggest-name').click();
    const firstName = await page.getByTestId('plan-called').inputValue();
    await page.getByTestId('plan-suggest-name').click();
    const secondName = await page.getByTestId('plan-called').inputValue();
    if (!/^The \S+ \S/.test(firstName) || !/^The \S+ \S/.test(secondName) || firstName === secondName) throw new Error(`names suggested for a ship: "${firstName}", then "${secondName}"`);
    await page.getByLabel('What it is called').fill('The Starwind');
    const sheet = async () => decodeURIComponent((await page.getByTestId('plan-drawing').getAttribute('src')) ?? '');
    if ((await sheet()).includes('#0b0c11')) throw new Error('a ship at sea is drawn on a black sheet');
    if ((await page.getByTestId('plan-key').locator('ol > li').count()) !== 9) throw new Error('a ship does not have its nine usual compartments in the key');
    await page.getByLabel('The lie of the land').selectOption('void');
    for (let tries = 0; tries < 40 && !(await sheet()).includes('#0b0c11'); tries++) await page.waitForTimeout(100);
    if (!(await sheet()).includes('#0b0c11')) throw new Error('the void did not blacken the sheet');
    // The drawing is a picture the browser can show, not only words that say so.
    const shown = await page.getByTestId('plan-drawing').evaluate((img) =>
      img.decode().then(
        () => img.naturalWidth,
        () => 0,
      ),
    );
    if (!shown) throw new Error('the ship’s drawing is not a picture the browser can show');
    await shot(page, '08d-ship-in-the-void');
    await page.getByTestId('plan-record').click();
    await page.waitForURL(/\/e\/.+\/plan$/);
    await page.getByTestId('plan-drawing').waitFor();
    const starwind = (await api(`/api/entities/${decodeURIComponent(page.url().split('/e/')[1].split('/')[0])}/plan`)).saved;
    if (starwind?.kind !== 'ship' || starwind.land !== 'void' || starwind.key?.length !== 9)
      throw new Error(`the ship was not kept as drawn: ${JSON.stringify({ kind: starwind?.kind, land: starwind?.land, key: starwind?.key?.length })}`);
    step('a ship drawn for no record: at sea, then among the stars on a black sheet, and kept as a record on that ground');
    // A world map, drawn (1.1.0 to 1.1.4). Without the Oros worldbook the page opens on a world made for the GM (1.1.27),
    // and on the map of Oros on asking; a new world is made from a few choices, another on asking; it is saved as a
    // picture and made a map in the Atlas.
    await page.goto(`${base}/atlas`);
    await page.getByTestId('atlas-draw-world').click();
    const worldSheet = page.getByTestId('world-drawing');
    await worldSheet.waitFor();
    const drawnSize = () =>
      worldSheet.evaluate((img) =>
        img.decode().then(
          () => [img.naturalWidth, img.naturalHeight].join('x'),
          () => 'not a picture',
        ),
      );
    if ((await drawnSize()) !== '2000x1126') throw new Error(`the world map is ${await drawnSize()}, not 2000x1126`);
    // Without the Oros worldbook it opens on a world made for the GM, called by their world's name (1.1.27, firstrun-4).
    if ((await page.getByLabel('Its title').inputValue()) !== 'Ostmark' || (await page.getByTestId('world-name-towns-0').inputValue()) === 'Hollow Refuge')
      throw new Error('in a world of one’s own the world map page did not open on a world made for it');
    await page.getByTestId('world-start-own').waitFor();
    await shot(page, '08c-world-map-own');
    await page.getByTestId('world-start-oros').click();
    if ((await page.getByTestId('world-name-towns-0').inputValue()) !== 'Hollow Refuge' || !(await page.getByTestId('world-by-hand').isVisible()))
      throw new Error('"The map of Oros" did not begin on the map of Oros');
    await shot(page, '08d-world-map-oros');
    await page.getByTestId('world-new').click();
    // A new world's names are from the lists of place names, each to suit its ground (1.1.5).
    if ((await page.getByTestId('world-manner').inputValue()) !== 'land') throw new Error('a new world does not take its names from the lists');
    const mapNumber = await page.getByLabel('Map number').inputValue();
    await page.getByTestId('world-another').click();
    if ((await page.getByLabel('Map number').inputValue()) === mapNumber) throw new Error('"Draw another" kept the same world map');
    await page.getByLabel('The shape of it').selectOption('isles');
    await page.getByLabel('Its title').fill('Ostmark');
    await page.waitForTimeout(600);
    if ((await drawnSize()) !== '2000x1126') throw new Error('the world map of islands is not a picture the browser can show');
    const [worldFile] = await Promise.all([page.waitForEvent('download'), page.getByTestId('world-png').click()]);
    const worldPath = path.join(os.tmpdir(), `wk-e2e-world-${Date.now()}.png`);
    await worldFile.saveAs(worldPath);
    const worldPng = fs.readFileSync(worldPath);
    fs.rmSync(worldPath, { force: true });
    if (worldFile.suggestedFilename() !== 'Ostmark.png' || worldPng.subarray(1, 4).toString() !== 'PNG' || worldPng.readUInt32BE(16) !== 2000 || worldPng.readUInt32BE(20) !== 1126)
      throw new Error(`the world map's picture: ${worldFile.suggestedFilename()}, ${worldPng.readUInt32BE(16)} x ${worldPng.readUInt32BE(20)}`);
    await shot(page, '08e-world-map');
    const mapsBefore = (await api('/api/maps')).length;
    const keptAgain = () => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/world-maps') && r.request().method() === 'POST' && r.ok()), page.getByTestId('world-atlas').click()]);
    await keptAgain();
    await page.getByTestId('world-open').click();
    await page.waitForURL(/\/atlas\/\d+$/);
    const worldMaps = await api('/api/maps');
    const worldMap = worldMaps.find((m) => m.name === 'Ostmark');
    if (worldMaps.length !== mapsBefore + 1 || !worldMap?.image_file || worldMap.player_visible) throw new Error(`the world map in the Atlas: ${JSON.stringify(worldMap)}`);
    step(
      'the world map page opens on a world made for this one, and on Oros on asking; a new world from a few choices, another on asking, saved as a picture of its size, and made a map in the Atlas for the GM alone',
    );
    // Named and kept (1.1.1): the map is opened again from the Atlas with what it was made from, a city is called
    // what the GM calls it in the list beside the sheet, and it is drawn again as the same map, not a second one.
    await page.getByTestId('atlas-change-world').click();
    await worldSheet.waitFor();
    if ((await page.getByLabel('Its title').inputValue()) !== 'Ostmark' || (await page.getByLabel('The shape of it').inputValue()) !== 'isles')
      throw new Error('the world map came back from the Atlas without its choices');
    await page.getByTestId('world-name-towns-0').fill('Harrowgate');
    await page.keyboard.press('Enter');
    await keptAgain();
    const keptWorld = (await api(`/api/maps/${worldMap.id}/world`)).kept;
    const mapsAfter = await api('/api/maps');
    if (keptWorld?.settings?.names?.towns?.[0] !== 'Harrowgate' || keptWorld.settings.layout !== 'isles' || mapsAfter.length !== worldMaps.length)
      throw new Error(`the world map drawn again: ${JSON.stringify({ name: keptWorld?.settings?.names?.towns?.[0], maps: mapsAfter.length })}`);
    if (mapsAfter.find((m) => m.id === worldMap.id).image_file === worldMap.image_file) throw new Error('drawing the world map again kept the old picture');
    step('the world map opened again from the Atlas with its choices, a city named in the list, and drawn again as the same map');
    // Changed by hand (1.1.2): a city is moved with the arrow keys and land is painted with the brush; the choices
    // are held from then on, and the map is kept as it was changed.
    // A chief city's handle is as large as the city is drawn (1.1.6): its middle is the city's, and its top 82.6 above it.
    const cityBefore = await page
      .getByTestId('world-town-0')
      .evaluate((el) => ({ x: Math.round(Number(el.getAttribute('x')) + Number(el.getAttribute('width')) / 2), y: Math.round(Number(el.getAttribute('y')) + 82.6) }));
    await page.getByTestId('world-town-0').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowDown');
    await page.getByTestId('world-by-hand').waitFor();
    if (!(await page.getByTestId('world-another').isDisabled())) throw new Error('a world map changed by hand can still be drawn anew under what was placed');
    await page.getByTestId('world-tool-paint').click();
    await page.getByTestId('world-brush-land').click();
    await page.getByTestId('world-hand').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const handBox = await page.getByTestId('world-hand').boundingBox();
    await page.mouse.move(handBox.x + handBox.width * 0.5, handBox.y + handBox.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(handBox.x + handBox.width * 0.56, handBox.y + handBox.height * 0.54, { steps: 6 });
    await page.mouse.up();
    if ((await drawnSize()) !== '2000x1126') throw new Error('the world map changed by hand is not a picture the browser can show');
    await shot(page, '08f-world-map-by-hand');
    await keptAgain();
    const handKept = (await api(`/api/maps/${worldMap.id}/world`)).kept.settings;
    const cityNow = handKept.changes?.towns?.[0];
    if (!cityNow || cityNow.x !== cityBefore.x + 8 || cityNow.y !== cityBefore.y + 40 || !handKept.changes.strokes.some((s) => s.what === 'land') || handKept.names.towns[0] !== 'Harrowgate')
      throw new Error(`the world map changed by hand: ${JSON.stringify({ cityBefore, cityNow, strokes: handKept.changes?.strokes?.length, name: handKept.names?.towns?.[0] })}`);
    step('the world map changed by hand: a city moved with the arrow keys, land painted from the sea, and kept as it was changed');
    // Landmarks (1.1.3): one put down without a pointer, named where it is picked, and moved with the arrow keys;
    // another put down small with a click; both kept with the map.
    await page.getByTestId('world-tool-add').click();
    await page.getByTestId('world-adding').selectOption('landmark');
    await page.getByTestId('world-add-middle').click();
    await page.getByTestId('world-tool-move').click();
    await page.getByTestId('world-picked-name').fill('The Elder Oak');
    await page.keyboard.press('Enter');
    await page.getByTestId('world-landmark-0').focus();
    await page.keyboard.press('Shift+ArrowLeft');
    await page.getByTestId('world-tool-add').click();
    await page.getByTestId('world-landmark-kind').selectOption('castle');
    await page.getByTestId('world-landmark-size').selectOption('small');
    await page.getByTestId('world-hand').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const markBox = await page.getByTestId('world-hand').boundingBox();
    await page.mouse.click(markBox.x + markBox.width * 0.3, markBox.y + markBox.height * 0.6);
    await page.getByTestId('world-tool-move').click();
    await page.getByTestId('world-landmark-1').waitFor({ state: 'attached' });
    if ((await drawnSize()) !== '2000x1126') throw new Error('the world map with landmarks is not a picture the browser can show');
    await shot(page, '08g-world-map-landmarks');
    await keptAgain();
    const marksKept = (await api(`/api/maps/${worldMap.id}/world`)).kept.settings.changes?.landmarks ?? [];
    if (
      marksKept.length !== 2 ||
      marksKept[0].kind !== 'tree' ||
      marksKept[0].name !== 'The Elder Oak' ||
      marksKept[0].x !== 960 ||
      marksKept[0].y !== 600 ||
      marksKept[0].size !== undefined ||
      marksKept[1].kind !== 'castle' ||
      marksKept[1].size !== 'small' ||
      marksKept[1].x !== 600
    )
      throw new Error(`the world map's landmarks: ${JSON.stringify(marksKept)}`);
    step('landmarks on the world map: one put down and moved from the keyboard and named, one put down small with a click, both kept');
    // Engravings, and names off the sheet (1.1.5): the drawing is made of pictures it carries in itself; a town's name
    // is left off the sheet; and a name alone is put down and turned.
    const [svgFile] = await Promise.all([page.waitForEvent('download'), page.getByTestId('world-svg').click()]);
    const svgPath = path.join(os.tmpdir(), `wk-e2e-world-${Date.now()}.svg`);
    await svgFile.saveAs(svgPath);
    const svgText = fs.readFileSync(svgPath, 'utf8');
    fs.rmSync(svgPath, { force: true });
    if (
      !/<use href="#w-(mountain|hill|woods|pines|tree|fir|scrub)-\d+"/.test(svgText) ||
      !/<image id="w-castle-\d+"[^>]*href="data:image\/png;base64,/.test(svgText) ||
      !/<use href="#w-(city|town)-\d+"/.test(svgText) ||
      /(href|src)="https?:/.test(svgText)
    )
      throw new Error('the drawing of the world map is not made of engravings that it carries in itself');
    await page.getByTestId('world-town-1').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('world-picked-lettered').getByRole('checkbox').uncheck();
    await page.getByTestId('world-tool-add').click();
    await page.getByTestId('world-landmark-kind').selectOption('name');
    await page.getByTestId('world-hand').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const nameBox = await page.getByTestId('world-hand').boundingBox();
    await page.mouse.click(nameBox.x + nameBox.width * 0.5, nameBox.y + nameBox.height * 0.3);
    await page.getByTestId('world-tool-move').click();
    await page.getByTestId('world-picked-name').fill('The Long Fells');
    await page.keyboard.press('Enter');
    await page.getByTestId('world-picked-turn').fill('-30');
    // Which engraving a thing is drawn with can be chosen: for a town that is there, and for a mountain as it is put
    // down, found under "The land" among the kinds.
    await page.getByTestId('world-town-1').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('world-look-2').click();
    // The chief places (1.1.6): a chief city drawn large, and then as a great place, a single picture of a city.
    await page.getByTestId('world-town-0').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('world-picked-size').selectOption('large');
    if ((await page.locator('[data-testid^="world-great-"]').count()) < 8) throw new Error('a chief city is not offered the great places');
    await page.getByTestId('world-great-0').click();
    await page.locator('[data-testid="world-great-0"][aria-pressed="true"]').waitFor();
    await page.getByTestId('world-tool-add').click();
    if ((await page.getByTestId('world-landmark-kind').locator('optgroup').count()) < 6) throw new Error('the kinds of landmark are not sorted into groups');
    await page.getByTestId('world-landmark-kind').selectOption('mountain');
    await page.getByTestId('world-add-look-4').click();
    await page.mouse.click(nameBox.x + nameBox.width * 0.62, nameBox.y + nameBox.height * 0.42);
    await page.getByTestId('world-tool-move').click();
    await page.getByTestId('world-landmark-3').waitFor({ state: 'attached' });
    // And a great place put down as a landmark: the gate of light, chosen among them.
    await page.getByTestId('world-tool-add').click();
    await page.getByTestId('world-landmark-kind').selectOption('wonder');
    await page.getByTestId('world-add-look-5').click();
    await page.mouse.click(nameBox.x + nameBox.width * 0.3, nameBox.y + nameBox.height * 0.36);
    await page.getByTestId('world-tool-move').click();
    await page.getByTestId('world-landmark-4').waitFor({ state: 'attached' });
    await shot(page, '08h-world-map-engraved');
    await keptAgain();
    const letteredKept = (await api(`/api/maps/${worldMap.id}/world`)).kept.settings.changes;
    const fells = letteredKept.landmarks?.[2];
    const peak = letteredKept.landmarks?.[3];
    if (letteredKept.towns[1].quiet !== true || letteredKept.towns[0].quiet || fells?.kind !== 'name' || fells.name !== 'The Long Fells' || fells.turn !== -30)
      throw new Error(`names off the sheet and turned: ${JSON.stringify({ towns: letteredKept.towns.slice(0, 2), fells })}`);
    if (letteredKept.towns[1].look !== 2 || peak?.kind !== 'mountain' || peak.look !== 4) throw new Error(`the engravings chosen: ${JSON.stringify({ town: letteredKept.towns[1], peak })}`);
    step('the world map is drawn with engravings carried in its drawing; a town kept with its name off the sheet; a name alone put down and turned');
    step('an engraving chosen for a town, and a mountain put down by hand as the one chosen for it, both kept');
    const wonder = letteredKept.landmarks?.[4];
    if (letteredKept.towns[0].size !== 'large' || letteredKept.towns[0].great !== 0 || wonder?.kind !== 'wonder' || wonder.look !== 5)
      throw new Error(`the chief places: ${JSON.stringify({ city: letteredKept.towns[0], wonder })}`);
    step('a chief city drawn large and as a great place, and a great place put down as a landmark, all kept');
    // Cleared (1.1.4): everything but the land and the water is taken off, a chief city and its region are put back,
    // and Undo brings back what was cleared.
    await page.getByTestId('world-clear').click();
    await page.getByText('No cities or towns.').waitFor();
    await page.getByTestId('world-tool-add').click();
    await page.getByTestId('world-adding').selectOption('capital');
    await page.getByTestId('world-hand').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const addBox = await page.getByTestId('world-hand').boundingBox();
    // On land wherever the islands are: the land painted a moment ago, in the middle of the sheet.
    await page.mouse.click(addBox.x + addBox.width * 0.53, addBox.y + addBox.height * 0.52);
    // Its name is typed at once, where the page says, with Add still on (1.1.28, atlas-11).
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'world-picked-name');
    await page.keyboard.type('Newhold');
    await page.keyboard.press('Enter');
    if (!(await page.getByTestId('world-adding').isVisible())) throw new Error('typing a new town’s name turned Add off');
    await page.getByTestId('world-tool-move').click();
    await keptAgain();
    const clearedKept = (await api(`/api/maps/${worldMap.id}/world`)).kept.settings;
    if (
      clearedKept.changes.towns.length !== 1 ||
      !clearedKept.changes.towns[0].capital ||
      clearedKept.names.towns[0] !== 'Newhold' ||
      clearedKept.changes.landmarks ||
      !clearedKept.changes.bare ||
      clearedKept.changes.labels.length !== 1
    )
      throw new Error(
        `the world map cleared and begun again: ${JSON.stringify({ towns: clearedKept.changes.towns, names: clearedKept.names, labels: clearedKept.changes.labels, bare: clearedKept.changes.bare })}`,
      );
    // Ctrl+Z undoes as the Undo button does, and Ctrl+Shift+Z redoes (1.1.28, atlas-17).
    await page.keyboard.press('Control+z');
    await page.getByText('No cities or towns.').waitFor();
    await page.keyboard.press('Control+Shift+z');
    await page.getByTestId('world-name-towns-0').waitFor();
    await page.keyboard.press('Control+z');
    await page.getByTestId('world-undo').click();
    await page.getByTestId('world-name-towns-0').waitFor();
    if ((await page.getByTestId('world-name-towns-0').inputValue()) !== 'Harrowgate') throw new Error('Undo did not bring back the world map that was cleared');
    step('the world map cleared to its land and water, a chief city and its region put back and named as it was put down, undone and redone with the keys, and the clearing undone');
    // The ways to begin are in the card "Start a new map" (1.1.28): a bare land to build on by hand is one click, and Undo takes it back.
    // On a map kept in the Atlas each asks first: a new map, or this one's drawing replaced (1.1.16).
    const replaceDrawing = () => page.getByRole('button', { name: /^Replace the drawing of/ }).click();
    await page.getByTestId('world-start-bare').click();
    await replaceDrawing();
    await page.getByText('No cities or towns.').waitFor();
    await page.getByTestId('world-start-made').click();
    await replaceDrawing();
    await page.getByTestId('world-name-towns-0').waitFor();
    if (await page.getByTestId('world-another').isDisabled()) throw new Error('"A world made for you" left the choices held');
    await page.getByTestId('world-undo').click();
    await page.getByTestId('world-undo').click();
    if ((await page.getByTestId('world-name-towns-0').inputValue()) !== 'Harrowgate') throw new Error('Undo did not bring back the map from before a new beginning');
    step('begun again from "Start a new map": a bare land, then a world made for you, and both undone');
    // The way down (1.1.7). The map is kept as it stands first, so that what is made from it is pinned on it.
    await keptAgain();
    const beforeDown = (await api(`/api/maps/${worldMap.id}/world`)).kept;
    await Promise.all([
      page.waitForResponse((r) => r.url().includes(`/api/maps/${worldMap.id}/world/links`) && r.request().method() === 'PUT' && r.ok()),
      page
        .getByTestId('world-records')
        .click()
        .then(() => page.getByRole('button', { name: /^Make (it|\d+ records)$/ }).click()),
    ]);
    const afterDown = (await api(`/api/maps/${worldMap.id}/world`)).kept;
    const newTowns = afterDown.links.towns.filter((id, i) => id && !beforeDown.links.towns[i]);
    if (!newTowns.length || afterDown.links.towns.some((id) => !id) || afterDown.links.realms.some((id) => !id))
      throw new Error(`records of what had none: ${JSON.stringify({ before: beforeDown.links, after: afterDown.links })}`);
    const oneTown = (await api(`/api/entities/${encodeURIComponent(newTowns[0])}?follow=0`)).entity;
    if (oneTown.type !== 'settlement' || !oneTown.fields.some(([k, v]) => k === 'Terrain' && v))
      throw new Error(`a record made from the map: ${JSON.stringify({ type: oneTown.type, fields: oneTown.fields })}`);
    const pinsDown = (await api(`/api/maps/${worldMap.id}/detail`)).markers.filter((m) => m.category === 'world').length;
    if (pinsDown < afterDown.links.towns.length) throw new Error(`the records made from the map are not pinned on it: ${pinsDown} pins`);
    step(`records made of every region and city that had none (${newTowns.length} towns among them), each with its terrain, and pinned on the Atlas map`);
    // A town's plan, laid out to suit where the town stands: the first chief city is a city.
    await page.getByTestId('world-town-0').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('world-plan').click();
    await page.waitForURL(/\/e\/[^/]+\/plan/);
    // The battle map has a way back to the world map it was opened from (1.1.28, atlas-16).
    if (!(await page.getByTestId('plan-back-world').getAttribute('href'))?.endsWith(`/atlas/world-map?map=${worldMap.id}`)) throw new Error('the battle map has no way back to the world map');
    const planned = await api(`/api/entities/${page.url().match(/\/e\/([^/]+)\/plan/)[1]}/plan`);
    if (planned.saved?.kind !== 'settlement' || planned.saved.town !== 'city' || !planned.saved.walled) throw new Error(`a town's plan from the world map: ${JSON.stringify(planned.saved)}`);
    await page.getByTestId('plan-drawing').waitFor();
    await shot(page, '08i-world-town-plan');
    step('a chief city’s plan opened from the world map: a walled city, kept with its record');
    // A region drawn closer: a sheet of its own, filed under the map it is a part of, and the way back.
    await page.goto(`${base}/atlas/world-map?map=${worldMap.id}`);
    await page.getByTestId('world-label-realm-0').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('world-closer-times').selectOption('4');
    await page.getByTestId('world-closer').click();
    await page.getByTestId('world-back').waitFor();
    await shot(page, '08j-world-map-closer');
    const [partKept] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/world-maps') && r.request().method() === 'POST' && r.ok()), page.getByTestId('world-atlas').click()]);
    const part = (await partKept.json()).map;
    const partMap = (await api('/api/maps')).find((m) => m.id === part.id);
    const partWorld = (await api(`/api/maps/${part.id}/world`)).kept;
    if (part.id === worldMap.id || partMap?.parent_map_id !== worldMap.id || partWorld.under !== worldMap.id || partWorld.settings.view?.k !== 4)
      throw new Error(
        `a region drawn closer: ${JSON.stringify({ part, parent: partMap?.parent_map_id, under: partWorld.under, view: partWorld.settings.view && { ...partWorld.settings.view, strokes: undefined } })}`,
      );
    const leads = (await api(`/api/maps/${worldMap.id}/detail`)).markers.filter((m) => m.child_map_id === part.id).length;
    if (leads !== 1) throw new Error(`the region's pin on the larger map does not open its part: ${leads} pins lead to it`);
    await page.getByTestId('world-back').click();
    await page.waitForURL(new RegExp(`map=${worldMap.id}\\b`));
    await page.getByTestId('world-name-towns-0').waitFor();
    if ((await page.getByTestId('world-name-towns-0').inputValue()) !== 'Harrowgate') throw new Error('the way back from a part drawn closer did not come to the larger map');
    step('a region drawn four times closer as a sheet of its own, filed under the world map with its region’s pin leading down to it, and the way back');
    // The pen (1.1.8): a road drawn point by point and bent by one of its points; the map's own rivers made the GM's;
    // all kept, and the road a route on the Atlas map.
    await page.getByTestId('world-tool-draw').click();
    await page.getByTestId('world-line-kind-road').click();
    await page.getByTestId('world-hand').scrollIntoViewIfNeeded();
    const penBox = await page.getByTestId('world-hand').boundingBox();
    for (const [fx, fy] of [
      [0.3, 0.3],
      [0.4, 0.35],
      [0.5, 0.3],
    ])
      await page.mouse.click(penBox.x + penBox.width * fx, penBox.y + penBox.height * fy);
    if (await page.getByTestId('world-pen-done').isDisabled()) throw new Error('three clicks with the pen made no line to finish');
    await page.getByTestId('world-pen-done').click();
    // A wall too (1.1.9): every kind of line must leave the sheet a drawing a browser will take.
    await page.getByTestId('world-line-kind-wall').click();
    await page.mouse.click(penBox.x + penBox.width * 0.3, penBox.y + penBox.height * 0.6);
    await page.mouse.click(penBox.x + penBox.width * 0.45, penBox.y + penBox.height * 0.62);
    await page.getByTestId('world-pen-done').click();
    await page.getByTestId('world-own-rivers').click();
    await page.getByTestId('world-own-rivers').waitFor({ state: 'detached' });
    await page.getByTestId('world-tool-move').click();
    await page.getByTestId('world-line-0').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('world-line-is').waitFor();
    await page.getByTestId('world-line-0-point-1').focus();
    await page.keyboard.press('Shift+ArrowDown');
    // The ground between places (1.1.9): ice painted with its brush.
    await page.getByTestId('world-tool-paint').click();
    await page.getByTestId('world-brush-ice').click();
    await page.mouse.move(penBox.x + penBox.width * 0.6, penBox.y + penBox.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(penBox.x + penBox.width * 0.66, penBox.y + penBox.height * 0.52, { steps: 4 });
    await page.mouse.up();
    // Shores (1.1.10): the cliff's brush, drawn across the sheet where it will cross a shore.
    await page.getByTestId('world-brush-cliff').click();
    await page.mouse.move(penBox.x + penBox.width * 0.2, penBox.y + penBox.height * 0.45);
    await page.mouse.down();
    await page.mouse.move(penBox.x + penBox.width * 0.8, penBox.y + penBox.height * 0.47, { steps: 12 });
    await page.mouse.up();
    await page.getByTestId('world-tool-move').click();
    // The sheet is still a picture: a drawing a browser refuses shows as nothing at all.
    await page.waitForFunction(() => {
      const img = document.querySelector('[data-testid="world-drawing"]');
      return !!img && img.complete && img.naturalWidth > 0;
    });
    await shot(page, '08k-world-map-pen');
    await keptAgain();
    const penKept = (await api(`/api/maps/${worldMap.id}/world`)).kept.settings.changes;
    const road = penKept.lines?.[0];
    if (!penKept.lines?.some((l) => l.kind === 'wall') || !penKept.strokes.some((s) => s.what === 'ice') || !penKept.strokes.some((s) => s.what === 'cliff'))
      throw new Error(`a wall drawn, ice and a cliff painted: ${JSON.stringify({ lines: penKept.lines?.map((l) => l.kind), brushes: [...new Set(penKept.strokes.map((s) => s.what))] })}`);
    if (road?.kind !== 'road' || road.pts.length !== 3 || Math.abs(road.pts[1][1] - (0.35 * 1126 + 40)) > 4 || !penKept.only?.includes('rivers') || !penKept.lines.some((l) => l.kind === 'river'))
      throw new Error(`the pen: ${JSON.stringify({ road, only: penKept.only, lines: penKept.lines?.map((l) => l.kind) })}`);
    const routes = (await api(`/api/maps/${worldMap.id}/detail`)).shapes.filter((s) => s.layer === 'Ways of the map');
    if (routes.length !== 1 || routes[0].kind !== 'route' || routes[0].label !== 'Road') throw new Error(`the road drawn on the map is not a route on its Atlas map: ${JSON.stringify(routes)}`);
    step(
      `a road drawn with the pen and bent by one of its points, the map’s ${penKept.lines.length - 1} rivers made the GM’s own, a wall drawn, ice and a cliff painted, all kept, the sheet still a picture, and the road a route on the Atlas map`,
    );

    // The sheet drawn larger, and a part made again (1.1.11).
    const frame = page.getByTestId('world-frame');
    const framed = () => frame.evaluate((el) => ({ all: el.scrollWidth, seen: el.clientWidth, left: Math.round(el.scrollLeft), top: Math.round(el.scrollTop) }));
    await page.getByTestId('world-zoom-in').click();
    await page.getByTestId('world-zoom-in').click();
    const twice = await framed();
    if ((await page.getByTestId('world-zoom-fit').innerText()).trim() !== '200%' || Math.abs(twice.all - 2 * twice.seen) > 40)
      throw new Error(`the sheet drawn twice as large: ${JSON.stringify(twice)}`);
    // Ctrl and the wheel draw it nearer still; the wheel alone moves over it.
    const frameBox = await frame.boundingBox();
    await page.mouse.move(frameBox.x + frameBox.width * 0.6, frameBox.y + frameBox.height * 0.4);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -100);
    await page.keyboard.up('Control');
    await page.waitForFunction(() => document.querySelector('[data-testid="world-zoom-fit"]')?.textContent?.trim() === '240%');
    const nearer = await framed();
    await page.mouse.wheel(0, 120);
    await page.waitForFunction((was) => (document.querySelector('[data-testid="world-frame"]')?.scrollTop ?? 0) > was, nearer.top);
    // The hand: a drag anywhere moves the sheet, and picks and changes nothing on it.
    await page.getByTestId('world-zoom-hand').click();
    const held = await framed();
    await page.mouse.move(frameBox.x + frameBox.width * 0.5, frameBox.y + frameBox.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(frameBox.x + frameBox.width * 0.5 - 90, frameBox.y + frameBox.height * 0.5 - 40, { steps: 5 });
    await page.mouse.up();
    const carried = await framed();
    if (carried.left <= held.left || carried.top <= held.top || (await page.locator('[data-testid="world-hand"] [aria-pressed="true"]').count()))
      throw new Error(`the hand: ${JSON.stringify({ held, carried })}`);
    await page.getByTestId('world-zoom-hand').click();
    // Drawn larger, a town is picked where it is drawn and moved from the keyboard.
    const zoomed = page.getByTestId('world-town-0');
    await zoomed.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    if ((await zoomed.getAttribute('aria-pressed')) !== 'true') throw new Error('a town was not picked with the sheet drawn larger');
    await page.getByTestId('world-zoom-fit').click();
    const whole = await framed();
    if (whole.all !== whole.seen || whole.left !== 0) throw new Error(`the whole sheet again: ${JSON.stringify(whole)}`);
    await shot(page, '08l-world-map-zoom');
    await keptAgain();
    const zoomKept = (await api(`/api/maps/${worldMap.id}/world`)).kept;
    if (zoomKept.settings.changes.towns[0].x !== penKept.towns[0].x + 8) throw new Error(`a town moved with the sheet drawn larger: ${penKept.towns[0].x} to ${zoomKept.settings.changes.towns[0].x}`);
    // Other places for the towns of the whole map: every lesser town, each tied to its record still; no chief city.
    await page.getByTestId('world-again-places').click();
    const placedSaid = await page.getByTestId('world-said').innerText();
    const placed = Number(placedSaid.match(/^(\d+) towns? ha(?:s|ve) another place/)?.[1] ?? 0);
    // Other names: every town here is one of the records, and a record's name is not the map's to change.
    await page.getByTestId('world-again-manner').selectOption('grim');
    await page.getByTestId('world-again-names').click();
    const namedSaid = await page.getByTestId('world-said').innerText();
    if (!/made again|tied to a record/.test(namedSaid)) throw new Error(`other names: ${namedSaid}`);
    await page.waitForFunction(() => {
      const img = document.querySelector('[data-testid="world-drawing"]');
      return !!img && img.complete && img.naturalWidth > 0;
    });
    await keptAgain();
    const againKept = (await api(`/api/maps/${worldMap.id}/world`)).kept;
    const [townsThen, townsNow] = [zoomKept.settings.changes.towns, againKept.settings.changes.towns];
    const movedTowns = townsNow.filter((t, i) => t.x !== townsThen[i].x || t.y !== townsThen[i].y);
    if (!placed || movedTowns.length !== placed || movedTowns.some((t) => t.capital) || townsNow.length !== townsThen.length)
      throw new Error(`other places for the towns: said “${placedSaid}”, ${movedTowns.length} moved, ${movedTowns.filter((t) => t.capital).length} of them chief cities`);
    if (JSON.stringify(againKept.links.towns) !== JSON.stringify(zoomKept.links.towns)) throw new Error('the towns are no longer tied to the records they were');
    againKept.links.towns.forEach((id, i) => {
      if (id && againKept.settings.names.towns[i] !== zoomKept.settings.names.towns[i])
        throw new Error(`a town tied to a record was named again: ${zoomKept.settings.names.towns[i]} to ${againKept.settings.names.towns[i]}`);
    });
    step(
      `the sheet drawn twice as large and nearer by the wheel, carried about by the hand, a town moved on it; then ${placed} towns found other places, each still its record, and names made again but for the records’ (${namedSaid.split('.')[0]})`,
    );
  } else {
    await page.getByRole('button', { name: /Play in Oros/ }).click();
    await page.getByRole('button', { name: /Add the Oros worldbook/ }).click();
    await page.getByText('Added', { exact: true }).waitFor({ timeout: 180000 });
    await shot(page, '02-installed');
    // Leaving here loses nothing (1.1.27, firstrun-3): the app says setting up is unfinished, and Continue comes back
    // at the step after Oros.
    await page.getByRole('link', { name: 'World Dashboard' }).first().click();
    await page
      .getByTestId('setup-unfinished')
      .getByRole('link', { name: /Continue/ })
      .click();
    await page.waitForURL(/\/start$/);
    await page.getByText('Thinning, true names and memories').waitFor();
    step('Oros added and the wizard left: the dashboard offers to continue, and it comes back at the step after Oros');
    await page.getByText('The Return (a clock)').click();
    await shot(page, '03-rules');
    await next();
    await page.getByLabel('Campaign name').fill('The Loose Thread');
    // It starts in a place the worldbook writes for a first campaign, not a made-up town (firstrun-10).
    const starter = page.getByRole('group', { name: 'Where the worldbook suggests starting' }).getByRole('button', { pressed: true });
    const startName = (await starter.textContent())?.trim();
    if (!startName) throw new Error('no starting place of the worldbook is chosen');
    await page.getByLabel('Party').fill('Kit');
    await next();
    // No map step: Oros has its maps.
    await page.getByText("Oros's maps are in the Atlas.").waitFor();
    await shot(page, '04-finish');
    await page.getByRole('button', { name: /Start playing/ }).click();
    await page.waitForURL(`${base}/campaign`); // the wizard ends on the campaign it made (1.1.21)
    const meta = await api('/api/meta');
    // The whole world came with the app: the archive's records and the new ones, the maps and the adventures.
    if (meta.entities < 878) throw new Error(`setting: ${meta.entities} records`);
    if ((await api('/api/maps')).length < 2) throw new Error('setting: the maps');
    const mods = (await api('/api/modules')).modules.filter((m) => m.on).map((m) => m.key);
    if (!meta.canonReview || !mods.includes('thinning') || mods.includes('the-return')) throw new Error(`setting: canonReview ${meta.canonReview}, modules ${mods}`);
    const camp = await api(`/api/campaigns/${(await api('/api/campaigns/active')).id}`);
    if (camp.title !== 'The Loose Thread') throw new Error('campaign');
    if ((await api(`/api/entities/${camp.starting_location_id}`)).entity?.name !== startName) throw new Error(`the campaign does not start in ${startName}`);
    // Getting started is about playing Oros, not writing a world.
    await page.getByRole('link', { name: "Read the GM's introduction to Oros" }).waitFor();
    if (await page.getByText('Millbrook').count()) throw new Error('a made-up town in Oros');
    await shot(page, '05-dashboard');
    step(`Oros: added whole (${meta.entities} records, its maps), a module unticked, a campaign started, Canon Review on`);
  }
} catch (e) {
  errors.push(`FAILED: ${e.message}`);
  if (shots) await page.screenshot({ path: path.join(shots, 'failure.png') });
} finally {
  await browser.close();
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('First run E2E passed');
