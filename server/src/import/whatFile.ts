/**
 * Which door a file belongs at (UX review library-2). A file from outside can go in through several pages: Add and
 * Share (records, notes, a shared campaign or world), Worldbooks, Backups, Libraries and Settings → Rules packs. Each
 * upload route looks at what a file holds before refusing it, and a file given to the wrong page is answered with what
 * it is and where it goes, in the app's words (never the names of the files inside it).
 */
import AdmZip from 'adm-zip';
import { entryBytes, MB } from '../lib/zip.js';
import { badRequest } from '../lib/errors.js';

export type FileKind =
  /** A backup of one library (Backups → Back up now): worldkeeper.db and manifest.json. */
  | 'backup'
  /** "Back up everything" (Libraries): every library in one file. */
  | 'everything'
  /** A .worldbook (Worldbooks → Share as a worldbook). */
  | 'worldbook'
  /** A whole world from Add and Share → Share → Full world ZIP. */
  | 'world'
  /** The JSON export of a whole library (Add and Share → Share → JSON data export). */
  | 'world-json'
  /** One campaign (Add and Share → Share → One campaign). */
  | 'campaign'
  /** A rules pack for the GM's books (Settings → Rules packs). */
  | 'rules'
  /** The GM's copy of the 5etools data. */
  | '5etools'
  /** A ZIP of Markdown files: records, or someone's notes. */
  | 'markdown'
  | 'unknown';

/** What a file most likely is, from what it holds. Never throws. */
export function whatFile(buf: Buffer): FileKind {
  if (buf.subarray(0, 2).toString('latin1') !== 'PK') {
    try {
      const data = JSON.parse(buf.toString('utf8')) as { app?: string; tables?: unknown };
      if (data?.app === 'worldkeeper-campaign') return 'campaign';
      if (data?.app === 'worldkeeper' && data.tables && typeof data.tables === 'object') return 'world-json';
    } catch {
      /* not JSON */
    }
    return 'unknown';
  }
  let names: string[];
  let zip: AdmZip;
  try {
    zip = new AdmZip(buf);
    names = zip
      .getEntries()
      .filter((e) => !e.isDirectory && !/(^|\/)(__MACOSX|\.DS_Store)/.test(e.entryName))
      .map((e) => e.entryName);
  } catch {
    return 'unknown';
  }
  const has = (n: string) => names.includes(n);
  if (has('manifest.json')) {
    let app = '';
    try {
      app = String((JSON.parse(entryBytes(zip.getEntry('manifest.json')!, MB).toString('utf8')) as { app?: string }).app ?? '');
    } catch {
      /* unreadable manifest */
    }
    if (app === 'worldkeeper-installation') return 'everything';
    if (has('worldkeeper.db')) return 'backup';
  }
  // A worldbook or a rules pack, at the top or inside one folder.
  const near = (file: string) => names.some((n) => n === file || (n.endsWith(`/${file}`) && n.split('/').length === 2));
  if (near('pack.json')) return 'worldbook';
  if (near('pack.md')) return 'rules';
  if (names.some((n) => /(^|\/)data\/races\.json$/.test(n))) return '5etools';
  if (has('worldkeeper.json')) return 'world';
  if (names.some((n) => /\.md$/i.test(n))) return 'markdown';
  return 'unknown';
}

/** Where each kind of file goes: the words for it, and the page (a client route) that takes it. */
const DOORS: Record<Exclude<FileKind, 'unknown'>, { says: string; to: string; label: string }> = {
  backup: { says: 'This is a Worldkeeper backup. Restore it in Backups.', to: '/backups', label: 'Backups' },
  everything: { says: 'This is a “back up everything” file. Open it in Libraries, with Open everything from a file.', to: '/libraries', label: 'Libraries' },
  worldbook: { says: 'This is a worldbook. Add it in Worldbooks.', to: '/worldbooks', label: 'Worldbooks' },
  world: { says: 'This is a whole world shared from The Worldkeeper. Open it as a new library in Libraries, with Open a library from a file.', to: '/libraries', label: 'Libraries' },
  'world-json': {
    says: 'This is a whole library saved as data. It loads only into an empty library: start one in Libraries, then add it there in Add and Share.',
    to: '/libraries',
    label: 'Libraries',
  },
  campaign: { says: 'This is a campaign someone shared. Add it in Add and Share, under “A campaign or a whole world someone shared”.', to: '/import', label: 'Add and Share' },
  rules: { says: 'This is a rules pack for your books. Add it in Settings, Rules packs.', to: '/settings#rules', label: 'Settings, Rules packs' },
  '5etools': { says: 'This looks like a 5etools copy. Import it in Settings, Rules packs, with Import your books from 5etools.', to: '/settings#rules', label: 'Settings, Rules packs' },
  markdown: { says: 'This is a ZIP of Markdown files: records or notes. Add it in Add and Share.', to: '/import', label: 'Add and Share' },
};

/**
 * Refuse a file this page doesn't take when it is plainly something another page does, saying which. A file of a kind
 * in `takes`, or one that can't be told, is left for the route's own reading (and its own message).
 */
export function refuseWrongFile(buf: Buffer, takes: FileKind[]): void {
  const kind = whatFile(buf);
  if (kind === 'unknown' || takes.includes(kind)) return;
  const door = DOORS[kind];
  throw badRequest(door.says, { door: { to: door.to, label: door.label } });
}
