/**
 * Guessing codes on the table (1.1.36, release plan step 4). A campaign's handbook code and a character's code are
 * eight letters from 31: some 850 billion of each. Too many to find by trying, but only if trying is slow. So the
 * table counts wrong codes by where they come from: after a few dozen in ten minutes, that address is answered "wait"
 * for every code, right or wrong, until the ten minutes are up. A player who mistypes a code a few times never meets
 * this; a script trying every code gets a few dozen tries in ten minutes instead of thousands a second.
 *
 * Only the table counts (the GM's own app on this computer asks no codes of anyone). Kept in memory: a restart forgets.
 */
import type { Request, RequestHandler } from 'express';
import { HttpError } from '../lib/errors.js';

const WINDOW_MS = 10 * 60_000;
const MAX_MISSES = 30;
/** No more addresses than this are remembered at once (the oldest are forgotten first). */
const MAX_ADDRESSES = 5000;

const misses = new Map<string, { count: number; since: number }>();

const who = (req: Request) => req.socket.remoteAddress ?? 'unknown';

function current(key: string, now: number) {
  const m = misses.get(key);
  if (m && now - m.since > WINDOW_MS) {
    misses.delete(key);
    return undefined;
  }
  return m;
}

/** A wrong code from this request's address. */
export function noteWrongCode(req: Request, now = Date.now()) {
  const key = who(req);
  const m = current(key, now);
  if (m) m.count++;
  else {
    if (misses.size >= MAX_ADDRESSES) misses.delete(misses.keys().next().value!);
    misses.set(key, { count: 1, since: now });
  }
}

/** Whether this request's address has tried too many wrong codes lately. */
export function tooManyWrongCodes(req: Request, now = Date.now()): boolean {
  return (current(who(req), now)?.count ?? 0) >= MAX_MISSES;
}

/** Forget every address (a test, or the GM closing the table). */
export function forgetWrongCodes() {
  misses.clear();
}

/** Stands before every route that takes a code: an address that has guessed too often waits. */
export function refuseGuessers(): RequestHandler {
  return (req, _res, next) => {
    // As the router reads it: /C/… is /c/… to Express.
    if (!/^\/(c|me)\//i.test(req.path) || !tooManyWrongCodes(req)) return next();
    next(new HttpError(429, 'Too many wrong codes from this device. Wait ten minutes, then check the code with your GM.'));
  };
}
