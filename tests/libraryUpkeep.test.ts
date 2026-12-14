/**
 * The Library's working pages (1.1.32, UX review step 19): a file given to the wrong page says which page takes it,
 * Proposed records can be approved, adding files names what it made, the app's own edits to a worldbook's records
 * don't wait in Canon Review, tags say whose they are, and sharing says what the file will hold.
 */
import fs from 'node:fs';
import path from 'node:path';
import AdmZip from 'adm-zip';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { fixtureFiles, tempContext, tempDir } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { whatFile } from '../server/src/import/whatFile.js';
import { guessFolder } from '../server/src/import/notes.js';
import { types } from '../server/src/repo/recordTypes.js';
import { buildPlan, commitPlan } from '../server/src/import/importer.js';
import { applyErrata } from '../server/src/errata.js';
import { getEntity, updateEntity } from '../server/src/repo/entities.js';
import { canonReview } from '../server/src/repo/review.js';

const zip = (files: Record<string, string>) => {
  const z = new AdmZip();
  for (const [p, c] of Object.entries(files)) z.addFile(p, Buffer.from(c, 'utf8'));
  return z.toBuffer();
};
const BACKUP = () => zip({ 'manifest.json': JSON.stringify({ app: 'worldkeeper', format: 1 }), 'worldkeeper.db': 'x' });
const WORLDBOOK = () => zip({ 'My World/pack.json': '{"id":"my-world"}', 'My World/lore/a.md': '# A' });

describe('which page a file goes to', () => {
  it('tells a file by what it holds', () => {
    expect(whatFile(BACKUP())).toBe('backup');
    expect(whatFile(zip({ 'manifest.json': JSON.stringify({ app: 'worldkeeper-installation' }) }))).toBe('everything');
    expect(whatFile(WORLDBOOK())).toBe('worldbook');
    expect(whatFile(zip({ 'worldkeeper.json': '{}', 'Worldkeeper_Library/a.md': '# A' }))).toBe('world');
    expect(whatFile(zip({ 'Homebrew/pack.md': 'Pack: Mine' }))).toBe('rules');
    expect(whatFile(zip({ 'Notes/Mara.md': '# Mara' }))).toBe('markdown');
    expect(whatFile(Buffer.from(JSON.stringify({ app: 'worldkeeper-campaign', campaign: {} })))).toBe('campaign');
    expect(whatFile(Buffer.from('not a zip at all'))).toBe('unknown');
  });

  it('answers a file given to the wrong page with the page that takes it, in plain words', async () => {
    const gm = createApp(tempContext());
    const send = (url: string, field: string, buf: Buffer, name = 'file.zip') => request(gm).post(url).attach(field, buf, name);
    const backupHere = await send('/api/import/preview', 'archive', BACKUP());
    expect(backupHere.status).toBe(400);
    expect(backupHere.body.error).toBe('This is a Worldkeeper backup. Restore it in Backups.');
    expect(backupHere.body.details).toEqual({ door: { to: '/backups', label: 'Backups' } });
    expect((await send('/api/import/notes/scan', 'archive', BACKUP())).body.details.door.to).toBe('/backups');
    expect((await send('/api/worldbooks/add', 'file', BACKUP())).body.error).toMatch(/backup/);
    expect((await send('/api/libraries/import', 'file', BACKUP())).body.details.door.to).toBe('/backups');
    expect((await send('/api/import/json', 'file', WORLDBOOK())).body).toMatchObject({ error: 'This is a worldbook. Add it in Worldbooks.', details: { door: { to: '/worldbooks' } } });
    expect((await send('/api/backups/restore-upload', 'backup', WORLDBOOK())).body.details.door.to).toBe('/worldbooks');
    expect((await send('/api/rules/packs', 'pack', WORLDBOOK())).body.details.door.to).toBe('/worldbooks');
    expect((await send('/api/worldbooks/add', 'file', zip({ 'Notes/Mara.md': '# Mara' }))).body.details.door.to).toBe('/import');
    // A file nobody can tell is left to the page's own reading, whose words name no file inside it.
    const odd = await send('/api/worldbooks/add', 'file', zip({ 'readme.txt': 'hello' }));
    expect(odd.status).toBe(400);
    expect(odd.body.error).not.toMatch(/pack\.json|worldkeeper\.json|manifest/);
  });
});

/** A vault of three notes, brought in while Canon Review is on: they arrive Proposed. */
async function proposedNotes(gm: ReturnType<typeof createApp>) {
  await request(gm).put('/api/settings').send({ canon_review: 'on' });
  const vault = zip({ 'People/Mara.md': '# Mara\n\nA fence.', 'Places/Dunmere.md': '# Dunmere\n\nA town.', 'Loose.md': 'An idea.' });
  const scan = (await request(gm).post('/api/import/notes/scan').attach('archive', vault, 'vault.zip')).body;
  const preview = (await request(gm).post('/api/import/notes/preview').send({ token: scan.token, folders: {}, fallback: 'custom', realm: scan.realms[0].name })).body;
  return { scan, done: (await request(gm).post('/api/import/commit').send({ token: preview.token })).body };
}

