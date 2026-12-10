/**
 * The record page's small rules (1.1.23, UX review step 10): which tags are the GM's own (codex-15), which facts show
 * (codex-3, firstrun-16) and are saved (codex-10), and a creature's "Stat block" note read as the start of a real
 * stat block (homebrew-7).
 */
import { describe, expect, it } from 'vitest';
import { glanceFacts, ownTags, savedFields, statBlockFromNote, withOwnTags } from '../client/src/lib/recordPage';

describe('tags on a record', () => {
  const all = ['realm/oros', 'cat/settlement', 'status/canon', 'vis/gm', 'tutorial', 'visited', 'adv/main-quest'];
  it('shows only the GM’s own', () => {
    expect(ownTags(all)).toEqual(['visited', 'adv/main-quest']);
  });
  it('keeps the automatic ones when the GM changes theirs', () => {
    expect(withOwnTags(all, 'Visited,  haunted, , haunted')).toEqual(['realm/oros', 'cat/settlement', 'status/canon', 'vis/gm', 'tutorial', 'visited', 'haunted']);
    expect(withOwnTags(all, '')).toEqual(['realm/oros', 'cat/settlement', 'status/canon', 'vis/gm', 'tutorial']);
  });
});

describe('facts', () => {
  it('At a glance leaves out a fact with no value or no name', () => {
    expect(
      glanceFacts([
        ['Population', ''],
        ['Ruled by', '  '],
        ['', 'stray'],
        ['Danger', 'Low'],
      ]),
    ).toEqual([['Danger', 'Low']]);
  });
  it('the editor does not save a fact with no name', () => {
    expect(
      savedFields([
        ['', ''],
        ['Population', ''],
        [' ', 'x'],
      ]),
    ).toEqual([['Population', '']]);
  });
});

describe('a stat block from the note', () => {
  const books = ['Giant Frog', 'Giant', 'Guard', 'Guard Captain', 'Frog'];
  it('takes the longest book creature the note starts with, and the rest as the changes', () => {
    expect(statBlockFromNote('Giant Frog, but it spits acid', books)).toEqual({ base: 'Giant Frog', changes: 'It spits acid' });
    expect(statBlockFromNote('guard captain with a halberd', books)).toEqual({ base: 'Guard Captain', changes: 'With a halberd' });
    expect(statBlockFromNote('Guard (Radiant Squire)', books)).toEqual({ base: 'Guard', changes: 'Radiant Squire' });
    expect(statBlockFromNote('Guard', books)).toEqual({ base: 'Guard', changes: '' });
  });
  it('does not match part of a word', () => {
    expect(statBlockFromNote('Guardian of the gate', books)).toEqual({ base: '', changes: 'Guardian of the gate' });
  });
  it('with no match, the whole note is the changes', () => {
    expect(statBlockFromNote('  A swarm of ink-moths ', books)).toEqual({ base: '', changes: 'A swarm of ink-moths' });
  });
});
