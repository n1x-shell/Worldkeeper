/** 1.1.21 (UX review campaign-5, campaign-6, campaign-7, after-10): a session's planned day, making and deleting sessions and adventures, and how far prep has got. */
import Database from 'better-sqlite3';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { MIGRATIONS, migrate } from '../server/src/db/migrations.js';
import { adventures, campaigns, createNextSession, encounters, scenes, sessionLog, sessions } from '../server/src/repo/campaigns.js';
import { formatDay, prepChecklist, prepProgress } from '../shared/sessionPrep.js';

type S = { id: number; number: number; status: string; played_on: string; planned_for: string | null; prep: Record<string, unknown>; current_scene_id: number | null };

const setup = () => {
  const ctx = tempContext();
  const c = campaigns.create(ctx.db, { title: 'The Loose Thread' }) as { id: number };
  return { ctx, c, app: createApp(ctx) };
};

describe('the day a session is planned for (campaign-5)', () => {
  it('is a day or nothing; an empty box clears it', async () => {
    const { ctx, c, app } = setup();
    const s = createNextSession(ctx.db, c.id) as S;
    expect(s.planned_for ?? null).toBeNull();
    const set = await request(app).patch(`/api/sessions/${s.id}`).send({ planned_for: '2026-12-11' }).expect(200);
    expect(set.body.planned_for).toBe('2026-12-11');
    await request(app).patch(`/api/sessions/${s.id}`).send({ planned_for: 'Friday' }).expect(400);
    const cleared = await request(app).patch(`/api/sessions/${s.id}`).send({ planned_for: '' }).expect(200);
    expect(cleared.body.planned_for).toBeNull();
  });

  it('starting a planned session makes today the day it was played; opening it again keeps that day', async () => {
    const { ctx, c, app } = setup();
    const s = createNextSession(ctx.db, c.id) as S;
    sessions.update(ctx.db, s.id, { played_on: 'Friday', planned_for: '2020-01-03' });
    const today = new Date().toISOString().slice(0, 10);
    expect((await request(app).post(`/api/sessions/${s.id}/start`).expect(200)).body.played_on).toBe(today);
    sessions.update(ctx.db, s.id, { status: 'completed', played_on: '2026-01-02' });
    expect((await request(app).post(`/api/sessions/${s.id}/start`).expect(200)).body.played_on).toBe('2026-01-02');
  });

  it('an older library: a date written as "Played on" on a planned session becomes its planned day; words stay', () => {
    const db = new Database(':memory:');
    db.exec(`CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))`);
    for (const m of MIGRATIONS.filter((x) => x.version < 40)) {
      db.exec(m.sql);
      db.prepare('INSERT INTO schema_migrations (version, name) VALUES (?, ?)').run(m.version, m.name);
    }
    db.prepare(`INSERT INTO campaigns (id, title) VALUES (1, 'C')`).run();
    const add = db.prepare(`INSERT INTO sessions (campaign_id, number, status, played_on) VALUES (1, ?, ?, ?)`);
    add.run(1, 'completed', '2026-12-04');
    add.run(2, 'planned', '2026-12-11');
    add.run(3, 'planned', 'Friday');
    migrate(db);
    expect(db.prepare('SELECT number, played_on, planned_for FROM sessions ORDER BY number').all()).toEqual([
      { number: 1, played_on: '2026-12-04', planned_for: null },
      { number: 2, played_on: '', planned_for: '2026-12-11' },
      { number: 3, played_on: 'Friday', planned_for: null },
    ]);
    db.close();
  });
});

describe('the next session (after-10)', () => {
  it('takes its recap from the last session played, not the last one made', () => {
    const { ctx, c } = setup();
    const one = createNextSession(ctx.db, c.id, 'One') as S;
    // Session 2 is planned, with no recap yet.
    createNextSession(ctx.db, c.id, 'Two');
    sessions.update(ctx.db, one.id, { status: 'completed', recap: 'The miller was found.' });
    const three = createNextSession(ctx.db, c.id, 'Three') as S;
    expect(three.number).toBe(3);
    expect(three.prep.recap).toBe('The miller was found.');
  });
});

