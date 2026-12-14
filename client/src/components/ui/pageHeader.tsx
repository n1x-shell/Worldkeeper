/** The GM app's page header (its how-it-works note shows only in debug mode). */
import type { ReactNode } from 'react';
import { useAppState } from '../../lib/store';

/**
 * `note` is a how-it-works explanation, shown only in debug mode. `up` is the way back above the title, small: the list
 * the page sits in, or the session it was opened for ("The Loose Thread › Adventures").
 *
 * One pattern on every page (layout-17): the title and its words on the left, taking what room there is, and the page's
 * actions (its gold "New …" button first) on the first row at the right, however long the words. On a narrow window the
 * actions go under the title.
 */
export function PageHeader({ title, subtitle, note, actions, up }: { title: ReactNode; subtitle?: ReactNode; note?: ReactNode; actions?: ReactNode; up?: ReactNode }) {
  const { debug } = useAppState();
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
      <div className="min-w-0 flex-1 basis-72">
        {up && <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dim uppercase tracking-[0.18em]">{up}</div>}
        <h1 className="text-2xl text-gold">{title}</h1>
        {subtitle && <div className="text-sm text-dim mt-1">{subtitle}</div>}
        {note && debug && <div className="text-xs text-dim mt-1 italic">{note}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
