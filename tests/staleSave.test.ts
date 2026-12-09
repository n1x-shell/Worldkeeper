import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { campaigns, createNextSession, encounters, sessions } from '../server/src/repo/campaigns.js';
import { StaleSaveError } from '../server/src/repo/crud.js';
import { sameValue } from '../shared/sameValue.js';

// 1.1.18 (UX review 2.15, trouble-1 and -2): a save sends only the fields it changed, each with the value it started
// from; one made from an older copy of the same field is refused, and nothing is lost without a word.
describe('saves from two windows', () => {
  const setup = () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    const s = createNextSession(ctx.db, c.id, 'First') as { id: number; recap: string; prep: Record<string, string> };
    return { ctx, s };
  };

  it('keeps a recap written in one window when the other changes a different field', () => {
    const { ctx, s } = setup();
    sessions.update(ctx.db, s.id, { recap: 'They burned the mill.', _was: { recap: s.recap } });
    const after = sessions.update(ctx.db, s.id, { 'prep.goals': 'Find the miller', _was: { 'prep.goals': s.prep.goals } }) as { recap: string; prep: Record<string, string> };
    expect(after.recap).toBe('They burned the mill.');
    expect(after.prep.goals).toBe('Find the miller');
  });

  it('keeps two different parts of the prep written in two windows', () => {
    const { ctx, s } = setup();
    sessions.update(ctx.db, s.id, { 'prep.goals': 'Find the miller', _was: { 'prep.goals': s.prep.goals } });
    sessions.update(ctx.db, s.id, { 'prep.clues': 'Flour on the boots', _was: { 'prep.clues': s.prep.clues } });
    const now = sessions.get(ctx.db, s.id) as { prep: Record<string, string> };
    expect(now.prep.goals).toBe('Find the miller');
    expect(now.prep.clues).toBe('Flour on the boots');
    expect(() => sessions.update(ctx.db, s.id, { 'prep.goals': 'Older', _was: { 'prep.goals': s.prep.goals } })).toThrow(StaleSaveError);
  });

  it('refuses a change to a field another window changed meanwhile, and writes nothing', () => {
    const { ctx, s } = setup();
    sessions.update(ctx.db, s.id, { recap: 'Window one', _was: { recap: s.recap } });
    let thrown: unknown;
    try {
      sessions.update(ctx.db, s.id, { recap: 'Window two', title: 'Renamed', _was: { recap: s.recap, title: 'First' } });
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(StaleSaveError);
    expect((thrown as StaleSaveError).fields).toEqual(['recap']);
    const now = sessions.get(ctx.db, s.id) as { recap: string; title: string };
    expect(now.recap).toBe('Window one');
    expect(now.title).toBe('First');
  });

  it('lets the same change from both windows through', () => {
    const { ctx, s } = setup();
    sessions.update(ctx.db, s.id, { recap: 'Same', _was: { recap: s.recap } });
    expect(() => sessions.update(ctx.db, s.id, { recap: 'Same', _was: { recap: s.recap } })).not.toThrow();
  });

  it('a note typed in an older window of a fight leaves its round and initiative alone', () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    const e = encounters.create(ctx.db, { campaign_id: c.id, title: 'Wolves', status: 'prepared', round: 0, combatants: [] }) as { id: number; notes: string };
    encounters.update(ctx.db, e.id, { status: 'running', round: 1, _was: { status: 'prepared', round: 0 } });
    const after = encounters.update(ctx.db, e.id, { notes: 'Fog', _was: { notes: e.notes } }) as { status: string; round: number; notes: string };
    expect(after).toMatchObject({ status: 'running', round: 1, notes: 'Fog' });
  });

  it('answers 409 with what is stored and the fields in dispute', async () => {
    const { ctx, s } = setup();
    const app = createApp(ctx);
    await request(app)
      .patch(`/api/sessions/${s.id}`)
      .send({ recap: 'One', _was: { recap: s.recap } })
      .expect(200);
    const res = await request(app)
      .patch(`/api/sessions/${s.id}`)
      .send({ recap: 'Two', _was: { recap: s.recap } })
      .expect(409);
    expect(res.body.fields).toEqual(['recap']);
    expect(res.body.current.recap).toBe('One');
    // A save without "_was" (an older page, a script) is written as before.
    await request(app).patch(`/api/sessions/${s.id}`).send({ recap: 'Three' }).expect(200);
  });

  it('compares stored values by content', () => {
    expect(sameValue({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
    expect(sameValue(null, undefined)).toBe(true);
    expect(sameValue(true, 1)).toBe(true);
    expect(sameValue('', null)).toBe(false);
    expect(sameValue([1, 2], [2, 1])).toBe(false);
  });
});
