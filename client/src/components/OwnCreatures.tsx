/**
 * Your Books > Your own > Creatures (1.1.26, homebrew-1): every record with a stat block of the GM's own, each linking
 * to its record, and "New creature", which makes a Creature record and opens its stat block form on "Its own".
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, useApi } from '../lib/api';
import { useAppState } from '../lib/store';
import type { Entity } from '../lib/types';
import { askText, Empty, ErrorBox } from './ui';
import { useRealms } from './realms';
import { useRecordTypes } from './recordTypes';

export interface OwnCreature {
  id: string;
  name: string;
  kind: string;
  cr: string | null;
  ac: number | null;
  hp: number | null;
  meta: string;
}

const KIND_LABEL: Record<string, string> = { creature: 'Creature', npc: 'Person', hazard: 'Hazard' };

/** The GM's own stat blocks, for Your own's count and list. */
export const useOwnCreatures = () => useApi<OwnCreature[]>('/api/books/creatures?own=1');

/**
 * Ask for a name, make a Creature record of it, and open its page with the stat block form on "Its own". Resolves with
 * an error message to show, or null.
 */
export function useNewCreature() {
  const nav = useNavigate();
  const { reloadIndex, canonReview } = useAppState();
  const realms = useRealms();
  const recordTypes = useRecordTypes();
  return async (): Promise<string | null> => {
    const name = (await askText({ title: 'New creature', body: 'Its stat block comes next, on its own page.', label: 'Its name', placeholder: 'e.g. Mire Lurker', confirmLabel: 'Make it' }))?.trim();
    if (!name) return null;
    const live = realms.list.filter((r) => !r.archived);
    const realm = (live.find((r) => r.id === 'world') ?? live[0])?.id ?? 'world';
    try {
      const e = await api.post<Entity>('/api/entities', {
        name,
        type: 'creature',
        realm,
        parent_id: null,
        canon_status: canonReview ? 'PROPOSED' : 'CANON',
        aliases: [],
        category_raw: recordTypes.label('creature'),
        source_raw: 'DM entry (The Worldkeeper)',
        tags: [`realm/${realm}`, 'vis/gm'],
        fields: [],
        body: '',
        notes: '',
      });
      await reloadIndex();
      void nav(`/e/${encodeURIComponent(e.id)}?statblock=new`);
      return null;
    } catch (x) {
      return (x as Error).message;
    }
  };
}

export function OwnCreatures({ list, newCreature, onNewCreatureAsked }: { list: OwnCreature[] | undefined; newCreature?: boolean; onNewCreatureAsked?: () => void }) {
  const make = useNewCreature();
  const [err, setErr] = useState<string | null>(null);
  const asked = useRef(false);
  // Search's "Make a creature with a stat block" lands here asking for the name at once.
  useEffect(() => {
    if (!newCreature || asked.current) return;
    asked.current = true;
    onNewCreatureAsked?.();
    void make().then(setErr);
  }, [newCreature]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-2" data-testid="own-creatures">
      {err && <ErrorBox error={err} />}
      {list && !list.length && (
        <Empty compact title="No creatures of your own yet.">
          Make one here: it gets a record of its own, with its stat block. Or give any creature, person or place a stat block from its page.
        </Empty>
      )}
      <ul className="divide-y divide-line/60 rounded-sm border border-line">
        {(list ?? []).map((c) => (
          <li key={c.id} className="flex flex-wrap items-baseline gap-x-2 px-3 py-1.5 text-sm">
            <Link className="font-medium text-arcane underline-offset-2 hover:text-gold hover:underline" to={`/e/${encodeURIComponent(c.id)}`}>
              {c.name}
            </Link>
            <span className="text-xs text-dim">{KIND_LABEL[c.kind] ?? 'Creature'}</span>
            {c.kind !== 'hazard' && (
              <span className="num text-xs text-dim">
                {[c.cr ? `CR ${c.cr}` : null, c.ac != null ? `AC ${c.ac}` : null, c.hp != null ? `HP ${c.hp}` : null].filter(Boolean).join(' · ') || 'No numbers yet'}
              </span>
            )}
            {c.meta && <span className="block w-full truncate text-xs text-dim">{c.meta}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
