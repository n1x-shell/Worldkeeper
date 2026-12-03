/**
 * The list of what the desktop app ships (1.1.13): every file in the five folders the app is made of, written into the
 * server's folder as shipped.json by scripts/desktop-prepare.mjs. The app reads it where it is installed
 * (server/src/shipped.ts): files in those folders that the list does not name were left by a past version, and are
 * removed when the app starts; publishing the handbook takes only files it names.
 *
 * The list must be complete: a file it leaves out would be removed from the installed app. So the build stops on
 * anything it cannot describe (a link), and checks, after the bundled server has run once, that the folders still
 * hold exactly what the list says.
 */
import fs from 'node:fs';
import path from 'node:path';

export const SHIPPED_LIST = 'shipped.json';
export const SHIPPED_ROOTS = ['server', 'client', 'player-site', 'additions', 'packs'];
/** By code point: the same order on every system. */
const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Every file in the five folders under `out`, as `folder/path` with forward slashes, sorted. It stops on a link. */
export function shippedFiles(out) {
  const files = [];
  const visit = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = `${rel}/${e.name}`;
      if (e.isDirectory()) visit(path.join(dir, e.name), r);
      else if (e.isFile()) files.push(r);
      else throw new Error(`${r} is not a plain file (a link?): the list of what ships cannot describe it`);
    }
  };
  for (const root of SHIPPED_ROOTS) {
    if (!fs.existsSync(path.join(out, root))) throw new Error(`The app's folder ${root}/ is not in ${out}`);
    visit(path.join(out, root), root);
  }
  return files.sort(byName);
}

/** Write the list (which names itself). Returns how many files it names. */
export function writeShipped(out, version) {
  const self = `server/${SHIPPED_LIST}`;
  const files = [...new Set([...shippedFiles(out), self])].sort(byName);
  fs.writeFileSync(path.join(out, 'server', SHIPPED_LIST), JSON.stringify({ version, files }));
  return files.length;
}

/** What differs between the list and the folders: [] when they hold exactly what the list says. */
export function shippedDrift(out) {
  const listed = new Set(JSON.parse(fs.readFileSync(path.join(out, 'server', SHIPPED_LIST), 'utf8')).files);
  const there = new Set(shippedFiles(out));
  return [...[...listed].filter((f) => !there.has(f)).map((f) => `gone: ${f}`), ...[...there].filter((f) => !listed.has(f)).map((f) => `not listed: ${f}`)];
}