describe('Proposed records brought in from notes', () => {
  it('guesses a folder called People holds people', () => {
    expect(guessFolder('People', types(tempContext().db))).toBe('npc');
  });

  it('says what adding made, by name, and how many wait for approval', async () => {
    const gm = createApp(tempContext());
    const { scan, done } = await proposedNotes(gm);
    expect(scan.folders.find((f: { path: string }) => f.path === 'People').guess).toBe('npc');
    expect(done.proposed).toBe(3);
    expect(done.records.map((r: { name: string }) => r.name).sort()).toEqual(['Dunmere', 'Loose', 'Mara']);
    expect(done.records.every((r: { created: boolean }) => r.created)).toBe(true);
  });

  it('waits in Canon Review with Approve and Reject, one at a time or all at once', async () => {
    const gm = createApp(tempContext());
    await proposedNotes(gm);
    const review = (await request(gm).get('/api/review')).body as { proposed: { id: string; name: string }[]; proposals: unknown[] };
    expect(review.proposed.map((r) => r.name).sort()).toEqual(['Dunmere', 'Loose', 'Mara']);
    const id = (n: string) => review.proposed.find((r) => r.name === n)!.id;
    expect(
      (
        await request(gm)
          .post('/api/review/records')
          .send({ ids: [id('Mara')], decision: 'approve' })
      ).body,
    ).toEqual({ changed: 1 });
    const mara = (await request(gm).get(`/api/entities/${id('Mara')}`)).body.entity;
    expect(mara.canon_status).toBe('CANON');
    expect(mara.tags).not.toContain('status/proposed');
    // Rejected: set aside (archived), out of the review; its history keeps it.
    expect(
      (
        await request(gm)
          .post('/api/review/records')
          .send({ ids: [id('Loose')], decision: 'reject' })
      ).body,
    ).toEqual({ changed: 1 });
    expect((await request(gm).get(`/api/entities/${id('Loose')}`)).body.entity).toMatchObject({ archived: true, canon_status: 'PROPOSED' });
    expect(((await request(gm).get('/api/review')).body.proposed as { name: string }[]).map((r) => r.name)).toEqual(['Dunmere']);
    // Approve all: what isn't Proposed is passed over.
    expect(
      (
        await request(gm)
          .post('/api/review/records')
          .send({ ids: [id('Dunmere'), id('Mara')], decision: 'approve' })
      ).body,
    ).toEqual({ changed: 1 });
    expect((await request(gm).get('/api/review')).body.proposed).toEqual([]);
  });

  it('a record made in the app waits once, as its proposal, and approving it here closes that proposal', async () => {
    const gm = createApp(tempContext());
    await request(gm).put('/api/settings').send({ canon_review: 'on' });
    const made = (await request(gm).post('/api/entities').send({ type: 'npc', realm: 'world', name: 'Tam' })).body;
    let review = (await request(gm).get('/api/review')).body;
    expect(review.proposals).toHaveLength(1);
    expect(review.proposed).toEqual([]);
    await request(gm)
      .post('/api/review/records')
      .send({ ids: [made.id], decision: 'approve' });
    review = (await request(gm).get('/api/review')).body;
    expect(review.proposals).toEqual([]);
  });
});

