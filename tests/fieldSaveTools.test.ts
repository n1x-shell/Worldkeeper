import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { campaigns } from '../server/src/repo/campaigns.js';

// 1.1.18 (UX review 2.15, trouble-2): the tracker, notes, handouts, faction plans and random tables send only the
// fields a window changed, each with the value it started from. Through the same addresses the pages use.
describe('saves from two windows: fights, notes, handouts, plans, tables', () => {
  const setup = () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    return { app: createApp(ctx), campaignId: c.id };
  };
  const fighter = (id: string, initiative: number | null) => ({ id, name: id, initiative, hp: 7, maxHp: 7, ac: 12 });

  it('a note from an older window of a fight keeps its round, its turn and its initiative', async () => {
    const { app, campaignId } = setup();
    const e = (
      await request(app)
        .post('/api/encounters')
        .send({ campaign_id: campaignId, title: 'Wolves', combatants: [fighter('a', null), fighter('b', null)] })
    ).body;
    // Window one rolls initiative and starts the fight.
    const rolled = [fighter('a', 14), fighter('b', 9)];
    await request(app)
      .patch(`/api/encounters/${e.id}`)
      .send({ status: 'running', round: 1, turn_index: 0, combatants: rolled, _was: { status: e.status, round: e.round, turn_index: e.turn_index, combatants: e.combatants } })
      .expect(200);
    // Window two, opened before, types a note.
    const res = await request(app)
      .patch(`/api/encounters/${e.id}`)
      .send({ notes: 'Fog on the ridge', _was: { notes: e.notes } })
      .expect(200);
    expect(res.body).toMatchObject({ status: 'running', round: 1, notes: 'Fog on the ridge' });
    expect(res.body.combatants.map((c: { initiative: number }) => c.initiative)).toEqual([14, 9]);
    // Window two then changes a combatant from its older list: refused, with the stored fight to choose from.
    const stale = await request(app)
      .patch(`/api/encounters/${e.id}`)
      .send({ combatants: [{ ...e.combatants[0], hp: 3 }, e.combatants[1]], _was: { combatants: e.combatants } })
      .expect(409);
    expect(stale.body.fields).toEqual(['combatants']);
    expect(stale.body.current.status).toBe('running');
  });

  it('a note, a handout and a random table keep what another window wrote in another field', async () => {
    const { app, campaignId } = setup();
    const n = (await request(app).post('/api/notes').send({ title: 'Clues' })).body;
    await request(app)
      .patch(`/api/notes/${n.id}`)
      .send({ body: 'The miller lies.', _was: { body: n.body } })
      .expect(200);
    const n2 = (
      await request(app)
        .patch(`/api/notes/${n.id}`)
        .send({ pinned: true, _was: { pinned: n.pinned } })
        .expect(200)
    ).body;
    expect(n2).toMatchObject({ body: 'The miller lies.', pinned: true });
    await request(app)
      .patch(`/api/notes/${n.id}`)
      .send({ body: 'Older', _was: { body: n.body } })
      .expect(409);

    const h = (await request(app).post('/api/handouts').send({ campaign_id: campaignId, title: 'A letter' })).body;
    await request(app)
      .patch(`/api/handouts/${h.id}`)
      .send({ body: 'Dear friend,', _was: { body: h.body } })
      .expect(200);
    const h2 = (
      await request(app)
        .patch(`/api/handouts/${h.id}`)
        .send({ title: 'The letter', _was: { title: h.title } })
        .expect(200)
    ).body;
    expect(h2).toMatchObject({ title: 'The letter', body: 'Dear friend,' });

    const t = (
      await request(app)
        .post('/api/random-tables')
        .send({ name: 'Weather', entries: [{ weight: 1, text: 'Rain' }] })
    ).body;
    await request(app)
      .patch(`/api/random-tables/${t.id}`)
      .send({
        entries: [
          { weight: 2, text: 'Rain' },
          { weight: 1, text: 'Sun' },
        ],
        _was: { entries: t.entries },
      })
      .expect(200);
    const t2 = (
      await request(app)
        .patch(`/api/random-tables/${t.id}`)
        .send({ name: 'Weather on the moor', _was: { name: t.name } })
        .expect(200)
    ).body;
    expect(t2.entries).toHaveLength(2);
  });

  it('a faction plan refuses an older copy of the same field, through its own (undoable) address', async () => {
    const { app, campaignId } = setup();
    const p = (await request(app).post('/api/faction-plans').send({ campaign_id: campaignId, faction_id: 'F-1', title: 'Take the bridge' })).body;
    await request(app)
      .patch(`/api/faction-plans/${p.id}`)
      .send({ goal: 'Bribe the guard', _was: { goal: p.goal } })
      .expect(200);
    const res = await request(app)
      .patch(`/api/faction-plans/${p.id}`)
      .send({ goal: 'Burn it', _was: { goal: p.goal } })
      .expect(409);
    expect(res.body.current.goal).toBe('Bribe the guard');
    const ok = (
      await request(app)
        .patch(`/api/faction-plans/${p.id}`)
        .send({ deadline: 'Midwinter', _was: { deadline: p.deadline } })
        .expect(200)
    ).body;
    expect(ok).toMatchObject({ goal: 'Bribe the guard', deadline: 'Midwinter' });
  });
});
