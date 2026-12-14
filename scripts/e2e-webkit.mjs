/**
 * The map tools and the handbook in WebKit (1.1.35, docs/RELEASE_PLAN.md step 2, rows f and g): the browser engine of
 * Safari on a Mac, an iPhone or an iPad, and of the desktop app on a Mac. Every other browser suite runs in Chromium,
 * and a fault was once seen only on a phone. Here, with real actions:
 *
 *   - the world map maker: a town added with a click and a landmark with a finger, the sheet drawn larger with the
 *     buttons, with Ctrl and the wheel, and with two fingers, and kept in the Atlas;
 *   - a battle map and its hand editor: a room drawn by hand with the pointer, the drawing shown larger with the
 *     buttons, with Ctrl and the wheel, and with two fingers, in the editor and out of it;
 *   - the players' handbook on an iPhone-sized screen that is touched (home, the map, a record, a character's page),
 *     with the map moved and pinched where the browser lets a finger be imitated.
 *
 * Any error in a page, any error written to its console, and a drawing that is missing or has no size fails it.
 *
 * Start the app on an empty data folder first, then:
 *   node scripts/e2e-webkit.mjs <the GM app's address> [screenshot folder]
 * It runs in WebKit; with E2E_BROWSER=chromium it runs the same steps in Chromium (for a computer without WebKit), and
 * with E2E_PINCH=pointer as well, two fingers are sent there as they are in WebKit.
 *
 * Two fingers: in Chromium they are real touches, sent as the browser's own (two touch points at once). WebKit has no
 * way to send them, so there the pinch is sent as the pointer events a browser makes of two fingers: that proves the
 * app's handling of them in WebKit, not Safari's handling of the screen.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const playwright = createRequire(import.meta.url)('playwright');
const [base = 'http://127.0.0.1:4314', shots = null] = process.argv.slice(2);
const which = process.env.E2E_BROWSER || 'webkit';
if (!['webkit', 'chromium'].includes(which)) throw new Error(`E2E_BROWSER is ${which}: webkit or chromium`);
const engine = playwright[which];
// Two fingers as real touches where the browser can send them; E2E_PINCH=pointer sends WebKit's way in Chromium too.
const realTouch = which === 'chromium' && process.env.E2E_PINCH !== 'pointer';
const step = (m) => console.log('✓', m);
const fail = (m) => {
  throw new Error(m);
};
const shot = async (page, name) => shots && (fs.mkdirSync(shots, { recursive: true }), await page.screenshot({ path: path.join(shots, `${which}-${name}.png`) }));
const call = async (url, method = 'GET', body) => {
  const r = await fetch(`${base}${url}`, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) fail(`${method} ${url} answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
};

// ---- A small world: a revealed town, a dungeon with a battle map, a campaign with a character, and its handbook ------
await call('/api/setup/skip', 'POST', {});
const town = await call('/api/entities', 'POST', {
  type: 'settlement',
  realm: 'world',
  name: 'Harrowgate',
  summary: 'A mill town on the river.',
  body: '## A first look\n\nMills line the river, and the bridge is older than the town.',
});
await call(`/api/entities/${town.id}`, 'PATCH', { revealed: true, revealed_sections: ['A first look'] });
const vault = await call('/api/entities', 'POST', {
  type: 'dungeon',
  realm: 'world',
  name: 'The Sunken Vault',
  body: '## Rooms\n\n1. **Entry stair**\n2. **Guard room**\n3. **Great hall**\n4. **Crypt**\n5. **Treasury**\n',
});
await call(`/api/entities/${vault.id}/plan`, 'PUT', (await call(`/api/entities/${vault.id}/plan`)).suggested);
const campaign = await call('/api/campaigns', 'POST', { title: 'The Iron Crown' });
await call('/api/campaigns/active', 'PUT', { id: campaign.id });
const hero = await call('/api/characters', 'POST', { campaign_id: campaign.id, name: 'Brakka' });
await call(`/api/characters/${hero.id}`, 'PATCH', {
  class_name: 'Fighter',
  level: 2,
  sheet: { abilities: { STR: 16, DEX: 14, CON: 14, INT: 10, WIS: 10, CHA: 8 }, skills: ['Stealth'], maxHp: 20, hp: 17, ac: 15, hitDie: 'd10' },
});
const heroPage = await call(`/api/characters/${hero.id}/page`);
const handbook = await call(`/api/campaigns/${campaign.id}/handbook`);

const browser = await engine.launch();
const errors = [];
const pages = [];
async function open(name, options) {
  const page = await (await browser.newContext(options)).newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${String(e).slice(0, 300)}`));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(`${name}, console: ${m.text().slice(0, 300)}`));
  pages.push([name, page]);
  return page;
}

/** An element that is there and has a size: a drawing that is drawn. */
async function drawn(locator, what) {
  await locator.waitFor({ timeout: 15000 });
  const box = await locator.boundingBox();
  if (!box || box.width < 50 || box.height < 50) fail(`${what} has no size (${JSON.stringify(box)})`);
  const natural = await locator.evaluate((el) =>
    el instanceof HTMLImageElement
      ? el.decode().then(
          () => [el.naturalWidth, el.naturalHeight],
          () => [0, 0],
        )
      : [1, 1],
  );
  if (!natural[0] || !natural[1]) fail(`${what} is a picture the browser could not show`);
  return box;
}

