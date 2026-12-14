/**
 * The comparison of an earlier version of a record with the record now (History, "View"). Line by line; and inside a
 * paragraph changed in a few words, only those words are marked (1.1.33; UX review trouble-15), so the GM does not
 * have to read the whole paragraph twice to find one added phrase. Pure, for the page and the tests.
 */

/** A piece of a changed line: `changed` is only in this side. */
export interface DiffPart {
  s: string;
  changed: boolean;
}
/** A line: '=' in both, '-' only in the earlier version, '+' only now. `parts`: its words, when it is paired with a line on the other side. */
export interface DiffLine {
  t: '=' | '-' | '+';
  s: string;
  parts?: DiffPart[];
}

/** The longest common subsequence of two lists, as the steps from one to the other. */
function steps<T>(a: T[], b: T[]): { t: '=' | '-' | '+'; v: T }[] {
  const dp = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: { t: '=' | '-' | '+'; v: T }[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) (out.push({ t: '=', v: a[i] }), i++, j++);
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ t: '-', v: a[i++] });
    else out.push({ t: '+', v: b[j++] });
  }
  while (i < a.length) out.push({ t: '-', v: a[i++] });
  while (j < b.length) out.push({ t: '+', v: b[j++] });
  return out;
}

/** Two versions of one line, word by word: what each side has that the other has not. */
export function wordDiff(before: string, after: string): { before: DiffPart[]; after: DiffPart[] } {
  const words = (s: string) => s.split(/(\s+)/).filter((w) => w !== '');
  const a = words(before);
  const b = words(after);
  const out = { before: [] as DiffPart[], after: [] as DiffPart[] };
  if (a.length * b.length > 250_000) return { before: [{ s: before, changed: true }], after: [{ s: after, changed: true }] };
  // Joined into runs, so a changed phrase is one mark.
  const push = (side: DiffPart[], s: string, changed: boolean) => {
    const last = side[side.length - 1];
    if (last && last.changed === changed) last.s += s;
    else side.push({ s, changed });
  };
  for (const st of steps(a, b)) {
    if (st.t !== '+') push(out.before, st.v, st.t === '-' && !/^\s+$/.test(st.v));
    if (st.t !== '-') push(out.after, st.v, st.t === '+' && !/^\s+$/.test(st.v));
  }
  // A space between two changed words is part of the change: "old duke" is one mark, not two.
  const joined = (side: DiffPart[]) =>
    side.reduce<DiffPart[]>((acc, p, i) => {
      const last = acc[acc.length - 1];
      if (last?.changed && (p.changed || (/^\s+$/.test(p.s) && side[i + 1]?.changed))) last.s += p.s;
      else acc.push({ ...p });
      return acc;
    }, []);
  return { before: joined(out.before), after: joined(out.after) };
}

/** The share of a line's words both sides keep: below a third, the line was rewritten, not changed in a few words. */
const kept = (parts: DiffPart[]) => {
  const all = parts.reduce((n, p) => n + p.s.length, 0);
  return all ? parts.filter((p) => !p.changed).reduce((n, p) => n + p.s.length, 0) / all : 0;
};

/** Line by line, with the words marked inside a line changed in a few words. */
export function lineDiff(before: string, after: string): DiffLine[] {
  const a = before.split('\n');
  const b = after.split('\n');
  if (a.length * b.length > 4_000_000) return [{ t: '=', s: 'Text too large to compare.' }];
  const lines: DiffLine[] = steps(a, b).map((st) => ({ t: st.t, s: st.v }));
  // A run of lines taken out followed by a run put in: the first of each paired, the second of each paired...
  for (let i = 0; i < lines.length; ) {
    if (lines[i].t !== '-') {
      i++;
      continue;
    }
    let j = i;
    while (j < lines.length && lines[j].t === '-') j++;
    let k = j;
    while (k < lines.length && lines[k].t === '+') k++;
    for (let p = 0; p < Math.min(j - i, k - j); p++) {
      const w = wordDiff(lines[i + p].s, lines[j + p].s);
      if (kept(w.before) < 1 / 3 && kept(w.after) < 1 / 3) continue;
      lines[i + p].parts = w.before;
      lines[j + p].parts = w.after;
    }
    i = k;
  }
  return lines;
}
