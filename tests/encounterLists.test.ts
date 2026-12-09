import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { campaigns, sessions } from '../server/src/repo/campaigns.js';
import { encounterHref, encounterWhere, isIdleQuick, listedEncounters, pickerGroups, QUICK_ENCOUNTER_TITLE } from '../shared/encounters.js';
import { activeItem, WORKSPACES } from '../client/src/components/navigation';

// 1.1.19 (UX review 2.5): one list of encounters, a prepared fight reaching the session, one quick fight per campaign.
describe('encounters: one list, prepared fights, the quick fight', () => {
  const setup = () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    return { ctx, app: createApp(ctx), campaignId: c.id };
  };

  it('finds or makes the campaign’s quick fight in one call, never twice and never without a campaign', async () => {
    const { app, campaignId } = setup();
    const a = (await request(app).post('/api/encounters/quick').send({ campaign_id: campaignId }).expect(200)).body;
    const b = (await request(app).post('/api/encounters/quick').send({ campaign_id: campaignId }).expect(200)).body;
    expect(a.title).toBe(QUICK_ENCOUNTER_TITLE);
    expect(b.id).toBe(a.id);
    const all = (await request(app).get(`/api/encounters?campaign_id=${campaignId}`)).body as { title: string }[];
    expect(all.filter((e) => e.title === QUICK_ENCOUNTER_TITLE)).toHaveLength(1);
    await request(app).post('/api/encounters/quick').send({}).expect(400);
    await request(app).post('/api/encounters/quick').send({ campaign_id: 9999 }).expect(404);
    expect((await request(app).get('/api/encounters?campaign_id=null')).body).toEqual([]);
  });

  it('each campaign has its own quick fight', async () => {
    const { ctx, app, campaignId } = setup();
    const other = campaigns.create(ctx.db, { title: 'D' }) as { id: number };
    const a = (await request(app).post('/api/encounters/quick').send({ campaign_id: campaignId })).body;
    const b = (await request(app).post('/api/encounters/quick').send({ campaign_id: other.id })).body;
    expect(b.id).not.toBe(a.id);
    expect(b.campaign_id).toBe(other.id);
  });

  it('a prepared fight is taken into the session, and only if no other session took it first', async () => {
    const { ctx, app, campaignId } = setup();
    const s1 = sessions.create(ctx.db, { campaign_id: campaignId, number: 1 }) as { id: number };
    const s2 = sessions.create(ctx.db, { campaign_id: campaignId, number: 2 }) as { id: number };
    const e = (await request(app).post('/api/encounters').send({ campaign_id: campaignId, title: 'Ambush' })).body;
    const list = (await request(app).get(`/api/encounters?campaign_id=${campaignId}`)).body;
    expect(pickerGroups(list, s2.id).prepared.map((x: { id: number }) => x.id)).toEqual([e.id]);
    const taken = (
      await request(app)
        .patch(`/api/encounters/${e.id}`)
        .send({ session_id: s2.id, _was: { session_id: null } })
        .expect(200)
    ).body;
    expect(taken.session_id).toBe(s2.id);
    // Another window, still showing it as prepared, tries to take it into session 1: refused.
    await request(app)
      .patch(`/api/encounters/${e.id}`)
      .send({ session_id: s1.id, _was: { session_id: null } })
      .expect(409);
    const after = (await request(app).get(`/api/encounters?campaign_id=${campaignId}`)).body;
    expect(pickerGroups(after, s2.id).mine.map((x: { id: number }) => x.id)).toEqual([e.id]);
    expect(pickerGroups(after, s1.id).prepared).toEqual([]);
  });

  it('lists leave out an empty quick fight but keep one with people in it', () => {
    const quick = { id: 1, title: QUICK_ENCOUNTER_TITLE, status: 'prepared', session_id: null, combatants: [] };
    const busy = { ...quick, id: 2, combatants: [{}] };
    const done = { id: 3, title: 'Old fight', status: 'finished', session_id: null, combatants: [] };
    const ambush = { id: 4, title: 'Ambush', status: 'prepared', session_id: null, combatants: [] };
    expect(isIdleQuick(quick)).toBe(true);
    expect(isIdleQuick(busy)).toBe(false);
    expect(listedEncounters([quick, busy, done, ambush]).map((e) => e.id)).toEqual([2, 3, 4]);
    // The picker's prepared group: no finished fight, no empty quick one.
    expect(pickerGroups([quick, busy, done, ambush], 7).prepared.map((e) => e.id)).toEqual([2, 4]);
  });

  it('a fight opens on the live page while its session (or none) is live, and in the tracker otherwise', () => {
    const prepared = { id: 5, status: 'prepared', session_id: null };
    expect(encounterHref(prepared, null)).toBe('/tracker/5');
    expect(encounterHref(prepared, 2)).toBe('/campaign/live?encounter=5');
    expect(encounterHref({ ...prepared, session_id: 2 }, 2)).toBe('/campaign/live?encounter=5');
    expect(encounterHref({ ...prepared, session_id: 3 }, 2)).toBe('/tracker/5');
    expect(encounterHref({ ...prepared, status: 'finished' }, 2)).toBe('/tracker/5');
    expect(encounterWhere({ session_id: 9 }, (id) => (id === 9 ? 2 : undefined))).toBe('session 2');
    expect(encounterWhere({ session_id: null }, () => undefined)).toBe('no session yet');
  });

  it('the sidebar names the quick fight "Quick initiative" and keeps it lit on its page', () => {
    const live = WORKSPACES.find((w) => w.id === 'live')!.groups.flatMap((g) => g.items);
    expect(live.find((i) => i.to === '/tracker/quick')?.label).toBe('Quick initiative');
    expect(activeItem('/tracker/quick', live)).toBe('/tracker/quick');
    expect(activeItem('/tracker/12', live)).toBe('/tracker');
  });
});