/**
 * Two fingers on a spot, `from` pixels apart and spread to `to` apart (closer together if less). In Chromium, real
 * touches; in WebKit, the pointer events a browser makes of them (see the top of this file).
 */
async function pinch(page, locator, from, to) {
  const box = await locator.boundingBox();
  const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2];
  const at = (gap) => [
    { x: cx - gap / 2, y: cy, id: 1 },
    { x: cx + gap / 2, y: cy, id: 2 },
  ];
  const steps = 8;
  const gaps = Array.from({ length: steps }, (_, i) => from + ((to - from) * (i + 1)) / steps);
  if (realTouch) {
    const cdp = await page.context().newCDPSession(page);
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const [a, b] = at(from);
    await send('touchStart', [a]);
    await send('touchStart', [a, b]);
    for (const gap of gaps) {
      await send('touchMove', at(gap));
      await page.waitForTimeout(16);
    }
    await send('touchEnd', [at(to)[0]]);
    await send('touchEnd', []);
    await cdp.detach();
  } else {
    await page.evaluate(
      ({ start, moves, end }) => {
        const targets = new Map();
        const fire = (type, p) => {
          const target = targets.get(p.id) ?? document.elementFromPoint(p.x, p.y);
          targets.set(p.id, target);
          target.dispatchEvent(
            new PointerEvent(type, { pointerId: 100 + p.id, pointerType: 'touch', isPrimary: p.id === 1, clientX: p.x, clientY: p.y, bubbles: true, cancelable: true, composed: true }),
          );
        };
        for (const p of start) fire('pointerdown', p);
        for (const ps of moves) for (const p of ps) fire('pointermove', p);
        for (const p of end) fire('pointerup', p);
      },
      { start: at(from), moves: gaps.map(at), end: at(to) },
    );
  }
  await page.waitForTimeout(300);
}
/** Ctrl and the wheel over an element, towards the screen (larger) or away. */
async function ctrlWheel(page, locator, dy) {
  const box = await locator.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, dy);
  await page.keyboard.up('Control');
  await page.waitForTimeout(300);
}

