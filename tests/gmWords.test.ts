/**
 * One name for the person running the game (1.1.34, UX review codex-17, layout-7, campaign-12, players-16, nav-17): the
 * app says "GM", never "DM" or "Dungeon Master", in what the GM and the players read. Code names (`DmScreen`, the
 * `/dm` address, `mode === 'dm'`) are not words anyone reads and are left alone; the book's title, the "Dungeon
 * Master's Guide", is a name and stays. The few stored values that still say DM are listed here, each with why.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIRS = ['client/src', 'server/src', 'shared'];
// "DM" or "DMs" as a word, or "Dungeon Master" that is not the book's title.
const DM_WORD = /\bDMs?\b|Dungeon Master(?!['’]s Guide|&apos;s Guide)/;
// Values kept as stored, read only with technical details on: a record's source line, and a timeline event's or a
// random table's source. Changing them would make old and new records differ for nothing anyone sees.
const ALLOWED = [/source_raw: 'DM entry \(The Worldkeeper\)'/, /source: 'DM' \}/, /String\(b\.source \?\? 'DM'\)/];

function files(dir: string): string[] {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((d) => {
    const rel = path.join(dir, d.name);
    if (d.isDirectory()) return files(rel);
    return /\.(ts|tsx)$/.test(d.name) ? [rel] : [];
  });
}

/** The code without its comments (line, block and JSX), keeping line numbers. */
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

describe('GM, never DM, in what people read', () => {
  it('finds no "DM" or "Dungeon Master" in the app’s words', () => {
    const found: string[] = [];
    for (const f of DIRS.flatMap(files)) {
      stripComments(fs.readFileSync(path.join(ROOT, f), 'utf8'))
        .split('\n')
        .forEach((line, i) => {
          if (DM_WORD.test(line) && !ALLOWED.some((a) => a.test(line))) found.push(`${f}:${i + 1}: ${line.trim().slice(0, 140)}`);
        });
    }
    expect(found).toEqual([]);
  });

  it('catches the words it is meant to catch', () => {
    expect(DM_WORD.test('<PageHeader title="DM Screen" />')).toBe(true);
    expect(DM_WORD.test("label: 'DM notes'")).toBe(true);
    expect(DM_WORD.test('Your Dungeon Master may not have revealed it yet.')).toBe(true);
    expect(DM_WORD.test('within the Dungeon Master&apos;s Guide (2024) XP budget')).toBe(false);
    expect(DM_WORD.test("Dungeon Master's Guide")).toBe(false);
    expect(DM_WORD.test("if (mode === 'dm') void nav('/dm');")).toBe(false);
    expect(DM_WORD.test('export function DmScreen() {')).toBe(false);
  });
});
