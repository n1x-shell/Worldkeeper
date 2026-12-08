import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { tempContext } from './helpers.js';
import { createBackup, listBackups } from '../server/src/backup/backup.js';

describe('keeping backups made before updates', () => {
  it('a backup made before a worldbook update is not pushed out by backups made before app updates', () => {
    const ctx = tempContext();
    fs.mkdirSync(ctx.paths.backupsDir, { recursive: true });
    const put = (n: number, reason: string) => fs.writeFileSync(path.join(ctx.paths.backupsDir, `worldkeeper-2020-01-01T00-00-${String(n).padStart(2, '0')}-000Z-${reason}.wkbackup.zip`), 'x');
    put(0, 'pre-update-worldkeeper');
    for (let i = 1; i <= 8; i++) put(i, `pre-update-step-${i}`);
    createBackup(ctx.db, ctx.paths, 'pre-update-step-99', { uploads: false });
    const files = listBackups(ctx.paths).map((b) => b.file);
    expect(files.some((f) => f.endsWith('-pre-update-worldkeeper.wkbackup.zip'))).toBe(true);
    expect(files.filter((f) => /-pre-update-step-/.test(f))).toHaveLength(8);
    expect(files.some((f) => f.endsWith('-pre-update-step-1.wkbackup.zip'))).toBe(false);
  });
});
