import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAppState } from '../lib/store';
import { useRecordTypes } from './recordTypes';
import type { TypeTraits } from '@shared/recordTypes';
import { Badge } from './ui';

/**
 * Expand a picker's `types`: type keys, or traits written "@place", "@group", "@person", "@holdable", "@folk"... (any
 * type with that trait in this library's registry, a pack's or the GM's own included).
 */
export function useTypeFilter(types: string[] | undefined): Set<string> | null {
  const reg = useRecordTypes();
  return useMemo(() => (types ? new Set(types.flatMap((t) => (t.startsWith('@') ? reg.with(t.slice(1) as keyof TypeTraits) : [t]))) : null), [types, reg]);
}

/** Accessible combobox to choose a record from the index by name, alias-free ID or partial name. */
export function EntityPicker({
  value,
  onChange,
  types,
  placeholder = 'Search records…',
  allowClear = true,
  onCreate,
  leaveOut,
  noArchived,
  openOnTyping,
}: {
  value: string | null | undefined;
  onChange: (id: string | null) => void;
  types?: string[];
  placeholder?: string;
  allowClear?: boolean;
  /** When no record has the name typed: make one of that name here. Without it, a link to the New record page with the name filled in. */
  onCreate?: (name: string) => void;
  /** Records not offered (the very records being put inside one, trouble-12). */
  leaveOut?: Set<string>;
  /** Archived records not offered. */
  noArchived?: boolean;
  /** The list opens only once something is typed, so it does not cover what is below it (trouble-12). */
  openOnTyping?: boolean;
}) {
  const recordTypes = useRecordTypes();
  const { index, debug } = useAppState();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const allowed = useTypeFilter(types);
  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const all = [...index.values()].filter((e) => e.type !== 'redirect' && (!allowed || allowed.has(e.type)) && !leaveOut?.has(e.id) && !(noArchived && e.archived));
    if (!needle) return all.slice(0, 30);
    return all
      .filter((e) => e.name.toLowerCase().includes(needle) || e.id.toLowerCase().includes(needle))
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(needle)) - Number(!b.name.toLowerCase().startsWith(needle)))
      .slice(0, 30);
  }, [q, index, allowed, leaveOut, noArchived]);
  const selected = value ? index.get(value) : null;
  const shown = open && (!openOnTyping || q.trim().length > 0);

  if (value && !open)
    return (
      <div className="flex items-center gap-1 input">
        <button type="button" className="flex-1 text-left truncate" onClick={() => (setOpen(true), setTimeout(() => inputRef.current?.focus(), 0))}>
          {selected ? selected.name : value} {debug && <span className="text-dim text-xs">{value}</span>}
        </button>
        {allowClear && (
          <button type="button" className="text-dim hover:text-danger" onClick={() => onChange(null)} aria-label="Clear">
            <X size={14} />
          </button>
        )}
      </div>
    );

  return (
    <div className="relative">
      <input
        ref={inputRef}
        className="input"
        role="combobox"
        aria-expanded={shown}
        placeholder={placeholder}
        value={q}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => {
          setQ(e.target.value);
          setHi(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setHi((h) => Math.min(h + 1, results.length - 1));
          else if (e.key === 'ArrowUp') setHi((h) => Math.max(h - 1, 0));
          else if (e.key === 'Enter' && results[hi]) {
            e.preventDefault();
            onChange(results[hi].id);
            setQ('');
            setOpen(false);
          } else if (e.key === 'Escape') setOpen(false);
        }}
      />
      {/* No record of that name (ownmap-5): say so, and offer to make one. */}
      {shown && q.trim().length > 1 && !results.length && (
        <div className="absolute z-1500 mt-1 w-full panel elev-2 px-3 py-2 text-sm" role="status">
          No record called “{q.trim()}”.{' '}
          {onCreate ? (
            <button
              type="button"
              className="text-gold hover:underline min-h-6"
              onMouseDown={(ev) => {
                ev.preventDefault();
                onCreate(q.trim());
                setQ('');
                setOpen(false);
              }}
            >
              Make one
            </button>
          ) : (
            <Link to={`/new?name=${encodeURIComponent(q.trim())}`} className="text-gold hover:underline" onMouseDown={(ev) => ev.preventDefault()}>
              Make one
            </Link>
          )}
        </div>
      )}
      {shown && results.length > 0 && (
        <ul role="listbox" className="absolute z-1500 mt-1 max-h-64 w-full overflow-auto panel elev-2">
          {results.map((e, i) => (
            <li
              key={e.id}
              role="option"
              aria-selected={i === hi}
              onMouseDown={(ev) => {
                ev.preventDefault();
                onChange(e.id);
                setQ('');
                setOpen(false);
              }}
              className={`px-3 py-1.5 text-sm cursor-pointer flex justify-between gap-2 ${i === hi ? 'bg-raised text-gold' : ''}`}
            >
              <span className="truncate">{e.name}</span>
              <span className="text-xs text-dim shrink-0">
                {recordTypes.label(e.type)}
                {debug && ` · ${e.id}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Multi-select list of record IDs. */
export function EntityMultiPicker({ value, onChange, types, label }: { value: string[]; onChange: (ids: string[]) => void; types?: string[]; label?: string }) {
  const { index } = useAppState();
  return (
    <div className="space-y-1.5">
      {label && <span className="label">{label}</span>}
      <div className="flex flex-wrap gap-1">
        {value.map((id) => (
          <Badge key={id} tone="arcane">
            {index.get(id)?.name ?? id}
            <button type="button" onClick={() => onChange(value.filter((v) => v !== id))} aria-label={`Remove ${id}`}>
              <X size={11} />
            </button>
          </Badge>
        ))}
      </div>
      <EntityPicker value={null} types={types} placeholder="Add a record…" onChange={(id) => id && !value.includes(id) && onChange([...value, id])} />
    </div>
  );
}
