/**
 * The campaign's front page and the way around it (1.1.21, UX review 2.5 and 2.6): which session is next, the planned
 * day in words, the prep count, a library adventure run in a campaign as a copy, and deleting a campaign.
 */
import path from 'node:path';
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { lastPlayed, nextSession, plannedDayWords, prepWritten, sessionName } from '../shared/sessions.js';
import { adventures, campaigns, characters, getActiveCampaignId, notes, quests, scenes, sceneLinks, sessions, setActiveCampaign } from '../server/src/repo/campaigns.js';
import { applyAdventures } from '../server/src/adventureAdditions.js';

const s = (id: number, number: number, status: string, title = '') => ({ id, number, status, title });

describe('the next session', () => {
  it('is the live one when a session is running', () => {
    expect(nextSession([s(1, 1, 'completed'), s(2, 2, 'live'), s(3, 3, 'planned')])?.id).toBe(2);
  });
  it('else the lowest-numbered planned one, whatever order they come in', () => {
    expect(nextSession([s(4, 4, 'planned'), s(1, 1, 'completed'), s(3, 3, 'planned')])?.id).toBe(3);
  });
  it('is none when every session is played, or there are none', () => {
    expect(nextSession([s(1, 1, 'completed')])).toBeNull();
    expect(nextSession([])).toBeNull();
  });
  it('the last played is the highest-numbered one that is over', () => {
    expect(lastPlayed([s(1, 1, 'completed'), s(2, 2, 'completed'), s(3, 3, 'planned')])?.id).toBe(2);
    expect(lastPlayed([s(3, 3, 'planned')])).toBeNull();
  });
  it('is named "Session 2 · What the Hum Wants", or "Session 3" with no title', () => {
    expect(sessionName(s(2, 2, 'planned', 'What the Hum Wants'))).toBe('Session 2 · What the Hum Wants');
    expect(sessionName(s(3, 3, 'planned', '  '))).toBe('Session 3');
  });
});

describe('the planned day and the prep count', () => {
  const today = new Date(2026, 11, 1);
  it('says the day in words, with the year only when it is not this one', () => {
    expect(plannedDayWords('2026-12-11', today)).toBe('Friday 11 December');
    expect(plannedDayWords('2027-01-08', today)).toBe('Friday 8 January 2027');
  });
  it('says nothing for no day, or something that is not a day', () => {
    for (const v of [null, undefined, '', 'Friday', '2026-02-30', '11/12/2026']) expect(plannedDayWords(v, today)).toBeNull();
  });
  it('counts the prep fields with something written in them', () => {
    expect(prepWritten({ goals: 'Find the hum', scenes: '  ', recap: 'x', relevantIds: [] }, ['goals', 'scenes', 'recap', 'clues'])).toBe(2);
    expect(prepWritten(undefined, ['goals'])).toBe(0);
  });
});

describe('a library adventure run in a campaign', () => {
  it('is a copy, scenes and links too, and the library keeps its own for any other campaign', async () => {
    const ctx = tempContext();
    applyAdventures(ctx.db, path.resolve(import.meta.dirname, '../packs/worldkeeper/adventures'));
    const app = createApp(ctx);
    const a = (await request(app).post('/api/campaigns').send({ title: 'The Loose Thread' })).body as { id: number };
    const b = (await request(app).post('/api/campaigns').send({ title: 'Another Table' })).body as { id: number };
    const lib = (await request(app).get('/api/adventures?campaign_id=null')).body as { id: number; title: string }[];
    expect(lib).toHaveLength(15);
    const src = lib.find((x) => x.title === 'The Dead Man at the Crooked Nail')!;
    const res = await request(app).post(`/api/adventures/${src.id}/copy`).send({ campaignId: a.id });
    expect(res.status).toBe(200);
    const copy = res.body as { id: number; campaign_id: number; title: string; data: { from_library: number; premise: string } };
    expect(copy).toMatchObject({ campaign_id: a.id, title: src.title, data: { from_library: src.id } });
    expect(copy.data.premise).toContain('Crooked Nail');
    const srcScenes = scenes.list(ctx.db, { adventure_id: src.id });
    expect(scenes.list(ctx.db, { adventure_id: copy.id })).toHaveLength(srcScenes.length);
    const links = sceneLinks.list(ctx.db, { adventure_id: copy.id }) as unknown as { from_scene: number; to_scene: number }[];
    expect(links).toHaveLength(sceneLinks.list(ctx.db, { adventure_id: src.id }).length);
    const copyScenes = new Set((scenes.list(ctx.db, { adventure_id: copy.id }) as unknown as { id: number }[]).map((x) => x.id));
    for (const l of links) expect(copyScenes.has(l.from_scene) && copyScenes.has(l.to_scene)).toBe(true);
    // The library's stays where it was; asked again for the same campaign, the copy already made is the answer.
    expect((adventures.get(ctx.db, src.id) as { campaign_id: number | null }).campaign_id).toBeNull();
    expect(((await request(app).post(`/api/adventures/${src.id}/copy`).send({ campaignId: a.id })).body as { id: number }).id).toBe(copy.id);
    // Another campaign gets its own.
    const other = (await request(app).post(`/api/adventures/${src.id}/copy`).send({ campaignId: b.id })).body as { id: number; campaign_id: number };
    expect(other.campaign_id).toBe(b.id);
    expect(other.id).not.toBe(copy.id);
    expect((await request(app).get('/api/adventures?campaign_id=null')).body).toHaveLength(15);
    expect((await request(app).post(`/api/adventures/${src.id}/copy`).send({})).status).toBe(400);
  });
});

