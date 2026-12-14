/**
 * The Backups page (1.1.32, UX review library-17, jobs-14): a backup is named by when and why it was made, and "Back up
 * this library" answers with where the backup is kept.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { tempContext } from './helpers';
import { createApp } from '../server/src/app';
import { backupWhen, backupWhy, restoreQuestion, sizeText } from '../shared/backups';

describe('a backup, in the GM’s words', () => {
  it('says why it was made, from its file name', () => {
    expect(backupWhy('worldkeeper-2026-12-06T11-06-53-832Z-manual.wkbackup.zip')).toBe('Made by you');
    expect(backupWhy('worldkeeper-2026-12-06T11-06-53-832Z-daily.wkbackup.zip')).toBe('Made automatically, once a day');
    expect(backupWhy('worldkeeper-2026-12-06T11-06-53-832Z-pre-restore.wkbackup.zip')).toBe('Made before a backup was restored');
    expect(backupWhy('worldkeeper-2026-12-06T11-06-53-832Z-large.wkbackup.zip')).toBe('Made automatically');
  });
  it('gives its size in megabytes, or kilobytes when small', () => {
    expect(sizeText(5.6 * 1024 * 1024)).toBe('5.6 MB');
    expect(sizeText(820 * 1024)).toBe('820 KB');
    expect(sizeText(10)).toBe('1 KB');
  });
  it('gives when it was made on the GM’s clock, with no file name in it', () => {
    const when = backupWhen('2026-12-06T11:06:53.832Z', 'en-GB');
    expect(when).toMatch(/2026/);
    expect(when).toMatch(/December/);
    expect(when).not.toMatch(/Z|wkbackup/);
    expect(backupWhen('not a date')).toBe('not a date');
  });
  it('asks before a restore with when and why, what is undone and that the library now is kept (trouble-13)', () => {
    const q = restoreQuestion({ file: 'worldkeeper-2026-12-07T22-22-12-743Z-pre-replace.wkbackup.zip', created_at: '2026-12-07T22:22:12.743Z' }, 'en-GB');
    expect(q.title).toMatch(/^Go back to the backup from .*2026.*\?$/);
    expect(q.body).toMatch(/^It was made before a find-and-replace\. Everything changed since then, in every campaign, will be undone\./);
    expect(q.body).toMatch(/backed up first/);
    expect(`${q.title} ${q.body}`).not.toMatch(/wkbackup|Z\b/);
    // A file from the computer: no date, the same warning.
    expect(restoreQuestion().body).toMatch(/Everything changed since the file was made, in every campaign, will be undone/);
  });
});

describe('Back up this library', () => {
  it('answers with the backup and the folder it is kept in', async () => {
    const ctx = tempContext();
    const gm = createApp(ctx);
    const made = (await request(gm).post('/api/backups').send({ reason: 'manual' }).expect(200)).body as { file: string; size: number; folder: string };
    expect(made.folder).toBe(ctx.paths.backupsDir);
    expect(fs.existsSync(path.join(made.folder, made.file))).toBe(true);
    expect(made.size).toBeGreaterThan(0);
    const list = (await request(gm).get('/api/backups').expect(200)).body as { file: string }[];
    expect(list.map((b) => b.file)).toContain(made.file);
  });
});