describe('deleting a session (campaign-6)', () => {
  it('refuses one with a recorded log, or one being played', async () => {
    const { ctx, c, app } = setup();
    const s = createNextSession(ctx.db, c.id) as S;
    sessionLog.create(ctx.db, { session_id: s.id, text: 'The party met the keeper' });
    const res = await request(app).delete(`/api/sessions/${s.id}`).expect(400);
    expect(res.body.error ?? res.text).toMatch(/recorded log/);
    const live = createNextSession(ctx.db, c.id, 'Live') as S;
    sessions.update(ctx.db, live.id, { status: 'live' });
    await request(app).delete(`/api/sessions/${live.id}`).expect(400);
    expect(sessions.list(ctx.db, { campaign_id: c.id })).toHaveLength(2);
  });

  it('keeps what was prepared for it, and moves later planned sessions up a number', async () => {
    const { ctx, c, app } = setup();
    const one = createNextSession(ctx.db, c.id, 'One') as S;
    const stray = createNextSession(ctx.db, c.id, 'Stray') as S;
    const three = createNextSession(ctx.db, c.id, 'Three') as S;
    const e = encounters.create(ctx.db, { campaign_id: c.id, session_id: stray.id, title: 'Wolves' }) as { id: number };
    await request(app).delete(`/api/sessions/${stray.id}`).expect(200);
    expect((encounters.get(ctx.db, e.id) as { session_id: number | null }).session_id).toBeNull();
    expect((sessions.get(ctx.db, three.id) as S).number).toBe(2);
    expect((sessions.get(ctx.db, one.id) as S).number).toBe(1);
  });

  it('leaves the numbers alone when a later session has been played', async () => {
    const { ctx, c, app } = setup();
    const stray = createNextSession(ctx.db, c.id, 'Stray') as S;
    const two = createNextSession(ctx.db, c.id, 'Two') as S;
    sessions.update(ctx.db, two.id, { status: 'completed' });
    await request(app).delete(`/api/sessions/${stray.id}`).expect(200);
    expect((sessions.get(ctx.db, two.id) as S).number).toBe(2);
  });
});

describe('deleting an adventure (campaign-6)', () => {
  it('takes its scenes, and the sessions that had it in play let it go', async () => {
    const { ctx, c, app } = setup();
    const a = adventures.create(ctx.db, { campaign_id: c.id, title: 'The Mill' }) as { id: number };
    const keep = adventures.create(ctx.db, { campaign_id: c.id, title: 'The Road' }) as { id: number };
    const sc = scenes.create(ctx.db, { adventure_id: a.id, title: 'The mill at night' }) as { id: number };
    const s = createNextSession(ctx.db, c.id) as S;
    sessions.update(ctx.db, s.id, { current_scene_id: sc.id, prep: { ...s.prep, adventureIds: [a.id, keep.id], goals: 'Find the miller' } });
    await request(app).delete(`/api/adventures/${a.id}`).expect(200);
    expect(scenes.list(ctx.db, { adventure_id: a.id })).toEqual([]);
    const after = sessions.get(ctx.db, s.id) as S;
    expect(after.prep.adventureIds).toEqual([keep.id]);
    expect(after.prep.goals).toBe('Find the miller');
    expect(after.current_scene_id).toBeNull();
    await request(app).get(`/api/adventures/${a.id}`).expect(404);
  });
});

describe('how far prep has got (campaign-7)', () => {
  it('counts a date, an adventure in play, an encounter and the goals', () => {
    const s = { id: 2, planned_for: null, prep: { goals: '  ', adventureIds: [] } };
    expect(prepProgress(prepChecklist(s, []))).toEqual({ done: 0, total: 4 });
    const ready = prepChecklist({ id: 2, planned_for: '2026-12-11', prep: { goals: 'Save the miller', adventureIds: [7] } }, [{ session_id: 2 }, { session_id: 3 }, { session_id: null }]);
    expect(ready.map((i) => i.label)).toEqual(['Date set', 'Adventure in play', '1 encounter', 'Goals written']);
    expect(prepProgress(ready)).toEqual({ done: 4, total: 4 });
  });

  it('writes a day in words, and leaves words as they are', () => {
    const now = new Date(2026, 11, 1);
    expect(formatDay('2026-12-11', 'short', now)).toBe('Fri 11 Dec');
    expect(formatDay('2026-12-11', 'long', now)).toBe('Friday 11 December');
    expect(formatDay('2027-01-08', 'short', now)).toBe('Fri 8 Jan 2027');
    expect(formatDay('Friday', 'short', now)).toBe('Friday');
    expect(formatDay('2026-02-30', 'short', now)).toBe('2026-02-30');
  });
});
