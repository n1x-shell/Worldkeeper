/**
 * "Something changed" from the server (v0.9.7): one open connection for each address, shared by everything on the
 * page that listens. Listeners are told at once (a few changes close together count as one), when the page comes back
 * into view, and now and then anyway in case the connection was lost without a word. A hidden page lets its
 * connection go, so tabs left open in the background don't hold one.
 *
 * The same connection says whether the table can be reached (1.1.17, trouble-8): it drops when the GM closes the table
 * or the wifi goes, and comes back when it can. A player's phone shows that, instead of looking live when it isn't.
 */
type Listener = () => void;
type LineListener = (up: boolean) => void;

interface Line {
  listeners: Set<Listener>;
  lineListeners: Set<LineListener>;
  source: EventSource | null;
  soon: number | undefined;
  every: number | undefined;
  retry: number | undefined;
  /** Whether the connection is up: null until it has opened or failed once. */
  up: boolean | null;
}
const lines = new Map<string, Line>();

/** How long between looks when nothing has been heard (the connection may have gone quiet). */
const ANYWAY_MS = 30000;
/** How long before trying again when the browser has given up on the connection by itself. */
export const RETRY_MS = 3000;

function tell(line: Line) {
  window.clearTimeout(line.soon);
  line.soon = window.setTimeout(() => {
    for (const l of line.listeners) l();
  }, 150);
}

function setUp(line: Line, up: boolean) {
  if (line.up === up) return;
  const was = line.up;
  line.up = up;
  for (const l of line.lineListeners) l(up);
  // Back after a drop: whatever changed meanwhile is looked at now.
  if (up && was === false) tell(line);
}

function connect(url: string, line: Line) {
  if (line.source || document.hidden || typeof EventSource === 'undefined') return;
  const s = new EventSource(url);
  s.addEventListener('change', () => tell(line));
  s.addEventListener('open', () => setUp(line, true));
  s.addEventListener('error', () => {
    if (s.readyState === EventSource.OPEN) return;
    setUp(line, false);
    // The browser tries again by itself while it is CONNECTING; once CLOSED it has given up, so this tries again.
    if (s.readyState === EventSource.CLOSED && line.source === s) {
      line.source = null;
      window.clearTimeout(line.retry);
      line.retry = window.setTimeout(() => connect(url, line), RETRY_MS);
    }
  });
  line.source = s;
}

function disconnect(line: Line) {
  window.clearTimeout(line.retry);
  line.source?.close();
  line.source = null;
}

let watching = false;
function watchVisibility() {
  if (watching) return;
  watching = true;
  document.addEventListener('visibilitychange', () => {
    for (const [url, line] of lines) {
      if (document.hidden) disconnect(line);
      else {
        connect(url, line);
        tell(line); // what happened while the page was away
      }
    }
  });
}

function lineFor(url: string): Line {
  watchVisibility();
  let line = lines.get(url);
  if (!line) lines.set(url, (line = { listeners: new Set(), lineListeners: new Set(), source: null, soon: undefined, every: undefined, retry: undefined, up: null }));
  return line;
}

function release(url: string, l: Line) {
  if (l.listeners.size || l.lineListeners.size) return;
  disconnect(l);
  window.clearInterval(l.every);
  window.clearTimeout(l.soon);
  lines.delete(url);
}

/** Call `listener` whenever the server at `url` says something changed. Returns how to stop. */
export function onServerChange(url: string, listener: Listener): () => void {
  const l = lineFor(url);
  l.listeners.add(listener);
  connect(url, l);
  l.every ??= window.setInterval(() => !document.hidden && tell(l), ANYWAY_MS);
  return () => {
    l.listeners.delete(listener);
    release(url, l);
  };
}

/** Call `listener` with true or false whenever the connection to `url` comes up or drops. Returns how to stop. */
export function onServerLine(url: string, listener: LineListener): () => void {
  const l = lineFor(url);
  l.lineListeners.add(listener);
  connect(url, l);
  if (l.up !== null) listener(l.up);
  return () => {
    l.lineListeners.delete(listener);
    release(url, l);
  };
}

/**
 * Something sent to the server didn't get there (a save, a roll): the line is taken as down and tried afresh at once,
 * so a connection that went quiet without a word is noticed. It shows as up again as soon as it opens.
 */
export function lineFailed(url: string) {
  const l = lines.get(url);
  if (!l) return;
  setUp(l, false);
  disconnect(l);
  connect(url, l);
}
