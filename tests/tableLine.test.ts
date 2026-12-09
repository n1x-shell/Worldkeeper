/**
 * A player's phone knows when the table can't be reached (1.1.17, trouble-8): the live connection says when it drops
 * (the GM closed the table, or the wifi went) and when it's back, and a save or roll that never got there says so in
 * plain words instead of "Failed to fetch".
 */
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The phone's modules are written for the browser (window, document, EventSource): loaded by path, so the server's
// type check (which has no browser types) doesn't read them; the shapes used here are written out instead.
interface Changes {
  onServerChange(url: string, l: () => void): () => void;
  onServerLine(url: string, l: (up: boolean) => void): () => void;
  lineFailed(url: string): void;
  RETRY_MS: number;
}
interface Source {
  makeApiSource(api: string): {
    saveMyPage?(code: string, patch: unknown): Promise<unknown>;
    rollMine?(code: string, ask: { label: string; expression: string; mode: 'normal' | 'adv' | 'dis' }): Promise<unknown>;
  };
  LostTable: new (what: string) => Error;
}
const load = <T>(file: string) => import(path.resolve(import.meta.dirname, '../client/src/player', file)) as Promise<T>;

class FakeSource {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 2;
  static made: FakeSource[] = [];
  readyState = FakeSource.CONNECTING;
  closed = false;
  private on = new Map<string, (() => void)[]>();
  constructor(public url: string) {
    FakeSource.made.push(this);
  }
  addEventListener(type: string, f: () => void) {
    this.on.set(type, [...(this.on.get(type) ?? []), f]);
  }
  close() {
    this.closed = true;
    this.readyState = FakeSource.CLOSED;
  }
  fire(type: string, state?: number) {
    if (state !== undefined) this.readyState = state;
    for (const f of this.on.get(type) ?? []) f();
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  FakeSource.made = [];
  vi.stubGlobal('EventSource', FakeSource);
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('document', { hidden: false, addEventListener: () => undefined });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the live connection to the table', () => {
  it('says when it drops and when it is back, and looks again at what changed meanwhile', async () => {
    const { onServerChange, onServerLine } = await load<Changes>('changes.ts');
    const seen: boolean[] = [];
    let looks = 0;
    const stopChange = onServerChange('/api/player/events', () => looks++);
    const stopLine = onServerLine('/api/player/events', (up) => seen.push(up));
    expect(FakeSource.made).toHaveLength(1); // one connection, shared
    const s = FakeSource.made[0];
    s.fire('open', FakeSource.OPEN);
    expect(seen).toEqual([true]);
    // The GM closes the table: the browser tries again by itself (CONNECTING).
    s.fire('error', FakeSource.CONNECTING);
    expect(seen).toEqual([true, false]);
    vi.advanceTimersByTime(200);
    expect(looks).toBe(0);
    s.fire('open', FakeSource.OPEN);
    expect(seen).toEqual([true, false, true]);
    vi.advanceTimersByTime(200);
    expect(looks).toBe(1);
    stopLine();
    stopChange();
    expect(s.closed).toBe(true);
  });

  it('tries again itself when the browser has given up on the connection', async () => {
    const { onServerLine, RETRY_MS } = await load<Changes>('changes.ts');
    const seen: boolean[] = [];
    onServerLine('/api/player/events', (up) => seen.push(up));
    FakeSource.made[0].fire('error', FakeSource.CLOSED);
    expect(seen).toEqual([false]);
    vi.advanceTimersByTime(RETRY_MS + 10);
    expect(FakeSource.made).toHaveLength(2);
    FakeSource.made[1].fire('open', FakeSource.OPEN);
    expect(seen).toEqual([false, true]);
  });

  it('a save that did not get there takes the line as down and tries it afresh', async () => {
    const { onServerLine, lineFailed } = await load<Changes>('changes.ts');
    const seen: boolean[] = [];
    onServerLine('/api/player/events', (up) => seen.push(up));
    FakeSource.made[0].fire('open', FakeSource.OPEN);
    lineFailed('/api/player/events');
    expect(seen).toEqual([true, false]);
    expect(FakeSource.made[0].closed).toBe(true);
    expect(FakeSource.made).toHaveLength(2);
    FakeSource.made[1].fire('open', FakeSource.OPEN);
    expect(seen).toEqual([true, false, true]);
  });
});

describe("a phone's save or roll that never reached the table", () => {
  it('fails with a plain LostTable error, not "Failed to fetch"', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    );
    const { makeApiSource, LostTable } = await load<Source>('source.ts');
    const src = makeApiSource('/api/player');
    const save = src.saveMyPage!('ABCD2345', { notes: 'x' });
    await expect(save).rejects.toBeInstanceOf(LostTable);
    await expect(save).rejects.toThrow("Not saved: can't reach the table.");
    await expect(src.rollMine!('ABCD2345', { label: 'Stealth', expression: '1d20+3', mode: 'normal' })).rejects.toThrow("Couldn't roll: can't reach the table.");
  });

  it('a refusal from the server is still told as the server said it', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ error: 'No such character' }), { status: 404 }))),
    );
    const { makeApiSource, LostTable } = await load<Source>('source.ts');
    const save = makeApiSource('/api/player').saveMyPage!('ABCD2345', { notes: 'x' });
    await expect(save).rejects.toThrow('No such character');
    await expect(save).rejects.not.toBeInstanceOf(LostTable);
  });
});
