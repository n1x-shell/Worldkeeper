/**
 * End-to-end smoke test in a real browser (Playwright/Chromium).
 * Start the app first (npm start), then:
 *   node scripts/e2e-smoke.mjs [baseUrl] [screenshotDir]
 * On an empty library it adds the archive the Worldkeeper worldbook ships (packs/worldkeeper/archive, zipped here) through
 * Add and Share, or the ZIP WORLDKEEPER_TEST_ARCHIVE names.
 * Covers: import via UI, search, open record, edit + persist, relationships, campaign, encounter, player view safety.
 */
import { createRequire } from 'node:module';
// Uses a locally or globally installed Playwright (npm i -D playwright if missing).
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';

const base = process.argv[2] ?? 'http://127.0.0.1:4310';
const shots = process.argv[3] ?? null;
const archive = process.env.WORLDKEEPER_TEST_ARCHIVE;
/** The file to add: the named ZIP, or the shipped archive zipped in memory. */
const archiveFile = () => {
  if (archive) return archive;
  const AdmZip = createRequire(import.meta.url)('adm-zip');
  const zip = new AdmZip();
  zip.addLocalFolder(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'packs', 'worldkeeper', 'archive'));
  return { name: 'Worldkeeper_archive.zip', mimeType: 'application/zip', buffer: zip.toBuffer() };
};
const errors = [];
const step = (m) => console.log('✓', m);
// A long text: the Markdown editor's (CodeMirror) content, by its label (it loads on first use).
const editor = (name) => page.locator(`.cm-content[aria-label="${name}"]`);
const shot = async (page, name) => shots && (fs.mkdirSync(shots, { recursive: true }), await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: false }));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(`console: ${m.text()}`));
const expectText = async (t, timeout = 15000) => page.getByText(t, { exact: false }).first().waitFor({ timeout });

