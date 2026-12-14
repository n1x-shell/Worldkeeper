/** Overlays: dialogs, drawers, confirmations and toasts. */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable=true]';

/**
 * What every dialog and drawer does for someone using the keyboard: Esc closes it, the focus starts on its first
 * control, Tab goes round inside it and not out to the page behind (v0.9.22), and the focus comes back to where it
 * was when it closes.
 */
export function useOverlay(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.key !== 'Tab') return;
      // Only the topmost overlay answers.
      const all = document.querySelectorAll('[data-overlay]');
      const box = ref.current;
      if (!box || all[all.length - 1] !== box) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      const stops = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!stops.length) return e.preventDefault();
      const first = stops[0];
      const last = stops[stops.length - 1];
      const at = document.activeElement as HTMLElement | null;
      if (!at || !box.contains(at)) (e.preventDefault(), first.focus());
      else if (e.shiftKey && at === first) (e.preventDefault(), last.focus());
      else if (!e.shiftKey && at === last) (e.preventDefault(), first.focus());
    };
    window.addEventListener('keydown', k);
    // The control marked to start on (a question's safe answer) wins over the first one in the box.
    (ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? ref.current?.querySelector<HTMLElement>('input,textarea,select,button:not([aria-label="Close"])'))?.focus();
    return () => {
      window.removeEventListener('keydown', k);
      back?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}

/** What a form in a dialog or drawer passes to be asked about before it is closed with changes (1.1.16). */
export interface DiscardGuard {
  /** Has anything been changed since the form opened? Then Escape, a click outside and the X ask first. */
  dirty?: boolean;
  /** Whose form it is, for the question: "Discard what you wrote for <discardWhat>?". */
  discardWhat?: string;
}

/** Ask whether to throw away what was written in a form. True to discard; "Keep editing" (the default) gives false. */
export async function askDiscard(what?: string): Promise<boolean> {
  const k = await askChoice({
    title: what ? `Discard what you wrote for ${what}?` : 'Discard what you wrote?',
    body: 'It has not been saved.',
    choices: [
      { key: 'discard', label: 'Discard', danger: true },
      { key: 'keep', label: 'Keep editing', primary: true },
    ],
    cancel: 'keep',
  });
  return k === 'discard';
}

/**
 * The close a dialog or drawer gives its X, Escape and a click outside: with `dirty`, it asks first (once at a time;
 * a second Escape while the question is up goes to the question). It reads the latest `dirty` and `onClose` each time.
 */
function useGuardedClose(onClose: () => void, g: DiscardGuard) {
  const latest = useRef({ onClose, g });
  latest.current = { onClose, g };
  const asking = useRef(false);
  return useCallback(() => {
    const { onClose: close, g: guard } = latest.current;
    if (!guard.dirty) return close();
    if (asking.current) return;
    asking.current = true;
    void askDiscard(guard.discardWhat).then((yes) => {
      asking.current = false;
      if (yes) latest.current.onClose();
    });
  }, []);
}

export function Modal({ title, onClose, children, wide, footer, dirty, discardWhat }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; footer?: ReactNode } & DiscardGuard) {
  const close = useGuardedClose(onClose, { dirty, discardWhat });
  const ref = useOverlay(close);
  return (
    <div className="fixed inset-0 z-2000 flex items-start justify-center bg-black/60 p-4 pt-[8vh]" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={ref} data-overlay role="dialog" aria-modal="true" aria-label={title} className={`panel elev-3 w-full ${wide ? 'max-w-4xl' : 'max-w-lg'} max-h-[84vh] overflow-auto`}>
        <div className="flex items-center justify-between border-b border-line px-4 py-3 sticky top-0 bg-panel z-10">
          <h2 className="text-gold text-base">{title}</h2>
          <button className="btn-ghost" onClick={close} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="p-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-4 py-3 sticky bottom-0 bg-panel">{footer}</div>}
      </div>
    </div>
  );
}

