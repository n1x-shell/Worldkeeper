/**
 * The GM's control for the table display (v0.9.9): what the screen at the table shows, and where to open it. The
 * display can only show what players may see, so the choices are the maps players see and the campaign's handouts
 * (showing one gives it to the players, as handing it out does). A record's picture is put up from the record's page.
 */
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, MonitorPlay } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { onServerChange } from '../player/changes';
import { toggleTable, useTableOpen } from '../lib/table';
import { toast } from './ui';
import { copyText } from '../lib/report';

/** `reveal`: show the map or the picture (and its record) to this campaign's players as it goes up (1.1.30). */
type Display = { kind: 'title' } | { kind: 'map'; map_id: number; nofog?: boolean; reveal?: boolean } | { kind: 'handout'; handout_id: number } | { kind: 'picture'; image_id: number; reveal?: boolean };
interface Options {
  display: Display;
  /** For a map on the display: its places, how many the party has found, and whether the display darkens the rest. */
  found: { places: number; found: number; dark: boolean } | null;
  /** `battle_map`: made from a place's battle map, so never fogged (1.1.30). */
  maps: { id: number; name: string; battle_map?: boolean }[];
  handouts: { id: number; title: string; pushed_at: string | null }[];
}
interface Handbook {
  code: string;
  addresses: string[];
  port: number;
  table_open?: boolean;
}

/** Said on this page when the display (or a handout it may show) changes, so every list of it is read again at once. */
const CHANGED = 'wk:table-display';
export const sayDisplayChanged = () => window.dispatchEvent(new Event(CHANGED));

/** What the display shows and what can go on it, read again whenever it changes, here or elsewhere. */
export function useDisplay(campaignId: number) {
  const got = useApi<Options>(`/api/campaigns/${campaignId}/display`);
  const { reload } = got;
  useEffect(() => {
    const again = () => void reload();
    window.addEventListener(CHANGED, again);
    const stop = onServerChange('/api/events', again);
    return () => {
      window.removeEventListener(CHANGED, again);
      stop();
    };
  }, [reload]);
  return got;
}

/** Put something on the table display; says why not when it can't be shown. */
export async function showOnDisplay(campaignId: number, display: Display, what: string) {
  try {
    await api.put(`/api/campaigns/${campaignId}/display`, display);
    sayDisplayChanged();
    toast(`${what} is on the table display`, 'ok');
    return true;
  } catch (x) {
    toast((x as Error).message, 'danger');
    return false;
  }
}

