/** History's comparison of an earlier version with the record now (1.1.33, UX review trouble-15). */
import { describe, expect, it } from 'vitest';
import { lineDiff, wordDiff } from '../client/src/lib/textDiff';

describe('comparing two versions of a record', () => {
  it('marks only the words that differ inside a changed paragraph', () => {
    const lines = lineDiff('# Coldwater\nA town on the lake, known for its eels.\nThe end.', '# Coldwater\nA quiet town on the lake, known for its smoked eels.\nThe end.');
    expect(lines.map((l) => l.t)).toEqual(['=', '-', '+', '=']);
    expect(lines[1].parts?.filter((p) => p.changed)).toEqual([]);
    expect(lines[2].parts?.filter((p) => p.changed).map((p) => p.s)).toEqual(['quiet', 'smoked']);
    // The words in both read as they are, spaces kept.
    expect(lines[2].parts?.map((p) => p.s).join('')).toBe('A quiet town on the lake, known for its smoked eels.');
  });

  it('joins a changed phrase into one mark, and shows a rewritten line whole', () => {
    const w = wordDiff('Ruled by the old duke.', 'Ruled by the council of five.');
    expect(w.before.filter((p) => p.changed).map((p) => p.s)).toEqual(['old duke.']);
    expect(w.after.filter((p) => p.changed).map((p) => p.s)).toEqual(['council of five.']);
    const rewritten = lineDiff('Nothing at all alike here.', 'Quite another sentence entirely, longer too.');
    expect(rewritten.every((l) => !l.parts)).toBe(true);
  });

  it('says lines only on one side as they are', () => {
    expect(lineDiff('One.', 'One.\nTwo.')).toEqual([
      { t: '=', s: 'One.' },
      { t: '+', s: 'Two.' },
    ]);
  });
});
