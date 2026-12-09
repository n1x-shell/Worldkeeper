/**
 * The campaign's encounters, one list (1.1.19, UX review 2.5: nav-10, layout-5, live-17): the same page under
 * Campaign → Encounters and Live → Encounter Tracker, with one "New encounter" that asks for a name, the session each
 * belongs to, and a delete on each. While a session is live, a fight of that session or one prepared opens on the
 * live page; anything else opens in the tracker.
 */
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Swords, Trash2 } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { useAppState } from '../lib/store';
import { useLiveSessionId } from '../lib/encounters';
import { encounterHref, encounterWhere, listedEncounters, type EncounterLike } from '@shared/encounters';
import { askText, Card, DataTable, Empty, Loading, LoadProblem, PageHeader, toast } from './ui';

interface Row extends EncounterLike {
  round: number;
  combatants: unknown[];
}

/** `from`: which workspace shows it. A fight opened from Campaign → Encounters has a way back there. */
export function EncounterList({ from }: { from: 'campaign' | 'live' }) {
  const { activeCampaignId } = useAppState();
  const nav = useNavigate();
  const { data, error, reload } = useApi<Row[]>(activeCampaignId ? `/api/encounters?campaign_id=${activeCampaignId}` : null);
  const { data: sessions } = useApi<{ id: number; number: number }[]>(activeCampaignId ? `/api/sessions?campaign_id=${activeCampaignId}` : null);
  const liveId = useLiveSessionId(activeCampaignId);
  const back = from === 'campaign' ? '?from=campaign' : '';
  const href = (e: Row) => {
    const to = encounterHref(e, liveId);
    return to.startsWith('/tracker/') ? to + back : to;
  };
  const sessionNo = (id: number) => sessions?.find((s) => s.id === id)?.number;
  const rows = data ? listedEncounters(data) : null;

  const create = async () => {
    const title = await askText({ title: 'Encounter name', initial: `Encounter ${(rows?.length ?? 0) + 1}`, confirmLabel: 'Create encounter' });
    if (!title?.trim()) return;
    try {
      const e = await api.post<{ id: number }>('/api/encounters', { title: title.trim(), campaign_id: activeCampaignId });
      void nav(`/tracker/${e.id}${back}`);
    } catch (x) {
      toast(`Couldn't make the encounter: ${(x as Error).message}`, 'danger');
    }
  };
  // Deleted at once, with Undo on the notice: the encounter comes back as it was (under a new number).
  const remove = async (e: Row) => {
    try {
      const full = await api.get<Row & Record<string, unknown>>(`/api/encounters/${e.id}`);
      await api.del(`/api/encounters/${e.id}`);
      void reload();
      toast(`Deleted ${e.title}.`, 'ok', {
        label: 'Undo',
        run: () => {
          const { id: _id, updated_at: _u, created_at: _c, ...rest } = full;
          void api
            .post('/api/encounters', rest)
            .then(() => reload())
            .catch((x: Error) => toast(`Couldn't bring ${e.title} back: ${x.message}`, 'danger'));
        },
      });
    } catch (x) {
      toast(`Couldn't delete ${e.title}: ${(x as Error).message}`, 'danger');
      void reload();
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Encounters"
        subtitle={liveId ? 'A session is live: its fights and the prepared ones open on the live page.' : 'Fights prepared ahead and fights run. Each opens in the tracker.'}
        actions={
          activeCampaignId ? (
            <button className="btn-primary" onClick={create}>
              <Plus size={14} /> New encounter
            </button>
          ) : null
        }
      />
      {!activeCampaignId ? (
        <Empty title="No active campaign">
          <Link to="/campaigns" className="text-arcane underline">
            Create or choose a campaign
          </Link>{' '}
          first.
        </Empty>
      ) : error && !data ? (
        <LoadProblem error={error} retry={reload} what="encounters" />
      ) : !rows ? (
        <Loading />
      ) : (
        <Card flush>
          <DataTable
            rows={rows}
            rowKey={(e) => e.id}
            empty={<Empty compact title="No encounters yet." />}
            columns={[
              {
                key: 'title',
                label: 'Encounter',
                sortable: true,
                render: (e) => (
                  <Link className="hover:text-gold" to={href(e)}>
                    <Swords size={13} className="inline mr-1" aria-hidden />
                    {e.title}
                    <span className="text-dim"> · {encounterWhere(e, sessionNo)}</span>
                  </Link>
                ),
              },
              {
                key: 'status',
                label: 'Status',
                sortable: true,
                render: (e) => (
                  <span className="text-dim">
                    {e.status === 'running' ? `running, round ${e.round}` : e.status}
                    {e.combatants.length ? ` · ${e.combatants.length} ${e.combatants.length === 1 ? 'combatant' : 'combatants'}` : ''}
                  </span>
                ),
              },
              {
                key: 'del',
                label: <span className="sr-only">Delete</span>,
                align: 'right',
                render: (e) => (
                  <button className="btn-ghost" onClick={() => void remove(e)} aria-label={`Delete ${e.title}`} title="Delete">
                    <Trash2 size={13} />
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}
    </div>
  );
}
