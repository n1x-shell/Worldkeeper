/** Feedback: loading, empty, error and save states. */
import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Check, CircleDashed, CloudOff, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SaveState } from '../../lib/api';
import { isScreenFileLoadError } from './loadError';

/** A grey placeholder bar while something loads. */
export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <span className={`skeleton block ${className}`} aria-hidden="true" />;
}

/** Loading: the label beside a spinner, over a few placeholder lines (or just the line, `inline`). */
export function Loading({ label = 'Loading…', inline, lines = 3 }: { label?: string; inline?: boolean; lines?: number }) {
  if (inline)
    return (
      <span className="inline-flex items-center gap-2 text-dim text-sm" role="status">
        <Loader2 className="animate-spin" size={14} /> {label}
      </span>
    );
  return (
    <div className="p-6 space-y-3" role="status" aria-busy="true">
      <div className="flex items-center gap-2 text-dim text-sm">
        <Loader2 className="animate-spin" size={16} /> {label}
      </div>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3 ${['w-full', 'w-11/12', 'w-3/4', 'w-5/6', 'w-2/3'][i % 5]}`} />
      ))}
    </div>
  );
}

/**
 * The page a refusal points to, when the app sent one: a file given to the wrong page names the page that takes it
 * (UX review library-2), and the box leads there.
 */
const doorOf = (error: Error | string): { to: string; label: string } | null => {
  const door = typeof error === 'string' ? undefined : (error as { body?: { details?: { door?: { to?: unknown; label?: unknown } } } }).body?.details?.door;
  return door && typeof door.to === 'string' && door.to.startsWith('/') && typeof door.label === 'string' ? { to: door.to, label: door.label } : null;
};

export function ErrorBox({ error, onRetry }: { error: Error | string; onRetry?: () => void }) {
  const door = doorOf(error);
  return (
    <div className="panel border-danger/50 bg-danger/5 p-4 text-sm text-danger flex items-start gap-2" role="alert">
      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
      <div className="flex-1">
        {typeof error === 'string' ? error : error.message}
        {door && (
          <>
            {' '}
            <Link to={door.to} className="text-arcane underline">
              Go to {door.label}
            </Link>
          </>
        )}
      </div>
      {onRetry && (
        <button className="btn" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

/** Nothing here yet: a title, a line on why, and one clear next step (`action`). `compact` for inside a card. */
export function Empty({ title, children, action, icon, compact }: { title: string; children?: ReactNode; action?: ReactNode; icon?: ReactNode; compact?: boolean }) {
  return (
    <div className={compact ? 'py-3 text-center' : 'panel p-8 text-center'}>
      {icon && <div className="flex justify-center text-gold/60 mb-2">{icon}</div>}
      <p className={compact ? 'text-sm text-dim italic' : 'font-display text-gold'}>{title}</p>
      {children && <div className={`text-dim ${compact ? 'mt-1 text-xs' : 'mt-2 text-sm'}`}>{children}</div>}
      {action && <div className="mt-4 flex justify-center gap-2">{action}</div>}
    </div>
  );
}

/**
 * A page whose thing could not be loaded (1.1.18; UX review 2.15, trouble-6), in place of "Loading…" for ever. Missing
 * ("This session isn't in this library.", with the way back and no Try again, which could never work), out of reach
 * ("Can't reach the app.", tried again by itself every few seconds), or refused for another reason.
 *
 *   if (!s) return error ? <LoadProblem error={error} retry={reload} what="session" back={{ to: '/campaign/sessions', label: 'Sessions' }} /> : <Loading />;
 */
export function LoadProblem({ error, retry, what, back }: { error: Error; retry: () => void; what: string; back?: { to: string; label: string } }) {
  const status = (error as { status?: number }).status;
  const missing = status === 404;
  const away = status === 0 || status === 502 || status === 503 || status === 504;
  useEffect(() => {
    if (!away) return;
    const t = setInterval(retry, 3000);
    return () => clearInterval(t);
  }, [away, retry]);
  const title = missing ? `This ${what} isn’t in this library.` : away ? 'Can’t reach the app.' : `Couldn’t load this ${what}.`;
  const body = missing ? 'It may have been deleted, or the link is from another library.' : away ? 'It may have been closed or restarted. Trying again…' : error.message;
  return (
    <div className="panel p-8 text-center" role="alert" data-testid="load-problem">
      <div className="flex justify-center text-gold/60 mb-2">{away ? <CloudOff size={20} /> : <AlertTriangle size={20} />}</div>
      <p className="font-display text-gold">{title}</p>
      <p className="mt-2 text-sm text-dim">{body}</p>
      <div className="mt-4 flex justify-center gap-2">
        {!missing && (
          <button type="button" className="btn-primary" onClick={retry}>
            Try again
          </button>
        )}
        {back && (
          <Link to={back.to} className={missing ? 'btn-primary' : 'btn'}>
            {back.label}
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * How a page's saving stands. With `onKeepMine`/`onTakeTheirs` (1.1.18), a save refused because another window changed
 * the same thing shows the two ways on: save this window's version over it, or take the other one in.
 */
export function SaveStatus({ state, error, onKeepMine, onTakeTheirs }: { state: SaveState; error?: string | null; onKeepMine?: () => void; onTakeTheirs?: () => void }) {
  const map: Record<SaveState, [ReactNode, string, string]> = {
    // Nothing typed since the page opened: what is shown is what is stored. (Not "No changes", which read as "nothing happened".)
    idle: [<Check size={13} key="i" />, 'Saved', 'text-dim'],
    dirty: [<CircleDashed size={13} key="d" />, 'Unsaved changes…', 'text-warn'],
    saving: [<Loader2 size={13} className="animate-spin" key="s" />, 'Saving…', 'text-dim'],
    saved: [<Check size={13} key="ok" />, 'All changes saved', 'text-ok'],
    error: [<AlertTriangle size={13} key="e" />, `Save failed${error ? `: ${error}` : ''}`, 'text-danger'],
    offline: [<CloudOff size={13} key="o" />, "Not saved: can't reach the app. Trying again…", 'text-warn'],
    conflict: [<AlertTriangle size={13} key="c" />, 'Also changed in another window. Yours isn’t saved yet.', 'text-danger'],
  };
  const [icon, text, cls] = map[state];
  return (
    <span className={`inline-flex items-center gap-1 text-xs ${cls}`} role="status" aria-live="polite">
      {icon}
      {text}
      {state === 'conflict' && onKeepMine && (
        <button type="button" className="btn text-xs ml-1" onClick={onKeepMine} title="Save this window’s version over the other one">
          Keep mine
        </button>
      )}
      {state === 'conflict' && onTakeTheirs && (
        <button type="button" className="btn-ghost text-xs" onClick={onTakeTheirs} title="Show the other window’s version here, and drop this window’s change">
          Take theirs
        </button>
      )}
    </span>
  );
}

/**
 * A screen that broke shows this instead of a blank page. `onError` hears about it (the GM app writes it into the log);
 * `actions` are shown beside "Try again" (the GM app offers "Copy details for a bug report"). A change of `resetKey` (the
 * address) forgets the error, so one broken screen does not stand in for every other.
 */
export class ErrorBoundary extends Component<
  { children: ReactNode; onError?: (error: Error, componentStack: string) => void; actions?: (error: Error) => ReactNode; resetKey?: string },
  { error: Error | null; resetKey?: string }
> {
  state = { error: null as Error | null, resetKey: this.props.resetKey };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  static getDerivedStateFromProps(props: { resetKey?: string }, state: { resetKey?: string }) {
    return props.resetKey !== state.resetKey ? { error: null, resetKey: props.resetKey } : null;
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info);
    this.props.onError?.(error, info.componentStack ?? '');
  }
  render() {
    if (this.state.error) {
      // "Try again" cannot fetch a screen's file again; only reloading the window does.
      const unloaded = isScreenFileLoadError(this.state.error.message);
      return (
        <div className="p-6 space-y-3" data-testid="screen-error">
          <ErrorBox
            error={
              unloaded
                ? 'This screen couldn’t be loaded. The app may have been closed or restarted. Your saved data is safe.'
                : `This screen hit an error: ${this.state.error.message}. Your saved data is safe.`
            }
          />
          <div className="flex flex-wrap items-center gap-3">
            {unloaded ? (
              <button className="btn-primary" onClick={() => window.location.reload()}>
                Reload the window
              </button>
            ) : (
              <button className="btn" onClick={() => this.setState({ error: null })}>
                Try again
              </button>
            )}
            {this.props.actions?.(this.state.error)}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * The first stop for someone using the keyboard (v0.9.22): past the bars and the menu, straight to the page. It is out
 * of sight until Tab reaches it. The page's own area must be `<main id="main" tabIndex={-1}>`.
 */
export function SkipLink() {
  return (
    <button type="button" className="skip-link" onClick={() => document.getElementById('main')?.focus()}>
      Skip to the page
    </button>
  );
}

/**
 * Says which page this is when it changes (v0.9.22). Going from one screen to another here loads no new page, so a
 * screen reader said nothing and the window's title never changed. This reads the new screen's heading, puts it in the
 * window's title ("Backups · The Worldkeeper") and says it quietly. `path` is the page's address; `app` its name.
 */
export function PageAnnouncer({ path, app }: { path: string; app: string }) {
  const [said, setSaid] = useState('');
  useEffect(() => {
    // After the new screen has drawn its heading (a screen that loads its data first takes a moment).
    let tries = 0;
    const look = () => {
      const heading = document.querySelector('#main h1')?.textContent?.trim();
      if (!heading && ++tries < 10) return void (timer = setTimeout(look, 150));
      // A heading the app's name already starts with (a campaign's handbook home) is not said twice.
      document.title = heading && heading !== app && !app.startsWith(`${heading} · `) ? `${heading} · ${app}` : app;
      setSaid(heading ?? '');
    };
    let timer = setTimeout(look, 80);
    return () => clearTimeout(timer);
  }, [path, app]);
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-testid="page-announcer">
      {said}
    </div>
  );
}