try {
  // ---- The world map maker ------------------------------------------------------------------------------------------
  // A screen that can be touched as well as pointed at, as on a tablet with a keyboard or a touch-screen laptop.
  const gm = await open('GM', { viewport: { width: 1280, height: 900 }, hasTouch: true });
  await gm.goto(`${base}/atlas/world-map`);
  const sheet = gm.getByTestId('world-drawing');
  await drawn(sheet, 'The world map');
  await drawn(gm.getByTestId('world-hand'), 'What lies over the world map');
  const towns = async () =>
    Number(
      (
        await gm
          .locator('p', { hasText: /cities and towns|city or town/ })
          .last()
          .innerText()
      ).match(/(\d+|No|One) (?:city or town|cities and towns)/)?.[1] ?? NaN,
    );
  const before = await towns();
  if (!Number.isFinite(before)) fail('The world map does not say how many towns it has');
  // A town is put down with a click, on the first spot of land found.
  await gm.getByTestId('world-tool-add').click();
  await gm.getByTestId('world-adding').selectOption('town');
  const hand = gm.getByTestId('world-hand');
  await hand.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const handBox = await hand.boundingBox();
  let added = false;
  for (const [fx, fy] of [
    [0.5, 0.5],
    [0.45, 0.4],
    [0.55, 0.6],
    [0.4, 0.55],
    [0.6, 0.4],
    [0.35, 0.45],
    [0.65, 0.55],
    [0.5, 0.35],
    [0.5, 0.65],
  ]) {
    await gm.mouse.click(handBox.x + handBox.width * fx, handBox.y + handBox.height * fy);
    await gm.waitForTimeout(400);
    if ((await towns()) === before + 1) {
      added = true;
      break;
    }
  }
  if (!added) fail(`A town could not be put down with a click: the map still has ${await towns()}`);
  await drawn(sheet, 'The world map with a town added');
  // A landmark with a finger: put down when the finger is lifted.
  await gm.getByTestId('world-adding').selectOption('landmark');
  await gm.touchscreen.tap(handBox.x + handBox.width * 0.3, handBox.y + handBox.height * 0.6);
  await gm.getByTestId('world-tool-move').click();
  await gm.getByTestId('world-landmark-0').waitFor({ state: 'attached', timeout: 8000 });
  step('the world map maker: drawn, a town put down with a click, a landmark with a finger');

  // Drawn larger: with the button, with Ctrl and the wheel, and with two fingers; and the whole sheet again.
  const size = async () => Number((await gm.getByTestId('world-zoom-fit').innerText()).replace(/\D/g, ''));
  await gm.getByTestId('world-zoom-in').click();
  if ((await size()) !== 150) fail(`Drawn larger with the button, the world map is at ${await size()}%`);
  const frame = gm.getByTestId('world-frame');
  await ctrlWheel(gm, frame, -200);
  const wheeled = await size();
  if (wheeled <= 150) fail(`Ctrl and the wheel did not draw the world map larger (${wheeled}%)`);
  await gm.getByTestId('world-zoom-fit').click();
  await pinch(gm, frame, 120, 300);
  const pinched = await size();
  if (pinched <= 150) fail(`Two fingers spread did not draw the world map larger (${pinched}%)`);
  const scroll = await frame.evaluate((el) => [el.scrollWidth, el.clientWidth]);
  if (scroll[0] <= scroll[1]) fail('Drawn larger by two fingers, the world map is not larger than its frame');
  if ((await towns()) !== before + 1 || (await gm.locator('[data-testid^="world-landmark-"]').count()) !== 1) fail('Pinching the world map put something down on it');
  await shot(gm, '1-world-map-pinched');
  await pinch(gm, frame, 300, 100);
  if ((await size()) >= pinched) fail(`Two fingers pinched together did not draw the world map smaller (${await size()}%)`);
  if (await gm.getByTestId('world-zoom-fit').isEnabled()) await gm.getByTestId('world-zoom-fit').click();
  await drawn(sheet, 'The world map, the whole sheet again');
  step(`the world map drawn larger with the button (150%), Ctrl and the wheel (${wheeled}%) and two fingers (${pinched}%), smaller with two fingers, and whole again`);

  // Kept in the Atlas, and shown to the players for the handbook.
  await gm.getByTestId('world-atlas').click();
  // A new map is given a name of its own first.
  const named = gm.getByRole('dialog', { name: 'What is it called in the Atlas?' });
  await named.getByLabel('Its name').fill('Ostmark');
  await Promise.all([gm.waitForResponse((r) => r.url().endsWith('/api/world-maps') && r.request().method() === 'POST' && r.ok()), named.getByRole('button', { name: 'Keep in the Atlas' }).click()]);
  const worldMap = (await call('/api/maps')).find((m) => m.image_file);
  if (!worldMap) fail('The world map was not made a map in the Atlas');
  await call(`/api/maps/${worldMap.id}`, 'PATCH', { player_visible: true });
  step('the world map kept in the Atlas');

  // ---- A battle map and its hand editor -------------------------------------------------------------------------------
  await gm.goto(`${base}/e/${vault.id}/plan`);
  await drawn(gm.getByTestId('plan-drawing'), 'The battle map');
  const shown = async () => gm.getByTestId('plan-zoom-size').innerText();
  const fitted = await shown();
  await gm.getByTestId('plan-zoom-in').click();
  if ((await shown()) === fitted) fail('"Show it larger" did not change the battle map’s size');
  await gm.getByTestId('plan-zoom-fit').click();
  const viewer = gm.getByTestId('plan-drawing').locator('xpath=ancestor::div[contains(@class,"overflow-auto")][1]');
  // (Only where the browser knows touch-action at all: a WebKit built for a desktop may not.)
  const touchAction = await viewer.evaluate((el) => (CSS.supports('touch-action', 'pan-x pan-y') ? getComputedStyle(el).touchAction : 'pan-x pan-y'));
  if (!/pan-x/.test(touchAction) || !/pan-y/.test(touchAction)) fail(`One finger should scroll the battle map, and two not zoom the page: its box has touch-action ${touchAction}`);
  await pinch(gm, viewer, 100, 260);
  const pinchedView = await shown();
  if (parseInt(pinchedView) <= parseInt(fitted)) fail(`Two fingers did not show the battle map larger (${fitted} → ${pinchedView})`);
  await gm.getByTestId('plan-zoom-fit').click();
  step(`the battle map shown larger with the button and with two fingers (${fitted} → ${pinchedView})`);

  // Changed by hand: a room drawn with the pointer on solid rock at the top left.
  await gm.getByTestId('plan-edit').click();
  const surface = gm.getByTestId('plan-surface');
  await drawn(surface, 'The battle map being changed by hand');
  const places = (await call(`/api/entities/${vault.id}/plan`)).saved.names.length;
  await gm.getByTestId('plan-tool-room').click();
  const box = await surface.boundingBox();
  // How many squares the plan is across: its drawing's own grid, as the editor draws it.
  const squares = Number((await surface.locator('svg').getAttribute('viewBox')).split(' ')[2]);
  const per = box.width / squares;
  await gm.mouse.move(box.x + per * 0.5, box.y + per * 0.5);
  await gm.mouse.down();
  await gm.mouse.move(box.x + per * 2.5, box.y + per * 1.5, { steps: 6 });
  await gm.mouse.up();
  await gm
    .getByTestId('plan-said')
    .getByText(`A new room, numbered ${places + 1}.`)
    .waitFor({ timeout: 8000 });
  await drawn(gm.getByTestId('plan-drawing'), 'The battle map with a room drawn by hand');
  step('a room drawn by hand with the pointer, and numbered');
  const before2 = await shown();
  await ctrlWheel(gm, surface, -300);
  const wheeledPlan = await shown();
  if (parseInt(wheeledPlan) <= parseInt(before2)) fail(`Ctrl and the wheel did not show the battle map larger in the editor (${before2} → ${wheeledPlan})`);
  await gm.getByTestId('plan-zoom-fit').click();
  const roomsNow = await gm.getByTestId('plan-key').locator('ol > li').count();
  await pinch(gm, surface, 100, 260);
  const pinchedEdit = await shown();
  if (parseInt(pinchedEdit) <= parseInt(before2)) fail(`Two fingers did not show the battle map larger in the editor (${before2} → ${pinchedEdit})`);
  if ((await gm.getByTestId('plan-key').locator('ol > li').count()) !== roomsNow) fail('Pinching the battle map in the editor drew a room');
  await shot(gm, '2-plan-editor-pinched');
  await gm.getByTestId('plan-zoom-fit').click();
  await gm.getByTestId('plan-edit-done').click();
  await drawn(gm.getByTestId('plan-drawing'), 'The battle map after changing it by hand');
  step(`in the editor, shown larger with Ctrl and the wheel (${wheeledPlan}) and two fingers (${pinchedEdit}), and nothing drawn by the pinch`);

  // ---- The players' handbook on a phone -------------------------------------------------------------------------------
  const { defaultBrowserType: _, ...iphone } = playwright.devices['iPhone 13'];
  const phone = await open('phone', iphone);
  const book = `${base}/player/c/${handbook.code}`;
  await phone.goto(book);
  await phone.locator('main').waitFor();
  await phone.getByRole('heading', { name: 'The Iron Crown' }).waitFor({ timeout: 15000 });
  await shot(phone, '3-handbook-home');
  const wide = await phone.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (wide > 1) fail(`The handbook runs ${wide}px off the side of a phone`);
  await phone.goto(`${book}/browse/all`);
  await phone.getByText('Harrowgate').first().waitFor({ timeout: 15000 });
  // A finger on a record shows its card first (there is no pointer to rest over it), and Open opens it.
  await phone.getByText('Harrowgate').first().tap();
  const opened = phone.getByText('Mills line the river').first();
  const card = phone.getByRole('link', { name: 'Open', exact: true });
  await opened.or(card).first().waitFor();
  if (!(await opened.isVisible())) await card.tap();
  await opened.waitFor();
  await shot(phone, '4-handbook-record');
  step('the handbook on a phone: its home, and a record opened with a finger');

  await phone.goto(`${book}/maps/${worldMap.id}`);
  const map = phone.locator('.leaflet-container').first();
  await drawn(map, 'The handbook’s map');
  await drawn(phone.locator('.leaflet-image-layer').first(), 'The picture of the handbook’s map');
  // Leaflet takes two fingers for itself; nothing of the app's may stop it (touch zoom on, and not a `touch-action` that
  // lets the page zoom instead).
  const leaflet = await map.evaluate((el) => ({ classes: el.className, action: CSS.supports('touch-action', 'none') ? getComputedStyle(el).touchAction : 'none' }));
  if (!/leaflet-touch-zoom/.test(leaflet.classes)) fail('Two fingers are turned off on the handbook’s map');
  if (leaflet.action !== 'none') fail(`The handbook’s map has touch-action ${leaflet.action}: the page would zoom, not the map`);
  const layer = phone.locator('.leaflet-image-layer').first();
  const widthOf = async () => (await layer.boundingBox()).width;
  const mapBefore = await widthOf();
  if (realTouch) {
    await pinch(phone, map, 80, 220);
    await phone.waitForTimeout(500);
    const mapAfter = await widthOf();
    if (mapAfter <= mapBefore * 1.2) fail(`Two fingers did not draw the handbook’s map larger (${Math.round(mapBefore)} → ${Math.round(mapAfter)} pixels)`);
    step(`the handbook’s map: drawn, and larger by two fingers (${Math.round(mapBefore)} → ${Math.round(mapAfter)} pixels across)`);
  } else step('the handbook’s map: drawn, with two fingers left to the map (the pinch itself is tried in Chromium: WebKit cannot imitate two fingers on Leaflet)');
  await shot(phone, '5-handbook-map');

  await phone.goto(`${base}/player/me/${heroPage.code}`);
  await phone.locator('.ledger').first().waitFor({ timeout: 15000 });
  if ((await phone.getByLabel('Current hit points').first().inputValue()) !== '17') fail('The character’s page does not show the hit points');
  await phone.getByRole('button', { name: 'Roll Stealth' }).tap();
  await phone.waitForFunction(() => /Stealth/.test(document.querySelector('[data-testid="last-roll"]')?.textContent || ''));
  await shot(phone, '6-character');
  step('a character’s page on the phone, with a roll made by a finger');

  if (errors.length) fail(`Errors in the pages:\n${errors.join('\n')}`);
  step('no errors in any page');
} catch (e) {
  for (const [name, page] of pages) await shot(page, `failed-${name}`).catch(() => undefined);
  await browser.close();
  console.error(`\n✗ ${e.message}`);
  process.exit(1);
}
await browser.close();
console.log(`E2E in ${which === 'webkit' ? 'WebKit' : 'Chromium'} passed`);