/** A panel that slides in from the side (the inspector's content on narrow screens, long side lists). */
export function Drawer({
  title,
  onClose,
  children,
  side = 'right',
  width = 380,
  dirty,
  discardWhat,
}: { title: ReactNode; onClose: () => void; children: ReactNode; side?: 'left' | 'right'; width?: number } & DiscardGuard) {
  const close = useGuardedClose(onClose, { dirty, discardWhat });
  const ref = useOverlay(close);
  return (
    <div className="fixed inset-0 z-1900 bg-black/40" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        ref={ref}
        data-overlay
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        className={`absolute top-0 bottom-0 ${side === 'right' ? 'right-0 border-l' : 'left-0 border-r'} border-line bg-panel elev-3 flex flex-col wk-drawer-${side}`}
        style={{ width: `min(${width}px, 100vw)` }}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-gold text-base truncate">{title}</h2>
          <button className="btn-ghost" onClick={close} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export function Confirm({
  title,
  body,
  confirmLabel = 'Confirm',
  danger,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="text-sm space-y-4">
        <div>{body}</div>
        <div className="flex justify-end gap-2">
          <button className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} data-autofocus>
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export interface AskOptions {
  title?: string;
  body: ReactNode;
  confirmLabel?: string;
  /** A red button, for things that can't be undone. */
  danger?: boolean;
}
export interface AskTextOptions {
  title: string;
  body?: ReactNode;
  /** The box's label. */
  label?: string;
  initial?: string;
  placeholder?: string;
  confirmLabel?: string;
  multiline?: boolean;
}
export interface AskChoiceOptions<K extends string> {
  title: string;
  body?: ReactNode;
  /** The buttons, left to right; the last is the main one. Escape or a click outside gives `cancel`. */
  choices: { key: K; label: string; primary?: boolean; danger?: boolean }[];
  cancel: K;
}
type Asking =
  | (AskOptions & { kind: 'confirm'; resolve: (ok: boolean) => void })
  | (AskTextOptions & { kind: 'text'; resolve: (v: string | null) => void })
  | (AskChoiceOptions<string> & { kind: 'choice'; resolve: (k: string) => void });
let pushAsk: ((a: Asking) => void) | null = null;

/**
 * Ask the reader to confirm, in the app's own dialog: `if (!(await ask({ body: 'Delete it?', danger: true }))) return;`.
 * Needs a <ConfirmHost/> on the page (the GM and player layouts have one); without it, falls back to the browser's.
 */
export function ask(o: AskOptions | string): Promise<boolean> {
  const opts: AskOptions = typeof o === 'string' ? { body: o } : o;
  if (!pushAsk) return Promise.resolve(window.confirm(typeof opts.body === 'string' ? opts.body : (opts.title ?? 'Are you sure?')));
  return new Promise((resolve) => pushAsk!({ ...opts, kind: 'confirm', resolve }));
}

/** What a question before deleting says (1.1.33; UX review trouble-14). */
export interface DeleteQuestion {
  /** The thing, by its name: "Brakka", "the quest “Find the ferryman”". The title is "Delete <name>?". */
  name: string;
  /** What goes with it, in a sentence or two. "This cannot be undone." follows. */
  goes?: string;
  /** The button's words, when "Delete <name>" would be too long or not plain: "Delete the entry". */
  button?: string;
}
/** A long name is shortened on the button, not in the question. */
const onButton = (name: string) => (name.length > 32 ? `${name.slice(0, 30).trimEnd()}…` : name);

/**
 * The one way to ask before deleting something that cannot be brought back (2.20): the question names it, says what
 * goes with it and that it is for good, and its red button names it again. True to delete. With `instead`, a third
 * button offers the safer way ("Retire instead"): the answer is then 'delete', 'instead' or 'keep'.
 */
export function askDelete(o: DeleteQuestion): Promise<boolean>;
export function askDelete(o: DeleteQuestion & { instead: string }): Promise<'delete' | 'instead' | 'keep'>;
export async function askDelete(o: DeleteQuestion & { instead?: string }): Promise<boolean | 'delete' | 'instead' | 'keep'> {
  const title = `Delete ${o.name}?`;
  const body = `${o.goes ? `${o.goes} ` : ''}This cannot be undone.`;
  const button = o.button ?? `Delete ${onButton(o.name)}`;
  if (!o.instead) return ask({ title, body, confirmLabel: button, danger: true });
  return askChoice<'delete' | 'instead' | 'keep'>({
    title,
    body,
    choices: [
      { key: 'keep', label: 'Cancel' },
      { key: 'instead', label: o.instead },
      { key: 'delete', label: button, danger: true },
    ],
    cancel: 'keep',
  });
}

/** The notice after something is deleted: "<Name> deleted." (trouble-14). Capitalised if the name starts small. */
export function toastDeleted(name: string) {
  toast(`${name.charAt(0).toUpperCase()}${name.slice(1)} deleted.`, 'ok');
}

/**
 * Ask for a line of text, in the app's own dialog: `const why = await askText({ title: 'Why?' })`. Resolves to the
 * text (possibly empty) or null if cancelled.
 */
export function askText(o: AskTextOptions): Promise<string | null> {
  if (!pushAsk) return Promise.resolve(window.prompt(o.title, o.initial ?? ''));
  return new Promise((resolve) => pushAsk!({ ...o, kind: 'text', resolve }));
}

/**
 * Ask the reader to choose one of a few things, in the app's own dialog:
 * `const k = await askChoice({ title: 'Leave?', choices: [{ key: 'stay', label: 'Stay' }, { key: 'keep', label: 'Keep', primary: true }], cancel: 'stay' })`.
 * Without a <ConfirmHost/>, falls back to the browser's confirm (OK gives the main choice).
 */
export function askChoice<K extends string>(o: AskChoiceOptions<K>): Promise<K> {
  if (!pushAsk) {
    const main = o.choices.find((c) => c.primary) ?? o.choices[o.choices.length - 1];
    return Promise.resolve(window.confirm(o.title) ? main.key : o.cancel);
  }
  return new Promise((resolve) => pushAsk!({ ...(o as AskChoiceOptions<string>), kind: 'choice', resolve: resolve as (k: string) => void }));
}

function TextDialog({ o, done }: { o: AskTextOptions; done: (v: string | null) => void }) {
  const [v, setV] = useState(o.initial ?? '');
  return (
    <Modal title={o.title} onClose={() => done(null)}>
      <form
        className="text-sm space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          done(v);
        }}
      >
        {o.body && <div>{o.body}</div>}
        <label className="block">
          {o.label && <span className="label">{o.label}</span>}
          {o.multiline ? (
            <textarea className="input" rows={3} value={v} onChange={(e) => setV(e.target.value)} placeholder={o.placeholder} aria-label={o.label ?? o.title} data-autofocus />
          ) : (
            <input className="input" value={v} onChange={(e) => setV(e.target.value)} placeholder={o.placeholder} aria-label={o.label ?? o.title} data-autofocus />
          )}
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn" onClick={() => done(null)}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            {o.confirmLabel ?? 'OK'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ConfirmHost() {
  const [queue, setQueue] = useState<Asking[]>([]);
  useEffect(() => {
    pushAsk = (a) => setQueue((q) => [...q, a]);
    return () => {
      pushAsk = null;
    };
  }, []);
  const cur = queue[0];
  if (!cur) return null;
  if (cur.kind === 'text')
    return (
      <TextDialog
        key={queue.length}
        o={cur}
        done={(v) => {
          cur.resolve(v);
          setQueue((q) => q.slice(1));
        }}
      />
    );
  if (cur.kind === 'choice') {
    const choose = (k: string) => {
      cur.resolve(k);
      setQueue((q) => q.slice(1));
    };
    return (
      <Modal key={queue.length} title={cur.title} onClose={() => choose(cur.cancel)}>
        <div className="text-sm space-y-4">
          {cur.body && <div>{cur.body}</div>}
          <div className="flex flex-wrap justify-end gap-2">
            {cur.choices.map((c) => (
              <button key={c.key} className={c.primary ? 'btn-primary' : c.danger ? 'btn-danger' : 'btn'} onClick={() => choose(c.key)} data-autofocus={c.primary || undefined}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </Modal>
    );
  }
  const done = (ok: boolean) => {
    cur.resolve(ok);
    setQueue((q) => q.slice(1));
  };
  return (
    <Confirm
      title={cur.title ?? 'Are you sure?'}
      body={cur.body}
      confirmLabel={cur.confirmLabel ?? (cur.danger ? 'Delete' : 'OK')}
      danger={cur.danger}
      onConfirm={() => done(true)}
      onCancel={() => done(false)}
    />
  );
}

/** Something the notice can do (Undo): pressed, it runs and the notice goes. */
export interface ToastAction {
  label: string;
  run: () => void;
}

export function Toast({ message, onDone, tone = 'gold', action }: { message: ReactNode; onDone: () => void; tone?: 'gold' | 'danger' | 'ok'; action?: ToastAction }) {
  // A notice with something to do (an action, or links in its words) stays long enough to do it.
  const stay = action || typeof message !== 'string' ? 10000 : 3500;
  useEffect(() => {
    const t = setTimeout(onDone, stay);
    return () => clearTimeout(t);
  }, [onDone, stay]);
  const edge = tone === 'danger' ? 'border-danger/60' : tone === 'ok' ? 'border-ok/60' : 'border-gold/50';
  return (
    <div className={`panel elev-2 px-4 py-2 text-sm ${edge} flex items-center gap-3`} role="status">
      <span>{message}</span>
      {action && (
        <button
          className="btn h-8 px-2.5 text-xs"
          onClick={() => {
            action.run();
            onDone();
          }}
        >
          {action.label}
        </button>
      )}
      <button className="btn-ghost p-0.5" onClick={onDone} aria-label="Dismiss">
        <X size={13} />
      </button>
    </div>
  );
}

/** A toast owned by one page. Prefer `toast()` with the app's <ToastHost/>. */
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const done = useCallback(() => setMsg(null), []);
  return {
    toast: setMsg,
    node: msg ? (
      <div className="fixed bottom-4 right-4 z-3000">
        <Toast message={msg} onDone={done} />
      </div>
    ) : null,
  };
}

type Toasting = { id: number; message: ReactNode; tone?: 'gold' | 'danger' | 'ok'; action?: ToastAction };
let pushToast: ((t: Toasting) => void) | null = null;
let nextToast = 1;
/** Show a short message in the corner, with something to do if given (Undo). Needs a <ToastHost/> (the layouts have one). */
export function toast(message: ReactNode, tone?: 'gold' | 'danger' | 'ok', action?: ToastAction) {
  pushToast?.({ id: nextToast++, message, tone, action });
}
export function ToastHost() {
  const [list, setList] = useState<Toasting[]>([]);
  const gone = useCallback((id: number) => setList((l) => l.filter((x) => x.id !== id)), []);
  useEffect(() => {
    pushToast = (t) => setList((l) => [...l.slice(-2), t]);
    return () => {
      pushToast = null;
    };
  }, []);
  return (
    <div className="fixed bottom-4 right-4 z-3000 flex flex-col items-end gap-2" aria-live="polite">
      {list.map((t) => (
        <ToastItem key={t.id} t={t} onGone={gone} />
      ))}
    </div>
  );
}

/** One notice of the host's: its own steady onDone, so a notice arriving after it does not start its time again. */
function ToastItem({ t, onGone }: { t: Toasting; onGone: (id: number) => void }) {
  const done = useCallback(() => onGone(t.id), [onGone, t.id]);
  return <Toast message={t.message} tone={t.tone} action={t.action} onDone={done} />;
}