export function TableDisplayControl({ campaignId }: { campaignId: number }) {
  const { data } = useDisplay(campaignId);
  const { data: book } = useApi<Handbook>(`/api/campaigns/${campaignId}/handbook`);
  const tableOpen = useTableOpen() ?? !!book?.table_open;
  if (!data) return null;
  const d = data.display;
  const set = (next: Display, what: string) => void showOnDisplay(campaignId, next, what);
  const noFog = d.kind === 'map' && !!d.nofog;
  const battleMap = d.kind === 'map' && !!data.maps.find((m) => m.id === d.map_id)?.battle_map;
  const f = data.found;
  const now =
    d.kind === 'title'
      ? 'The title card'
      : d.kind === 'map'
        ? `The map: ${data.maps.find((m) => m.id === d.map_id)?.name ?? 'one players can no longer see'}`
        : d.kind === 'handout'
          ? `The handout: ${data.handouts.find((h) => h.id === d.handout_id)?.title ?? 'one since removed'}`
          : 'A record’s picture';
  const path = book ? `/player/c/${book.code}/table` : '/player/table';
  const address = book ? `http://${book.addresses[0] ?? 'localhost'}:${book.port}${path}` : '';
  return (
    <div className="space-y-2 text-sm" data-testid="table-display-control">
      <p className="text-xs text-dim">A screen at the table (a television, a second monitor): what you choose here, with the turn order and the table’s rolls beside it. It only ever shows what players may see.</p>
      <div className="flex flex-wrap items-center gap-2">
        <MonitorPlay size={15} className="text-gold" aria-hidden />
        <span>
          Showing: <b>{now}</b>
        </span>
        <a className="btn ml-auto text-xs" href={path} target="_blank" rel="noreferrer" title="Opens the display in a new window: drag it to the second screen and press Full screen">
          <ExternalLink size={13} /> Open the display
        </a>
      </div>
      {d.kind === 'map' && battleMap && <p className="text-xs text-dim">A battle map: shown whole, with no fog.</p>}
      {d.kind === 'map' && f && !battleMap && (
        <div className="space-y-1.5 rounded-md border border-line/70 px-2.5 py-2 text-xs">
          {f.dark && !noFog && f.places > 0 && f.found * 4 < f.places && (
            <p className="text-dim" data-testid="display-fog-note">
              Players have found <span className="num">{f.found}</span> of <span className="num">{f.places}</span> places on this map, so most of it shows dark.{' '}
              <Link className="text-arcane hover:underline" to={`/atlas/explore/${d.map_id}`}>
                Mark places found
              </Link>
            </p>
          )}
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="check" checked={noFog} onChange={(e) => set({ kind: 'map', map_id: d.map_id, nofog: e.target.checked }, e.target.checked ? 'The whole map' : 'The map with its fog')} />
            Show the whole map (no fog) on the screen
          </label>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-dim">Show:</span>
        <button className={d.kind === 'title' ? 'btn-primary text-xs' : 'btn text-xs'} onClick={() => set({ kind: 'title' }, 'The title card')}>
          Title card
        </button>
        <select
          className="input w-auto max-w-56 py-1 text-xs"
          aria-label="Show a map"
          value={d.kind === 'map' ? d.map_id : ''}
          onChange={(e) => e.target.value && set({ kind: 'map', map_id: Number(e.target.value), nofog: noFog }, data.maps.find((m) => m.id === Number(e.target.value))?.name ?? 'The map')}
        >
          <option value="">{data.maps.length ? 'A map…' : 'No maps shown to players yet'}</option>
          {data.maps.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <select
          className="input w-auto max-w-56 py-1 text-xs"
          aria-label="Show a handout"
          value={d.kind === 'handout' ? d.handout_id : ''}
          onChange={(e) => e.target.value && set({ kind: 'handout', handout_id: Number(e.target.value) }, data.handouts.find((h) => h.id === Number(e.target.value))?.title ?? 'The handout')}
        >
          <option value="">{data.handouts.length ? 'A handout…' : 'No handouts yet'}</option>
          {data.handouts.map((h) => (
            <option key={h.id} value={h.id}>
              {h.title}
              {h.pushed_at ? '' : ' (gives it to the players)'}
            </option>
          ))}
        </select>
      </div>
      {/* A map hidden from players is not offered at all (1.1.30 left it unsaid): where to show one. */}
      <p className="text-xs text-dim" data-testid="display-maps-note">
        Only maps players can see are listed. To list another, show it to players in the{' '}
        <Link className="text-arcane underline" to="/atlas">
          Atlas
        </Link>
        .
      </p>
      {book && (
        <div className="text-xs text-dim space-y-1">
          <p>For a screen with its own browser{tableOpen ? '' : ', once the table is open'}:</p>
          {/* The address breaks anywhere, so it stays inside a narrow card (layout-16), with a button to copy it. */}
          <div className="flex items-start gap-2">
            <span className="num select-all text-ink/90 break-all min-w-0">{address}</span>
            <button
              className="btn shrink-0 py-0.5 text-xs"
              onClick={async () => {
                const ok = await copyText(address);
                toast(ok ? 'Address copied.' : 'Could not copy: select the address and copy it by hand.', ok ? 'ok' : 'danger');
              }}
              aria-label="Copy the display’s address"
            >
              <Copy size={12} /> Copy
            </button>
          </div>
          <p>A record’s picture is put up from the record’s page, under the picture; a battle map from its own page.</p>
        </div>
      )}
      {book && !tableOpen && (
        <button className="btn text-xs" onClick={() => void toggleTable(true)}>
          Open the table
        </button>
      )}
    </div>
  );
}
