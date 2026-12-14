import fs from 'node:fs';
import { writeFileSafely } from '../lib/safeWrite.js';
import path from 'node:path';
import type { Paths } from '../config.js';

/**
 * Local secrets (e.g. the GitHub token for publishing the player handbook).
 * Kept in `<data folder>/shared/secrets.json` with owner-only permissions: NOT in the database, so never in
 * backups, exports or any API response. Shared by every library in the data folder.
 */
const file = (paths: Paths) => path.join(paths.sharedDir, 'secrets.json');

function readAll(paths: Paths): Record<string, string> {
  try {
    return JSON.parse(fs.readFileSync(file(paths), 'utf8')) as Record<string, string>;
  } catch {
    return {};
  }
}

export function getSecret(paths: Paths, key: string): string | null {
  return readAll(paths)[key] ?? null;
}

export function setSecret(paths: Paths, key: string, value: string | null) {
  const all = readAll(paths);
  if (value) all[key] = value;
  else delete all[key];
  writeFileSafely(file(paths), JSON.stringify(all), { mode: 0o600 });
  try {
    fs.chmodSync(file(paths), 0o600);
  } catch {
    /* not supported on every filesystem */
  }
}