describe('deleting a campaign', () => {
  it('takes what is its own with it, leaves the other campaign and the library alone, and makes a backup first', async () => {
    const ctx = tempContext();
    applyAdventures(ctx.db, path.resolve(import.meta.dirname, '../packs/worldkeeper/adventures'));
    const app = createApp(ctx);
    const a = campaigns.create(ctx.db, { title: 'The Loose Thread' }) as { id: number };
    const b = campaigns.create(ctx.db, { title: 'Another Table' }) as { id: number };
    setActiveCampaign(ctx.db, a.id);
    const ch = characters.create(ctx.db, { campaign_id: a.id, name: 'Wren' }) as { id: number };
    quests.create(ctx.db, { campaign_id: a.id, title: 'Find the hum' });
    sessions.create(ctx.db, { campaign_id: a.id, number: 1, title: 'The Dead Man' });
    notes.create(ctx.db, { campaign_id: a.id, title: 'A note of its own' });
    const mine = adventures.create(ctx.db, { campaign_id: a.id, title: 'A Thing of Our Own' }) as { id: number };
    sessions.create(ctx.db, { campaign_id: b.id, number: 1, title: 'Theirs' });
    const lib = (adventures.list(ctx.db, { campaign_id: null }) as unknown as { id: number }[])[0];
    await request(app).post(`/api/adventures/${lib.id}/copy`).send({ campaignId: a.id });
    expect((await request(app).get('/api/search?q=hum')).text).toContain('Find the hum');
    const before = fs.existsSync(ctx.paths.backupsDir) ? fs.readdirSync(ctx.paths.backupsDir).length : 0;

    const res = await request(app).delete(`/api/campaigns/${a.id}`);
    expect(res.status).toBe(200);
    expect(res.body.backup).toMatch(/-pre-delete-campaign/);
    expect(fs.readdirSync(ctx.paths.backupsDir).length).toBe(before + 1);
    const n = (sql: string, ...p: unknown[]) => (ctx.db.prepare(sql).get(...p) as { n: number }).n;
    expect(n('SELECT COUNT(*) n FROM campaigns WHERE id = ?', a.id)).toBe(0);
    for (const t of ['characters', 'quests', 'sessions', 'notes', 'adventures']) expect(n(`SELECT COUNT(*) n FROM ${t} WHERE campaign_id = ?`, a.id), t).toBe(0);
    expect(n('SELECT COUNT(*) n FROM adventures WHERE id = ?', mine.id)).toBe(0);
    expect(n('SELECT COUNT(*) n FROM characters WHERE id = ?', ch.id)).toBe(0);
    // Its adventures are gone, not left in the library as if they were the library's own; the library's are all there.
    expect(adventures.list(ctx.db, { campaign_id: null })).toHaveLength(15);
    expect(sessions.list(ctx.db, { campaign_id: b.id })).toHaveLength(1);
    // Search no longer finds what it held.
    expect((await request(app).get('/api/search?q=hum')).text).not.toContain('Find the hum');
    // The other campaign becomes the active one.
    expect(getActiveCampaignId(ctx.db)).toBe(b.id);
    expect(res.body.active).toBe(b.id);
    expect((await request(app).delete(`/api/campaigns/${a.id}`)).status).toBe(404);
  });
});