describe('the app’s own edits to a worldbook’s records', () => {
  it('a correction shipped with a worldbook is not the GM’s edit: not in Changed canon, not in Change History unless asked', async () => {
    const ctx = tempContext({ settingRealms: true });
    const files = fixtureFiles();
    commitPlan(ctx.db, files, buildPlan(ctx.db, files, 'test'));
    expect(canonReview(ctx.db).modified).toEqual([]);
    const target = ctx.db.prepare(`SELECT id, body FROM entities WHERE origin = 'import' AND length(body) > 20 LIMIT 1`).get() as { id: string; body: string } | undefined;
    const word = target!.body.match(/[A-Za-z]{4,}/)![0];
    const file = path.join(tempDir(), 'errata.json');
    fs.writeFileSync(file, JSON.stringify({ reason: 'A shipped correction (owner decision)', errata: [{ id: target!.id, find: word, replace: `${word}x` }] }));
    expect(applyErrata(ctx.db, file).records).toBe(1);
    expect(getEntity(ctx.db, target!.id).body).toContain(`${word}x`);
    expect(getEntity(ctx.db, target!.id).modified_since_import).toBe(false);
    expect(canonReview(ctx.db).modified).toEqual([]);
    const gm = createApp(ctx);
    const plain = (await request(gm).get('/api/history')).body as { entity_id: string; change_type: string }[];
    expect(plain.filter((r) => r.entity_id === target!.id)).toEqual([]);
    const all = (await request(gm).get('/api/history?all=1')).body as { entity_id: string; change_type: string }[];
    expect(all.filter((r) => r.entity_id === target!.id).map((r) => r.change_type)).toContain('worldbook');
    // A GM's own edit after it still waits for review.
    await request(gm).patch(`/api/entities/${target!.id}`).send({ body: 'Rewritten by the GM.' });
    expect(canonReview(ctx.db).modified.map((m) => m.id)).toEqual([target!.id]);
  });

  it('a library corrected before 1.1.32 (the correction an ordinary edit) is set right by the worldbook’s next update', async () => {
    const ctx = tempContext({ settingRealms: true });
    const files = fixtureFiles();
    commitPlan(ctx.db, files, buildPlan(ctx.db, files, 'test'));
    const target = ctx.db.prepare(`SELECT id, body FROM entities WHERE origin = 'import' AND length(body) > 20 LIMIT 1`).get() as { id: string; body: string };
    const word = target.body.match(/[A-Za-z]{4,}/)![0];
    const reason = 'A shipped correction';
    // As the app did before: an ordinary edit, which waited in Changed canon.
    updateEntity(ctx.db, target.id, { body: target.body.split(word).join('Qorvath'), reason });
    expect(canonReview(ctx.db).modified.map((m) => m.id)).toEqual([target.id]);
    const file = path.join(tempDir(), 'errata.json');
    fs.writeFileSync(file, JSON.stringify({ reason, errata: [{ id: target.id, find: word, replace: 'Qorvath' }] }));
    expect(applyErrata(ctx.db, file).records).toBe(0);
    expect(canonReview(ctx.db).modified).toEqual([]);
    const plain = (await request(createApp(ctx)).get('/api/history')).body as { entity_id: string }[];
    expect(plain.filter((r) => r.entity_id === target.id)).toEqual([]);
  });

  it('a record whose text matches its reviewed text is not listed as edited', () => {
    const ctx = tempContext({ settingRealms: true });
    const files = fixtureFiles();
    commitPlan(ctx.db, files, buildPlan(ctx.db, files, 'test'));
    const id = (ctx.db.prepare(`SELECT id FROM entities WHERE origin = 'import' LIMIT 1`).get() as { id: string }).id;
    // A baseline taken from text that differs from what was stored (as before 1.1.32, for a domain's records).
    ctx.db.prepare('UPDATE entities SET import_content_hash = ? WHERE id = ?').run('stale', id);
    expect(getEntity(ctx.db, id).modified_since_import).toBe(true);
    expect(canonReview(ctx.db).modified).toEqual([]);
    expect(getEntity(ctx.db, id).modified_since_import).toBe(false);
  });
});

describe('tags', () => {
  it('says which are a worldbook’s and which the app reads, and keeps the app’s from being renamed or removed', async () => {
    const ctx = tempContext({ settingRealms: true });
    const gm = createApp(ctx);
    await request(gm)
      .post('/api/entities')
      .send({ type: 'npc', realm: 'world', name: 'Mara', tags: ['ally', 'shared'] });
    const other = (
      await request(gm)
        .post('/api/entities')
        .send({ type: 'npc', realm: 'world', name: 'Tam', tags: ['cat/secret', 'shared', 'era/old'] })
    ).body;
    ctx.db.prepare(`UPDATE entities SET pack_id = 'worldkeeper' WHERE id = ?`).run(other.id);
    const tags = (await request(gm).get('/api/tags')).body as { tag: string; from: string | null; readByApp: boolean }[];
    const t = (n: string) => tags.find((x) => x.tag === n)!;
    expect(t('ally')).toMatchObject({ from: null, readByApp: false });
    expect(t('shared').from).toBeNull();
    expect(t('era/old').from).toBe('Oros');
    expect(t('cat/secret')).toMatchObject({ from: 'Oros', readByApp: true });
    expect((await request(gm).post('/api/tags/rename').send({ from: 'cat/secret', to: 'x' })).status).toBe(400);
    expect((await request(gm).post('/api/tags/delete').send({ tag: 'cat/secret' })).status).toBe(400);
    expect((await request(gm).post('/api/tags/delete').send({ tag: 'era/old' })).body).toEqual({ changed: 1 });
  });
});

describe('sharing as a worldbook', () => {
  it('says what the file would hold, and which worldbooks it leaves out', async () => {
    const ctx = tempContext({ settingRealms: true });
    const gm = createApp(ctx);
    await request(gm).post('/api/entities').send({ type: 'npc', realm: 'world', name: 'Mara' });
    const r = (await request(gm).get('/api/worldbooks/share/contents')).body;
    expect(r.counts.records).toBe(1);
    expect(r.added).toEqual(['Oros']);
    expect(r.worldFrom).toBe('Oros');
    // An own world, with no worldbook added.
    const mine = (await request(createApp(tempContext())).get('/api/worldbooks/share/contents')).body;
    expect(mine).toMatchObject({ added: [], worldFrom: null });
  });
});
