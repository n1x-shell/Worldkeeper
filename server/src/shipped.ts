/**
 * Only this version's files (1.1.13).
 *
 * Where the app is installed, five folders beside each other hold what it ships: server/, client/, player-site/,
 * additions/ and packs/. On macOS, and for a Linux AppImage, an update replaces the app whole. On Windows it does not:
 * "Update and restart" (and the installer run over an older version without removing that first) writes the new files
 * over the old and takes nothing away, so a file a newer version no longer ships stays where it was. Most are never
 * read again. Some are:
 *
 * - "Publish for Players" published every file in the handbook's folder, and named each in the list a player's device
 *   keeps for reading offline: every update added about a megabyte of scripts no page uses;
 * - the database's driver loads a copy built on the spot before the one that ships: one left by a version from before
 *   0.6.5 stops the library from opening;
 * - worldbooks are found by folder: one a later version renamed or dropped would still be offered.
 *
 * So the desktop build writes a list of what it ships (scripts/shipped-list.mjs → server/shipped.json), and:
 *
 * - when the app starts, files in those five folders that the list does not name are removed (`removeLeftOvers`),
 *   before the library is opened;
 * - publishing the handbook takes only files the list names (`handbookShips`), which holds where the app's folder
 *   can't be written to and the old files therefore stay.
 *
 * Nothing is removed unless the list is this version's and every file it names is there: then the folder is known to
 * be this version's, and whatever else is in it is no part of the app. The app's folder is not a place for a GM's own
 * files (a worldbook a GM adds is kept in the data folder), and on the other systems an update replaces it whole
 * already. Run from source there is no list, and nothing here does anything.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_VERSION } from '../../shared/version.js';

/** The list's file, in the server's folder. */
export const SHIPPED_LIST = 'shipped.json';
/** The folders the app ships, beside each other where it is installed. */
export const SHIPPED_ROOTS = ['server', 'client', 'player-site', 'additions', 'packs'] as const;

interface ShippedList {
  version: string;
  /** Each file as `folder/path/inside/it`, with forward slashes. */
  files: string[];
}

export interface LeftOvers {
  /** How many files this version ships. */
  listed: number;
  /** Files of a past version removed now, and their size. */
  removed: number;
  bytes: number;
  /** Files of a past version that could not be removed (the app's folder can't be written to), and why the first couldn't. */
  kept: number;
  reason?: string;
  /** Files this version ships that are not there. With any, nothing is removed. */
  missing: string[];
  /** Set when the list is another version's: then nothing is looked for. */
  listFor?: string;
}

/** One spelling for a path, whatever the system makes of capitals and accents: a file is never mistaken for another's leftover. */
const key = (rel: string) => rel.split(path.sep).join('/').normalize('NFC').toLowerCase();

/** The folder of the running server: in the built app, the one that holds its single file and the list. */
const ownDir = () => path.dirname(fileURLToPath(import.meta.url));

const inRoot = (f: unknown): f is string => {
  if (typeof f !== 'string' || f.includes('\\')) return false;
  const parts = f.split('/');
  return parts.length > 1 && (SHIPPED_ROOTS as readonly string[]).includes(parts[0]) && !parts.some((p) => p === '' || p === '.' || p === '..');
};

/** The list beside the server, or null: not there (run from source), unreadable, or not a list of these folders. */
export function readShipped(serverDir = ownDir()): ShippedList | null {
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(path.join(serverDir, SHIPPED_LIST), 'utf8'));
  } catch {
    return null;
  }
  const l = raw as Partial<ShippedList> | null;
  if (!l || typeof l.version !== 'string' || !Array.isArray(l.files) || !l.files.every(inRoot)) return null;
  // A list of the app names the app: its server and its front page.
  const names = new Set(l.files.map(key));
  if (!names.has('server/index.mjs') || !names.has('client/index.html')) return null;
  return { version: l.version, files: l.files };
}

