/** Data display: the sortable table, hit points and conditions. */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { conditionRule } from '@shared/conditions';
import { ArrowDown, ArrowUp, ChevronsUpDown, Heart, Shield, Sword, X } from 'lucide-react';

export interface Column<T> {
  key: string;
  label: ReactNode;
  /** What the cell shows. Defaults to the row's value at `key`. */
  render?: (row: T) => ReactNode;
  /** Sort by this. Give it (or `sortable`, to sort by the row's value at `key`) to make the column sortable. */
  sortValue?: (row: T) => string | number | null | undefined;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  /** Numbers: right-aligned with tabular figures. */
  num?: boolean;
  className?: string;
  /** Column header class, e.g. a width. */
  headClassName?: string;
}

const cmp = (a: unknown, b: unknown) => {
  if (a == null || a === '') return b == null || b === '' ? 0 : 1;
  if (b == null || b === '') return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
};

/**
 * A table: sticky header, sortable columns (click a header; again to reverse), tabular numbers, and an empty
 * message in place of rows when there are none.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  empty = 'Nothing here yet.',
  initialSort,
  sort: sortProp,
  onSort,
  onRowClick,
  rowClassName,
  caption,
  className = '',
  maxHeight,
  showAtFirst,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, i: number) => string | number;
  empty?: ReactNode;
  initialSort?: { key: string; dir?: 'asc' | 'desc' };
  /** The sort, when the page keeps it (in the address, say); `null` is the rows' own order. With it, give `onSort`. */
  sort?: { key: string; dir: 'asc' | 'desc' } | null;
  onSort?: (sort: { key: string; dir: 'asc' | 'desc' } | null) => void;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string;
  caption?: string;
  className?: string;
  /** Scroll inside the table past this height (the header stays put). */
  maxHeight?: number | string;
  /**
   * Show this many rows at first, with a button for more (1.1.36): ten thousand rows took seconds to draw, and drew
   * again on every letter typed in a filter. Sorting still sorts them all.
   */
  showAtFirst?: number;
}) {
  const [ownSort, setOwnSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(initialSort ? { key: initialSort.key, dir: initialSort.dir ?? 'asc' } : null);
  const sort = sortProp !== undefined ? sortProp : ownSort;
  const setSort = (s: { key: string; dir: 'asc' | 'desc' } | null) => (setOwnSort(s), onSort?.(s));
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return rows;
    const val = col.sortValue ?? ((r: T) => (r as Record<string, unknown>)[col.key] as string | number);
    const out = [...rows].sort((a, b) => cmp(val(a), val(b)));
    return sort.dir === 'desc' ? out.reverse() : out;
  }, [rows, sort, columns]);
  const alignOf = (c: Column<T>) => c.align ?? (c.num ? 'right' : 'left');
  const [shown, setShown] = useState(showAtFirst ?? Infinity);
  const visible = sorted.length > shown ? sorted.slice(0, shown) : sorted;
  const more = sorted.length - visible.length;
  return (
    <>
      <div className={`overflow-auto ${className}`} style={maxHeight ? { maxHeight } : undefined}>
        <table className="table data-table">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((c) => {
                const canSort = !!(c.sortValue || c.sortable);
                const on = sort?.key === c.key;
                const a = alignOf(c);
                return (
                  <th
                    key={c.key}
                    scope="col"
                    className={`${a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : ''} ${c.headClassName ?? ''}`}
                    aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : canSort ? 'none' : undefined}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        className={`inline-flex items-center gap-1 uppercase tracking-wider hover:text-gold ${on ? 'text-gold' : ''}`}
                        onClick={() => setSort(on && sort.dir === 'asc' ? { key: c.key, dir: 'desc' } : on ? null : { key: c.key, dir: 'asc' })}
                      >
                        {c.label}
                        {on ? sort.dir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} /> : <ChevronsUpDown size={11} className="opacity-50" />}
                      </button>
                    ) : (
                      c.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center text-dim py-6">
                  {empty}
                </td>
              </tr>
            ) : (
              visible.map((r, i) => (
                <tr key={rowKey(r, i)} className={`${onRowClick ? 'cursor-pointer' : ''} ${rowClassName?.(r) ?? ''}`} onClick={onRowClick ? () => onRowClick(r) : undefined}>
                  {columns.map((c) => {
                    const a = alignOf(c);
                    return (
                      <td key={c.key} className={`${a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : ''} ${c.num ? 'num' : ''} ${c.className ?? ''}`}>
                        {c.render ? c.render(r) : String((r as Record<string, unknown>)[c.key] ?? '')}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {more > 0 && (
        <div className="flex flex-wrap items-center gap-2 p-3 text-sm text-dim" data-testid="table-more">
          <span>
            Showing {visible.length.toLocaleString()} of {sorted.length.toLocaleString()}.
          </span>
          <button type="button" className="btn" onClick={() => setShown((n) => n + (showAtFirst ?? more))}>
            Show {Math.min(more, showAtFirst ?? more).toLocaleString()} more
          </button>
          <button type="button" className="btn" onClick={() => setShown(Infinity)}>
            Show all {sorted.length.toLocaleString()}
          </button>
        </div>
      )}
    </>
  );
}

/** How hurt something is: a bar that goes from green to amber to red, with temporary hit points shown beside it. */
export function HpBar({ hp, max, temp = 0, label, className = '' }: { hp: number; max: number; temp?: number; label?: boolean; className?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(1, hp / max)) : 0;
  return (
    <div className={className}>
      {label && (
        <div className="flex items-baseline gap-1 text-sm num">
          <span className="text-ink font-medium">{hp}</span>
          <span className="text-dim">/ {max}</span>
          {temp > 0 && <span className="text-arcane text-xs">+{temp} temp</span>}
        </div>
      )}
      <div className="h-1.5 bg-raised rounded-full overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp} aria-label="Hit points">
        {/* No maximum yet (a combatant added without hit points): an empty track, not a dying one. */}
        {max > 0 && <div className={`h-full rounded-full transition-[width] ${pct > 0.5 ? 'bg-ok' : pct > 0.25 ? 'bg-warn' : 'bg-danger'}`} style={{ width: `${pct * 100}%` }} />}
      </div>
      {!label && temp > 0 && <div className="text-[10px] text-arcane num">+{temp} temp</div>}
    </div>
  );
}

/**
 * Enter an amount, then Damage, Heal or (optionally) set Temporary hit points. Enter in the box deals damage, Shift+Enter
 * heals. A button pressed with the box empty puts the cursor in the box (1.1.19, live-8).
 */
export function HpStepper({
  onDamage,
  onHeal,
  onTemp,
  disabled,
  size = 'sm',
  words,
}: {
  onDamage: (n: number) => void;
  onHeal: (n: number) => void;
  onTemp?: (n: number) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
  /** Short words on the buttons ("Hit", "Heal", "Temp"); the class says where they show (e.g. "hidden sm:inline"). */
  words?: string;
}) {
  const [amount, setAmount] = useState('');
  const box = useRef<HTMLInputElement>(null);
  const n = Math.max(0, Math.round(Number(amount)) || 0);
  const run = (f: (n: number) => void) => {
    if (!n) return box.current?.focus();
    f(n);
    setAmount('');
  };
  const pad = size === 'sm' ? 'px-1.5 py-0.5' : '';
  const word = (sm: string, md: string) => (size === 'md' ? md : words !== undefined ? <span className={words}>{sm}</span> : null);
  return (
    // Wraps rather than clips when its box is narrow (players-10).
    <div className="inline-flex flex-wrap items-center gap-1">
      <input
        ref={box}
        className={`input num text-center ${size === 'sm' ? 'w-14 py-0.5' : 'w-20'}`}
        inputMode="numeric"
        value={amount}
        disabled={disabled}
        onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          run(e.shiftKey ? onHeal : onDamage);
        }}
        aria-label="Amount of damage or healing"
        title="Type an amount: Enter = damage, Shift+Enter = heal"
        placeholder="Dmg"
      />
      <button type="button" className={`btn ${pad} text-danger`} disabled={disabled} onClick={() => run(onDamage)} title="Damage (Enter in the box)">
        <Sword size={12} />
        {word('Hit', 'Damage')}
      </button>
      <button type="button" className={`btn ${pad} text-ok`} disabled={disabled} onClick={() => run(onHeal)} title="Heal (Shift+Enter in the box)">
        <Heart size={12} />
        {word('Heal', 'Heal')}
      </button>
      {onTemp && (
        <button type="button" className={`btn ${pad} text-arcane`} disabled={disabled} onClick={() => run(onTemp)} title="Set temporary hit points">
          <Shield size={12} />
          {word('Temp', 'Temp')}
        </button>
      )}
    </div>
  );
}

/**
 * A condition's name, which opens what it does (SRD 5.2.1, shared/conditions.ts) under it: on a click, or Enter, and
 * Escape or a click elsewhere puts it away. A name that is not one of the fifteen is plain text.
 */
export function ConditionName({ name, className = '' }: { name: string; className?: string }) {
  const rule = conditionRule(name);
  const [open, setOpen] = useState(false);
  const id = useId();
  const wrap = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  if (!rule) return <span className={className}>{name}</span>;
  return (
    <span ref={wrap} className="relative inline-flex">
      <button
        type="button"
        className={`underline decoration-dotted underline-offset-2 ${className}`}
        aria-expanded={open}
        aria-controls={id}
        title={rule.short}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === 'Escape' && open && (e.stopPropagation(), setOpen(false))}
      >
        {name}
      </button>
      {open && (
        <span id={id} role="note" className="panel elev-2 absolute left-0 top-full z-1500 mt-1 block w-72 max-w-[80vw] p-2.5 text-left text-xs font-normal normal-case tracking-normal text-ink">
          <b className="block font-display text-sm text-gold">{rule.name}</b>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {rule.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </span>
      )}
    </span>
  );
}

/** Conditions as chips. The name opens what it does; the x removes it; pick from the list to add one. */
export function ConditionChips({ value, options, onChange, readOnly }: { value: string[]; options: readonly string[]; onChange?: (next: string[]) => void; readOnly?: boolean }) {
  const edit = !readOnly && !!onChange;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {value.map((k) => (
        <span key={k} className="chip border-danger/60 text-danger bg-danger/10">
          <ConditionName name={k} />
          {edit && (
            <button type="button" className="-mr-1 rounded-sm px-0.5 hover:bg-danger/20" onClick={() => onChange(value.filter((x) => x !== k))} aria-label={`Remove ${k}`} title={`Remove ${k}`}>
              <X size={10} />
            </button>
          )}
        </span>
      ))}
      {edit && (
        <select className="input w-auto py-0 text-xs" value="" onChange={(e) => e.target.value && onChange([...value, e.target.value])} aria-label="Add condition">
          <option value="">+ Condition</option>
          {options
            .filter((k) => !value.includes(k))
            .map((k) => (
              <option key={k}>{k}</option>
            ))}
        </select>
      )}
      {!edit && value.length === 0 && <span className="text-xs text-dim">None</span>}
    </div>
  );
}
