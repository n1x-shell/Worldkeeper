import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers.js';
import { createApp } from '../server/src/app.js';
import { campaigns, characters, recapDraft, sessionLog, sessions } from '../server/src/repo/campaigns.js';
import { setCampaignDate } from '../server/src/repo/calendar.js';
import { giveAward, removeAward } from '../server/src/repo/progress.js';
import { afterSessionProgress, afterSessionRows, type AfterInput } from '../shared/afterSession.js';

describe('ending a session (after-4)', () => {
  it('gives a session without an in-world date the campaign’s, and keeps one it has', async () => {
    const ctx = tempContext({ settingRealms: true });
    const c = campaigns.create(ctx.db, { title: 'C', current_date: 'Old Winds 25, 300 AB' }) as { id: number };
    const a = sessions.create(ctx.db, { campaign_id: c.id, number: 1, status: 'live' }) as { id: number };
    const b = sessions.create(ctx.db, { campaign_id: c.id, number: 2, status: 'live', in_world_date: 'the morning after' }) as { id: number };
    const app = createApp(ctx);
    const ended = (await request(app).post(`/api/sessions/${a.id}/end`)).body as { status: string; in_world_date: string; date_year: number | null };
    expect(ended.status).toBe('completed');
    expect(ended.in_world_date).toMatch(/^Old Winds 25, 300 AB/);
    expect(ended.date_year).toBe(300);
    expect(((await request(app).post(`/api/sessions/${b.id}/end`)).body as { in_world_date: string }).in_world_date).toBe('the morning after');
  });
});

describe('time passing between sessions (after-12)', () => {
  it('keeps the reason on the calendar, for the GM only, when no session is live', () => {
    const ctx = tempContext({ settingRealms: true });
    const c = campaigns.create(ctx.db, { title: 'C', current_date: 'Old Winds 25, 300 AB' }) as { id: number };
    const r = setCampaignDate(ctx.db, c.id, { days: 7, reason: 'A week resting in Ashvale' });
    expect(r.kept).toBe('calendar');
    const ev = ctx.db.prepare('SELECT title, year, day, player_visible FROM calendar_events WHERE campaign_id = ?').all(c.id) as { title: string; year: number; day: number; player_visible: number }[];
    expect(ev).toEqual([{ title: 'A week resting in Ashvale', year: r.date.year, day: r.date.day, player_visible: 0 }]);
    // No reason, or a step back: nothing kept.
    expect(setCampaignDate(ctx.db, c.id, { days: 7 }).kept).toBeNull();
    expect(setCampaignDate(ctx.db, c.id, { days: -1, reason: 'oops' }).kept).toBeNull();
    // A live session gets it in its log instead.
    const s = sessions.create(ctx.db, { campaign_id: c.id, number: 1, status: 'live' }) as { id: number };
    expect(setCampaignDate(ctx.db, c.id, { days: 7, reason: 'travel' }).kept).toBe('log');
    expect(sessionLog.list(ctx.db, { session_id: s.id })).toHaveLength(1);
    expect(ctx.db.prepare('SELECT COUNT(*) n FROM calendar_events').get()).toEqual({ n: 1 });
  });
});

describe('experience given during play (after-9)', () => {
  it('is a line in the live session’s log, taken out again with the award, and kept out of the draft', () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    const a = characters.create(ctx.db, { campaign_id: c.id, name: 'Brakka', kind: 'pc' }) as { id: number };
    const k = characters.create(ctx.db, { campaign_id: c.id, name: 'Kit', kind: 'pc' }) as { id: number };
    const s = sessions.create(ctx.db, { campaign_id: c.id, number: 1, status: 'live' }) as { id: number };
    sessionLog.create(ctx.db, { session_id: s.id, kind: 'note', text: 'The alley fight' });
    const [award] = giveAward(ctx.db, c.id, { kind: 'xp', total: 50, character_ids: [a.id, k.id], session_id: s.id, reason: 'Thugs in the alley' });
    const log = () => (sessionLog.list(ctx.db, { session_id: s.id }) as { kind: string; text: string }[]).filter((l) => l.kind === 'award').map((l) => l.text);
    expect(log()).toEqual(['Experience: 25 XP each to Brakka, Kit (Thugs in the alley)']);
    const d = recapDraft(ctx.db, s.id);
    expect(d.draft).not.toContain('Experience');
    expect(d.forGm).toContain('Experience: 25 XP each to Brakka, Kit (Thugs in the alley)');
    removeAward(ctx.db, c.id, award.batch);
    expect(log()).toEqual([]);
    expect(recapDraft(ctx.db, s.id).forGm.join('\n')).not.toContain('Experience');
  });

  it('writes nothing in the log of a session that is over', () => {
    const ctx = tempContext();
    const c = campaigns.create(ctx.db, { title: 'C' }) as { id: number };
    const a = characters.create(ctx.db, { campaign_id: c.id, name: 'Brakka', kind: 'pc' }) as { id: number };
    const s = sessions.create(ctx.db, { campaign_id: c.id, number: 1, status: 'completed' }) as { id: number };
    giveAward(ctx.db, c.id, { kind: 'milestone', character_ids: [a.id], session_id: s.id });
    expect(sessionLog.list(ctx.db, { session_id: s.id })).toHaveLength(0);
    expect(recapDraft(ctx.db, s.id).forGm).toEqual(['A level: Brakka']);
  });
});

describe('the "After the session" card (after-2)', () => {
  const base: AfterInput = {
    present: null,
    party: 4,
    inWorldDate: '',
    recap: '',
    published: false,
    changes: 2,
    toDecide: 2,
    advancement: 'milestone',
    awards: [],
    treasure: 0,
    campaignDate: 'Spring Dawn 15',
    next: null,
  };
  const state = (i: AfterInput) => Object.fromEntries(afterSessionRows(i).map((r) => [r.job, r.state]));

  it('says what is still to do', () => {
    expect(state(base)).toMatchObject({
      attendance: 'not taken yet',
      date: 'not set',
      recap: 'not written',
      changes: '2 to decide',
      progress: 'this campaign levels by milestones',
      treasure: 'nothing logged',
      calendar: 'it is now Spring Dawn 15',
      next: 'none planned yet',
    });
    expect(afterSessionProgress(afterSessionRows(base))).toEqual({ done: 0, total: 5 });
  });

  it('says what is done', () => {
    const i: AfterInput = {
      ...base,
      present: [1, 2, 3, 4],
      inWorldDate: 'Spring Dawn 15',
      recap: 'They met Old Vara.',
      published: true,
      toDecide: 0,
      advancement: 'xp',
      awards: ['12 XP each to Brakka'],
      treasure: 1,
      next: { number: 2, title: 'What the Hum Wants' },
    };
    expect(state(i)).toMatchObject({
      attendance: '4 of 4',
      recap: 'published',
      changes: '2 changes, all decided',
      progress: '12 XP each to Brakka',
      treasure: '1 entry in the log',
      next: 'Session 2, What the Hum Wants, planned',
    });
    expect(afterSessionProgress(afterSessionRows(i))).toEqual({ done: 5, total: 5 });
    expect(state({ ...i, recap: 'Draft', published: false }).recap).toBe('written, not published');
    expect(state({ ...base, advancement: 'xp' }).progress).toBe('none given for this session');
    expect(state({ ...base, changes: 0, toDecide: 0 }).changes).toBe('none recorded');
  });
});
