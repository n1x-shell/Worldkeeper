/**
 * Writing a file so that power lost, or the app stopped, in the middle never leaves it half-written (1.1.36, release
 * plan step 4). The new content goes into a temporary file beside the real one, is flushed to the disk, and only then
 * takes the real one's name: whoever reads the file afterwards finds either all of the old content or all of the new.
 *
 * On Windows a rename can be refused for a moment while something else (a virus scanner, the search indexer, the
 * table server reading the same file) has the file open: it is tried again a few times before giving up.
 */
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

const BUSY = new Set(['EPERM', 'EACCES', 'EBUSY']);

/** Wait a moment without giving the event loop away (writes are synchronous throughout the app). */
function pause(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function renameRetrying(from: string, to: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      fs.renameSync(from, to);
      return;
    } catch (e) {
      if (attempt >= 8 || !BUSY.has((e as NodeJS.ErrnoException).code ?? '')) throw e;
      pause(25 * (attempt + 1));
    }
  }
}

/** Make the rename itself survive power loss (POSIX only: Windows can't open a folder this way, and needn't). */
function syncFolder(dir: string) {
  if (process.platform === 'win32') return;
  let fd: number | null = null;
  try {
    fd = fs.openSync(dir, 'r');
    fs.fsyncSync(fd);
  } catch {
    /* some file systems don't allow it: the file itself is already on the disk */
  } finally {
    if (fd !== null) fs.closeSync(fd);
  }
}

/** The temporary file a write goes through: beside the real one (a rename can't cross disks), and never a picture's name. */
export const tempNameFor = (file: string) => path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}-${randomBytes(4).toString('hex')}.writing`);

/** Is this one of the temporary files a write was stopped in the middle of? */
export const isUnfinishedWrite = (name: string) => /^\..+\.\d+-[0-9a-f]{8}\.writing$/.test(name);

/** Write `data` to `file` whole or not at all. `mode` as fs.writeFileSync's. */
export function writeFileSafely(file: string, data: string | Uint8Array, o: { mode?: number } = {}) {
  const tmp = tempNameFor(file);
  let fd: number | null = null;
  try {
    fd = fs.openSync(tmp, 'w', o.mode ?? 0o666);
    const buf = typeof data === 'string' ? Buffer.from(data, 'utf8') : data;
    let at = 0;
    while (at < buf.length) at += fs.writeSync(fd, buf, at, buf.length - at);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = null;
    renameRetrying(tmp, file);
  } catch (e) {
    if (fd !== null) fs.closeSync(fd);
    fs.rmSync(tmp, { force: true });
    throw e;
  }
  syncFolder(path.dirname(file));
}

/** Copy `from` to `to` whole or not at all (a database brought back from a backup, a worldbook's picture). */
export function copyFileSafely(from: string, to: string) {
  const tmp = tempNameFor(to);
  try {
    fs.copyFileSync(from, tmp);
    const fd = fs.openSync(tmp, 'r+');
    try {
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    renameRetrying(tmp, to);
  } catch (e) {
    fs.rmSync(tmp, { force: true });
    throw e;
  }
  syncFolder(path.dirname(to));
}

/** Clear away what writes stopped in the middle left behind in a folder (at start; never the real files). */
export function clearUnfinishedWrites(dir: string): number {
  let n = 0;
  try {
    for (const f of fs.readdirSync(dir)) if (isUnfinishedWrite(f)) (fs.rmSync(path.join(dir, f), { force: true }), n++);
  } catch {
    /* no such folder yet */
  }
  return n;
}