/** Every plain file in the five folders. A link is neither followed nor counted: it is not the app's to touch. */
function filesIn(base: string): { rel: string; full: string }[] {
  const out: { rel: string; full: string }[] = [];
  const visit = (dir: string, rel: string) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.isDirectory()) visit(path.join(dir, e.name), `${rel}/${e.name}`);
      else if (e.isFile()) out.push({ rel: `${rel}/${e.name}`, full: path.join(dir, e.name) });
    }
  };
  for (const root of SHIPPED_ROOTS) visit(path.join(base, root), root);
  return out;
}

let last: LeftOvers | null = null;
/** What the start found (for a bug report), or null where there is no list. */
export const leftOvers = () => last;

/**
 * Remove what a past version left in the app's folders. Null where there is no list. It never throws: an app that
 * can't tidy its folder still starts.
 */
export function removeLeftOvers(serverDir = ownDir(), version = APP_VERSION): LeftOvers | null {
  last = null;
  const list = readShipped(serverDir);
  if (!list) return null;
  const result: LeftOvers = { listed: list.files.length, removed: 0, bytes: 0, kept: 0, missing: [] };
  last = result;
  if (list.version !== version) {
    result.listFor = list.version;
    return result;
  }
  const base = path.dirname(path.resolve(serverDir));
  const wanted = new Set(list.files.map(key));
  // The list itself, whether or not it names itself.
  wanted.add(key(`server/${SHIPPED_LIST}`));
  const found = filesIn(base);
  const there = new Set(found.map((f) => key(f.rel)));
  result.missing = list.files.filter((f) => !there.has(key(f)));
  if (result.missing.length) return result;

  const emptied = new Set<string>();
  for (const f of found) {
    if (wanted.has(key(f.rel))) continue;
    try {
      const bytes = fs.statSync(f.full).size;
      fs.rmSync(f.full);
      result.removed++;
      result.bytes += bytes;
      emptied.add(path.dirname(f.full));
    } catch (e) {
      result.kept++;
      result.reason ??= (e as { code?: string }).code ?? 'unknown';
    }
  }
  // Folders left with nothing in them go too, up to (never including) the five folders themselves.
  const roots = new Set(SHIPPED_ROOTS.map((r) => path.join(base, r)));
  for (const start of emptied) {
    for (let dir = start; !roots.has(dir) && dir.startsWith(base + path.sep); dir = path.dirname(dir)) {
      try {
        fs.rmdirSync(dir);
      } catch {
        break;
      }
    }
  }
  return result;
}

const mb = (bytes: number) => (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} kB`);
const files = (n: number) => `${n} file${n === 1 ? '' : 's'}`;

/** What was found, in a line for the log and for a bug report. Null where there is no list. */
export function leftOversLine(r: LeftOvers | null = last): string | null {
  if (!r) return null;
  if (r.listFor) return `the app’s own files: the list is for version ${r.listFor}, so nothing a past version left was looked for`;
  if (r.missing.length) return `the app’s own files: ${r.missing.length} of ${r.listed} are missing (the first: ${r.missing[0]}); installing the app again puts them back`;
  const tidy = [
    r.removed ? `${files(r.removed)} a past version left ${r.removed === 1 ? 'was' : 'were'} removed (${mb(r.bytes)})` : null,
    r.kept ? `${files(r.kept)} a past version left could not be removed (${r.reason}); nothing uses them` : null,
  ].filter(Boolean);
  return `the app’s own files: ${r.listed}, ${tidy.length ? `and ${tidy.join(', and ')}` : 'as shipped'}`;
}

/**
 * Which files in the handbook's folder this version ships: a test for a path inside that folder. Null where the
 * folder has no list beside it (run from source: the build empties the folder each time), so every file is taken.
 */
export function handbookShips(siteDir: string, version = APP_VERSION): ((rel: string) => boolean) | null {
  const dir = path.resolve(siteDir);
  if (path.basename(dir) !== 'player-site') return null;
  const list = readShipped(path.join(path.dirname(dir), 'server'));
  if (!list || list.version !== version) return null;
  const names = new Set(list.files.filter((f) => f.startsWith('player-site/')).map((f) => key(f.slice('player-site/'.length))));
  return names.size ? (rel) => names.has(key(rel)) : null;
}