try {
  await page.goto(base);
  const entities = await (await fetch(`${base}/api/meta`)).json();
  if (entities.entities === 0) {
    // A fresh library opens on Start your world; this run brings in an archive instead.
    await expectText('How would you like to start?');
    await page.goto(`${base}/import`);
    await page.setInputFiles('input[type=file]', archiveFile());
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    await expectText('Nothing is added until you confirm', 60000);
    await shot(page, '01-import-preview');
    await page.getByRole('button', { name: 'Confirm and add' }).click();
    await expectText('records added from', 120000);
    step('imported archive through the UI');
  }
  await page.goto(base);
  await expectText('World Dashboard');
  await expectText('Kaelmar');
  await shot(page, '02-dashboard');
  step('dashboard shows real branches');

  await page.keyboard.press('Control+k');
  await page.getByLabel('Search query').fill('Mara Venn');
  await page.getByRole('button', { name: /Mara Venn/ }).first().waitFor();
  await page.keyboard.press('Enter');
  await page.waitForURL(/\/e\/NPC-010/);
  await expectText('GM only');
  await shot(page, '03-record');
  // Technical details are hidden unless debug mode is on.
  const recordText = await page.locator('main').innerText();
  for (const dev of ['NPC-010', 'Aetheris_Setting_Bible', 'cat/npc', 'Unspecified fields']) if (recordText.includes(dev)) throw new Error(`technical detail visible without debug: ${dev}`);
  await fetch(`${base}/api/settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ debug: 'true' }) });
  await page.reload();
  await expectText('Aetheris_Setting_Bible.md');
  await expectText('Unspecified fields');
  await fetch(`${base}/api/settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ debug: 'false' }) });
  await page.reload();
  await expectText('GM only');
  step('search → open NPC record, GM section flagged; technical details only in debug mode');

  // Edit and persist
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  // Long texts are the Markdown editor (CodeMirror): a text box by its label.
  const notes = editor('GM notes');
  const marker = `E2E note ${Date.now()}`;
  await notes.fill(marker);
  await expectText('All changes saved', 10000);
  await page.reload();
  await expectText(marker);
  step('edit autosaves and survives reload');

  // Relationships tab
  await page.getByRole('tab', { name: /Relationships/ }).click();
  await page.getByRole('button', { name: 'Add relationship' }).waitFor();
  step('relationships tab');

  await page.goto(`${base}/graph?focus=FAC-302`);
  await page.locator('.react-flow__node').first().waitFor({ timeout: 15000 });
  await shot(page, '04-graph');
  step('relationship graph renders');

  await page.goto(`${base}/kaelmar/vaults`);
  await expectText('The Thirteen Vaults');
  const sealed = await page.getByText('Sealed', { exact: true }).count();
  if (sealed < 13) throw new Error(`expected 13 sealed vaults, saw ${sealed}`);
  await shot(page, '05-vaults');
  step('13 vaults sealed by default');

  await page.goto(`${base}/ethereal/explorer`);
  await expectText('Deep domains');
  await page.getByRole('button', { name: /The Black Horizon/ }).click();
  await expectText('Deep domain');
  await shot(page, '06-ethereal');
  step('ethereal explorer');

  // Campaign
  await page.goto(`${base}/campaigns`);
  await page.locator('input').nth(1).fill('E2E Campaign');
  await page.getByRole('button', { name: 'New campaign' }).click();
  await page.waitForURL(/\/campaign$/);
  await page.goto(`${base}/campaign/live`);
  await page.getByRole('button', { name: /Start session/ }).click();
  await expectText('Live · Session 1');
  await editor('Log entry').fill('The party arrived at the Crooked Nail.');
  await page.getByRole('button', { name: 'Add to log' }).click();
  await expectText('The party arrived at the Crooked Nail.');
  await page.getByRole('button', { name: 'New encounter' }).click();
  // The app asks in its own dialog (not the browser's).
  await page.getByRole('dialog').getByRole('textbox').fill('Ambush');
  await page.getByRole('dialog').getByRole('textbox').press('Enter');
  // The add box: the first Enter picks the highlighted match, the second adds it (1.1.19).
  await page.getByPlaceholder(/^Goblin, a name/).fill('Bandit');
  await page.getByPlaceholder(/^Goblin, a name/).press('Enter');
  await page.getByPlaceholder(/^Goblin, a name/).press('Enter');
  await expectText('Bandit');
  await page.getByRole('button', { name: 'Roll missing' }).click();
  await page.getByRole('button', { name: 'Start combat' }).click();
  await expectText('Round 1');
  await shot(page, '07-live');
  step('live session: log + encounter with initiative');
  await page.getByRole('button', { name: 'End session' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'End session' }).click();
  await page.waitForURL(/\/session\//);
  await page.getByRole('tab', { name: 'Recap' }).click();
  await page.getByRole('button', { name: /Generate draft/ }).click();
  await expectText('Crooked Nail');
  step('recap draft generated from recorded log');

  // Player view safety
  const playerList = await (await fetch(`${base}/api/player/entities`)).json();
  if (playerList.length !== 0) throw new Error('player view should be empty before any reveal');
  await page.goto(`${base}/player`);
  await expectText('The handbook is empty');
  await shot(page, '08-player');
  step('player view empty until reveal');

  // ---- v0.2: record-link suggestions while typing ----
  await page.goto(`${base}/e/NPC-010`);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const notesBox = editor('GM notes');
  await notesBox.fill('');
  await notesBox.pressSequentially('Owes a favour to @blind se');
  await page.locator('.cm-tooltip-autocomplete [role="listbox"]').waitFor();
  await shot(page, '13-link-suggest');
  await page.keyboard.press('Enter');
  await notesBox.pressSequentially(' and drinks at @[Hollow Refuge].');
  const linked = (await notesBox.innerText()).trim();
  if (linked !== 'Owes a favour to @[The Blind Seer] and drinks at @[Hollow Refuge].') throw new Error(`link insert failed: ${linked}`);
  await expectText('All changes saved', 10000);
  await page.getByRole('button', { name: 'Done' }).click();
  const seer = page.locator('main a.wk-ref', { hasText: 'The Blind Seer' });
  await seer.first().waitFor();
  if ((await seer.first().getAttribute('href')) !== '/e/NPC-001') throw new Error('mention did not link to the record');
  if ((await page.locator('main a.wk-ref', { hasText: 'Hollow Refuge' }).first().getAttribute('href')) !== '/e/SET-001') throw new Error('typed @[Name] did not link');
  await shot(page, '13b-mentions-rendered');
  // Quick-Peek: hovering a record link shows its card; Peek opens it in the inspector; Open beside splits the page.
  await seer.first().hover();
  const card = page.locator('.wk-hovercard');
  await card.getByText('The Blind Seer').first().waitFor({ timeout: 5000 });
  await card.getByRole('button', { name: 'Peek' }).click();
  await page.locator('aside[aria-label="Inspector"]').getByRole('heading', { name: 'The Blind Seer' }).waitFor();
  await page.locator('aside[aria-label="Inspector"]').getByRole('button', { name: 'Open beside' }).click();
  await page.waitForURL(/beside=NPC-001/);
  await page.locator('section[aria-label="Open beside"]').getByRole('heading', { name: 'The Blind Seer' }).waitFor();
  await shot(page, '13c-quick-peek');
  await page.locator('section[aria-label="Open beside"]').getByRole('button', { name: 'Close' }).click();
  await page.waitForURL((u) => !u.search.includes('beside'));
  step('Quick-Peek: hover card, inspector and split view');
  await (await fetch(`${base}/api/entities/NPC-010`)).json();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await editor('GM notes').fill('');
  await expectText('All changes saved', 10000);
  step('@ suggestions insert @[Name]; @[Name] renders as a link to the record');

  // ---- v0.2: NPC profile ----
  await page.getByRole('tab', { name: 'NPC profile' }).click();
  await expectText("The Refuge's neutrality."); // source text shown beside the GM's notes
  if (await page.getByText('UNDEFINED').count()) throw new Error('UNDEFINED shown for a fact the lore does not give');
  if (await page.getByText('Section: Wants').count()) throw new Error('source caption visible without debug');
  const pronouns = page.getByLabel('Pronouns');
  await pronouns.fill('she/her (GM)');
  await expectText('All changes saved', 10000);
  await page.getByLabel('Attitude toward the party').fill('Cautiously friendly');
  await page.waitForTimeout(1500);
  await page.reload();
  await page.getByRole('tab', { name: 'NPC profile' }).click();
  if ((await page.getByLabel('Pronouns').inputValue()) !== 'she/her (GM)') throw new Error('profile value did not persist');
  await shot(page, '14-npc-profile');
  await page.getByLabel('Pronouns').fill('');
  await expectText('All changes saved', 10000);
  step('NPC profile: source values shown, GM values persist');

  // ---- v0.2: reveal during live session ----
  await page.goto(`${base}/campaign/live`);
  await page.getByText(/No live session|Reveal to players/).first().waitFor({ timeout: 15000 });
  const startBtn = page.getByRole('button', { name: /Start session/ });
  if (await startBtn.isVisible()) await startBtn.click();
  await expectText('Reveal to players');
  const revealPicker = page.getByPlaceholder('What did they learn about?');
  await revealPicker.fill('Mara Venn');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Reveal that it exists' }).click();
  await expectText('is now known to players');
  await page.getByRole('button', { name: 'Wants', exact: true }).click();
  await expectText('Revealed “Wants”');
  const secretChip = page.getByRole('button', { name: /Secrets \(GM only\)/ });
  if (!(await secretChip.isDisabled())) throw new Error('GM-only section chip must be disabled');
  await page.getByPlaceholder('A fact they learned, in your words').fill('She keeps one room of the inn locked.');
  await page.getByRole('button', { name: 'Reveal', exact: true }).click();
  await expectText('Fact revealed.');
  await expectText('Revealed to players: section “Wants”');
  await shot(page, '15-live-reveal');
  const pe = await (await fetch(`${base}/api/player/entities/NPC-010`)).json();
  if (!pe.sections.some((x) => x.heading === 'Wants') || !pe.facts.includes('She keeps one room of the inn locked.')) throw new Error('player view missing reveal');
  if (JSON.stringify(pe).includes('belongings from people she no longer remembers')) throw new Error('secret leaked to player view');
  // Undo the reveal so the suite can be rerun.
  await fetch(`${base}/api/entities/NPC-010`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ revealed: false, revealed_sections: [], revealed_facts: [] }) });
  step('live reveal: record, section and fact reach players; secrets do not');

  // ---- v0.2: timeline era filter ----
  await page.goto(`${base}/timeline?era=after-bloom`);
  await expectText('22 AB');
  if (await page.getByText('Before any Aetherfall').count()) throw new Error('era filter not applied');
  await page.goto(`${base}/timeline?era=__none`);
  const sel = page.getByLabel('Era for Before any Aetherfall');
  await sel.selectOption('before-the-cycle');
  await page.waitForTimeout(800);
  await page.goto(`${base}/timeline?era=before-the-cycle&group=1`);
  await expectText('Before any Aetherfall');
  await shot(page, '16-timeline-eras');
  await page.getByLabel('Era for Before any Aetherfall').selectOption('');
  step('timeline era filter + manual era assignment');

  // ---- v0.4.7: the Markdown editor on a record, a scene and a handout ----
  const api = (method, url, body) => fetch(`${base}${url}`, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).then((r) => r.json());
  const original = (await api('GET', '/api/entities/SET-001')).entity.body;
  await page.goto(`${base}/e/SET-001`);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const desc = editor('Description');
  await desc.waitFor();
  await desc.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type('\n\nEditor check');
  await page.keyboard.press('Shift+Home');
  await page.getByRole('button', { name: 'Bold' }).click();
  await page.getByRole('button', { name: 'GM-only section' }).click();
  // Autosave: wait for the record to hold the edits.
  let edited = '';
  for (let i = 0; i < 40 && !(edited.includes('**Editor check**') && edited.includes('## Secrets (GM only)')); i++) {
    await page.waitForTimeout(250);
    edited = (await api('GET', '/api/entities/SET-001')).entity.body;
  }
  if (!edited.includes('**Editor check**') || !edited.includes('## Secrets (GM only)')) throw new Error(`toolbar edits missing: ${edited.slice(-120)}`);
  await page.getByRole('button', { name: 'Split' }).click();
  await page.getByLabel('Preview').locator('strong', { hasText: 'Editor check' }).waitFor();
  if ((await page.locator('nav[aria-label="Outline"] button').count()) < 3) throw new Error('no outline');
  await shot(page, '17-editor-split');
  await page.getByRole('button', { name: 'Write' }).click();
  await api('PATCH', '/api/entities/SET-001', { body: original, reason: 'e2e: put back' });
  const camp = (await api('GET', '/api/campaigns/active')).id;
  const adv = await api('POST', '/api/adventures', { campaign_id: camp, title: 'E2E Adventure' });
  const scene = await api('POST', '/api/scenes', { adventure_id: adv.id, title: 'The gate' });
  await page.goto(`${base}/adventure/${adv.id}`);
  await page.getByRole('tab', { name: 'Scenes' }).click();
  const sceneBox = editor('Scene').first();
  await sceneBox.waitFor();
  await sceneBox.fill('The gate creaks. @[Hollow Refuge] is beyond.');
  await page.waitForTimeout(2500);
  if (!(await api('GET', `/api/scenes/${scene.id}`)).body.includes('The gate creaks.')) throw new Error('scene text not saved');
  const ho = await api('POST', '/api/handouts', { campaign_id: camp, title: 'E2E Letter' });
  await page.goto(`${base}/campaign/handouts`);
  const hoBox = editor('Handout text').first();
  await hoBox.waitFor();
  await hoBox.fill('Meet me at the **East Gate** at dusk.');
  await page.waitForTimeout(2500);
  if (!(await api('GET', `/api/handouts/${ho.id}`)).body.includes('**East Gate**')) throw new Error('handout text not saved');
  await api('DELETE', `/api/handouts/${ho.id}`);
  await api('DELETE', `/api/adventures/${adv.id}`);
  step('Markdown editor: toolbar, GM-only section, Split preview and outline on a record; a scene and a handout save');

  // ---- v0.4.8: New ▸ anything, a town both ways ----
  const region = (await api('GET', '/api/entities?type=region')).find((r) => !r.archived);
  await page.goto(`${base}/e/${region.id}`);
  await page.getByRole('link', { name: 'Add a settlement here' }).first().click();
  await page.getByLabel('Name', { exact: true }).fill('E2E Millford');
  await page.getByLabel('Population').fill('about 400');
  await page.getByRole('button', { name: /^Next/ }).click();
  const firstSection = page.locator('.cm-content').first();
  await firstSection.waitFor();
  await firstSection.click();
  await page.keyboard.type('The road dips into a green valley.');
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: /Skip for now/ }).click();
  await page.locator('ol[aria-label="Steps"] button').last().click();
  await expectText('What players will see');
  await shot(page, '18-new-guided-review');
  await page.getByRole('button', { name: /Create record/ }).click();
  await page.waitForURL(/\/e\//);
  const guided = (await api('GET', `/api/entities/${page.url().split('/e/')[1]}`)).entity;
  // An imported archive keeps Canon Review: new records start Proposed, inside the region they were added to.
  if (guided.canon_status !== 'PROPOSED' || guided.parent_id !== region.id || guided.realm !== region.realm) throw new Error(`guided town: ${guided.canon_status} ${guided.parent_id} ${guided.realm}`);
  if (!guided.body.includes('green valley') || !guided.body.includes('<!-- To write:')) throw new Error('guided town body');
  await page.locator('.wk-todo').first().waitFor({ timeout: 8000 });
  await page.goto(`${base}/new?type=settlement`);
  await page.getByRole('radio', { name: 'Advanced' }).click();
  const draft = editor('Record (Markdown)');
  await draft.waitFor();
  await page.getByLabel('Preview').waitFor();
  await draft.click();
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('End');
  await page.keyboard.type('E2E Ashford');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  await page.keyboard.type(region.name);
  await shot(page, '19-new-advanced');
  await page.getByRole('button', { name: /Create record/ }).click();
  await page.waitForURL(/\/e\//);
  const advanced = (await api('GET', `/api/entities/${page.url().split('/e/')[1]}`)).entity;
  if (advanced.name !== 'E2E Ashford' || advanced.parent_id !== region.id || !advanced.body.startsWith('# E2E Ashford')) throw new Error(`advanced town: ${advanced.name} ${advanced.parent_id}`);
  if (advanced.fields.map(([k]) => k).join() !== guided.fields.map(([k]) => k).join()) throw new Error('the two towns have different facts');
  await page.locator('header button[aria-label="New record"]').click();
  await page.getByRole('group', { name: 'Places' }).waitFor();
  if ((await page.getByText('Recently used').count()) < 1) throw new Error('no recently used types in the New menu');
  await shot(page, '20-new-menu');
  await page.keyboard.press('Escape');
  step('New ▸ anything: a town made guided (Add a settlement here) and advanced, Proposed in an imported archive; New menu with recent types');

  // Atlas page loads
  await page.goto(`${base}/atlas`);
  await expectText('Manage maps');
  step('atlas page');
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
console.log('E2E smoke passed');
