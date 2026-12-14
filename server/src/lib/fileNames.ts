/**
 * Names for the files the app puts in a ZIP for the GM to open on any computer (1.1.36, release plan step 4). Windows
 * refuses some names (`CON`, `aux.md`, a name ending in a dot, one with `:` or `?` in it), and Windows and macOS treat
 * `Kit.md` and `kit.md` as one file, so unpacking such a ZIP there loses one of them.
 */

/** Names Windows keeps for devices, with or without an ending. */
const RESERVED = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])$/i;

/** One part of a path that every system accepts: no `<>:"/\|?*` or control characters, no trailing dot or space, no device name. */
export function portableName(name: string, fallback = 'entry'): string {
  let plain = '';
  for (let i = 0; i < name.length; i++) plain += name.charCodeAt(i) < 32 ? '_' : name[i];
  let s = plain
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/[. ]+$/, '')
    .trim()
    .slice(0, 120)
    .replace(/[. ]+$/, '');
  if (!s || /^\.+$/.test(s)) s = fallback;
  const stem = s.split('.')[0];
  if (RESERVED.test(stem)) s = `${stem}_${s.slice(stem.length)}`;
  return s;
}

/**
 * Hands out names that are unique whatever the case: the second `Kit.md` (or `kit.md`) becomes `Kit (2).md`.
 * `name(stem, ending)` with the ending including its dot.
 */
export function uniqueNames() {
  const used = new Set<string>();
  return (stem: string, ending = '') => {
    const base = portableName(stem);
    let candidate = `${base}${ending}`;
    for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = `${base} (${n})${ending}`;
    used.add(candidate.toLowerCase());
    return candidate;
  };
}
