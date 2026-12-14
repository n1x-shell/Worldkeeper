/**
 * A campaign's handbook address on the table server (docs/LIBRARIES_PLAN.md §2.3): the code, the address on this
 * computer's network, a QR code to scan at the table, and a new code when the old one has gone too far.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Copy, Radio, RefreshCw } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { useAppState } from '../lib/store';
import { toggleTable, useTableOpen } from '../lib/table';
import { qrMatrix, qrSvgPath } from '@shared/qr';
import { Card, Check, ask, toast } from './ui';

interface Handbook {
  code: string;
  addresses: string[];
  port: number;
  /** Whether the table (the player-only server on the network) is open. */
  table_open?: boolean;
  /** Whether the table answers only campaign addresses (not the plain /player). */
  addresses_only?: boolean;
}

/** A QR code, drawn as one SVG path (dark on white, whatever the theme, so phones can read it). */
export function QrCode({ text, size = 168, label }: { text: string; size?: number; label: string }) {
  const qr = useMemo(() => qrSvgPath(qrMatrix(text)), [text]);
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" className="rounded-xs">
      <rect width={qr.size} height={qr.size} fill="#fff" />
      <path d={qr.path} fill="#000" />
    </svg>
  );
}

/** The players' address of a campaign's handbook, on the first of this computer's addresses unless another is picked. */
const handbookUrl = (h: Handbook, host?: string | null) => `http://${host ?? h.addresses[0] ?? 'localhost'}:${h.port}/player/c/${h.code}`;

/** The element id of the campaign overview's handbook card; /campaign?show=table scrolls to it. */
export const HANDBOOK_CARD_ID = 'players-handbook';

export function HandbookAddress({ campaignId, title }: { campaignId: number; title: string }) {
  const { data, setData } = useApi<Handbook>(`/api/campaigns/${campaignId}/handbook`);
  const [pick, setPick] = useState<string | null>(null);
  // The table can be opened or closed from the top bar or the Live page too: follow it.
  const tableOpen = useTableOpen();
  const loc = useLocation();
  const shown = !!data;
  useEffect(() => {
    if (!shown || new URLSearchParams(loc.search).get('show') !== 'table') return;
    document.getElementById(HANDBOOK_CARD_ID)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [shown, loc.search, loc.key]);
  if (!data) return null;
  const host = pick ?? data.addresses[0] ?? 'localhost';
  const url = handbookUrl(data, host);
  const isOpen = tableOpen ?? !!data.table_open;
  return (
    <Card title="The players’ handbook" className="space-y-2 scroll-mt-4" id={HANDBOOK_CARD_ID}>
      <p className="text-xs text-dim">
        {title}’s own handbook on the table server: what’s common knowledge, and what this group has learned. Nothing another campaign learned. Open the table, then players on your network open the
        address or scan the code.
      </p>
      <div className="flex flex-wrap items-center gap-2 text-xs" data-testid="table-status">
        <span className={`inline-block h-2 w-2 rounded-full ${isOpen ? 'bg-ok' : 'bg-dim/50'}`} aria-hidden />
        <span className={isOpen ? 'text-ok' : 'text-dim'}>{isOpen ? 'The table is open' : 'The table is closed'}</span>
        <button
          className={isOpen ? 'btn-ghost text-xs ml-auto' : 'btn text-xs ml-auto'}
          onClick={async () => {
            const open = await toggleTable(!isOpen);
            if (open != null) setData({ ...data, table_open: open });
          }}
        >
          {isOpen ? 'Close the table' : 'Open the table'}
        </button>
      </div>
      <Check
        checked={!!data.addresses_only}
        onChange={async (on) => {
          await api.put('/api/settings', { table_addresses_only: on ? 'on' : 'off' });
          setData({ ...data, addresses_only: on });
        }}
        hint="With two groups playing at once: the table's plain address shows no campaign, so no one lands in another group's handbook. A character's link still finds its campaign."
      >
        <span className="text-xs">Only campaign addresses on the table</span>
      </Check>
      <div className="flex flex-wrap items-start gap-3">
        <QrCode text={url} label={`QR code for ${url}`} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="text-xs text-dim">Code</div>
          <div className="font-mono text-lg tracking-[0.2em] text-gold" data-testid="handbook-code">
            {data.code}
          </div>
          {data.addresses.length > 1 && (
            <select className="input text-xs" aria-label="This computer’s address" value={host} onChange={(e) => setPick(e.target.value)}>
              {data.addresses.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          )}
          <div className="text-xs break-all" data-testid="handbook-url">
            {url}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              className="btn text-xs"
              onClick={() => {
                void navigator.clipboard?.writeText(url);
                toast('Address copied', 'ok');
              }}
            >
              <Copy size={12} /> Copy
            </button>
            <button
              className="btn-ghost text-xs"
              onClick={async () => {
                if (!(await ask({ body: `Give ${title}’s handbook a new code? The old address and QR code stop working.`, danger: true, confirmLabel: 'New code' }))) return;
                setData(await api.post<Handbook>(`/api/campaigns/${campaignId}/handbook/new-code`, {}));
                toast('New code made', 'ok');
              }}
            >
              <RefreshCw size={12} /> New code
            </button>
          </div>
        </div>
      </div>
      <p className="text-xs text-dim">
        For players away from your table:{' '}
        <Link to="/publish" className="text-arcane underline">
          Publish the handbook online
        </Link>
        .
      </p>
    </Card>
  );
}

/** Is the table open, and the active campaign's handbook (its address), for the controls below. */
function useTable(when = true) {
  const open = useTableOpen();
  const { activeCampaignId } = useAppState();
  const { data: book } = useApi<Handbook>(when && activeCampaignId ? `/api/campaigns/${activeCampaignId}/handbook` : null);
  return { open, campaignId: activeCampaignId, book };
}

/**
 * The table control (1.1.17; UX review 2.3): "Table closed" in grey or "Table open" in green, opening a small panel
 * that opens the table, or shows the players' address, its QR code, Copy and Close (which asks). In the top bar
 * always, and on the Live page.
 */
export function TableControl({ size = 'bar', align = 'right' }: { size?: 'bar' | 'page'; align?: 'left' | 'right' }) {
  const [shown, setShown] = useState(false);
  const { open, campaignId, book } = useTable(shown);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  useEffect(() => {
    if (!shown) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setShown(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setShown(false);
      button.current?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [shown]);
  const words = open ? 'Table open' : 'Table closed';
  const url = book ? handbookUrl(book) : null;
  return (
    <div className="relative" ref={box}>
      <button
        ref={button}
        className={`${size === 'bar' ? 'btn-ghost' : 'btn h-10'} ${open ? 'text-ok' : 'text-dim'} ${shown ? 'bg-gold/10' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={shown}
        aria-controls={shown ? panelId : undefined}
        aria-label={`${words}: players’ handbook`}
        title={open ? 'The table is open: players on your network can reach the handbook' : 'The table is closed: players can’t reach the handbook'}
        onClick={() => setShown(!shown)}
        data-testid="table-control"
      >
        <Radio size={size === 'bar' ? 16 : 14} aria-hidden />
        <span className={size === 'bar' ? 'hidden xl:inline whitespace-nowrap' : 'whitespace-nowrap'}>{words}</span>
      </button>
      {shown && (
        <div
          id={panelId}
          role="dialog"
          aria-label="The table"
          className={`absolute top-full mt-1 z-1900 w-80 max-w-[calc(100vw-2rem)] panel elev-2 p-3 space-y-2.5 text-sm text-ink text-left ${align === 'right' ? 'right-0' : 'left-0'}`}
          data-testid="table-popover"
        >
          <div className="flex items-center gap-2 text-xs">
            <span className={`inline-block h-2 w-2 rounded-full ${open ? 'bg-ok' : 'bg-dim/50'}`} aria-hidden />
            <span className={open ? 'text-ok' : 'text-dim'}>{open ? 'The table is open' : 'The table is closed'}</span>
          </div>
          {!campaignId ? (
            <p className="text-xs text-dim">
              No active campaign: the table shows the active campaign’s handbook.{' '}
              <Link to="/campaigns" className="text-arcane underline" onClick={() => setShown(false)}>
                Choose or start a campaign
              </Link>
              .
            </p>
          ) : !open ? (
            <p className="text-xs text-dim">
              Opening the table lets players on this computer’s network open the campaign’s handbook on their phones: what’s common knowledge, what the group has learned, and their own characters.
            </p>
          ) : url ? (
            <div className="space-y-2">
              <div className="flex justify-center">
                <QrCode text={url} size={152} label={`QR code for ${url}`} />
              </div>
              <div className="text-xs text-dim">The players’ address</div>
              <div className="num text-xs break-all select-all" data-testid="table-popover-url">
                {url}
              </div>
            </div>
          ) : (
            <p className="text-xs text-dim">Finding the players’ address…</p>
          )}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {open && url && (
              <button
                className="btn text-xs"
                onClick={() => {
                  void navigator.clipboard?.writeText(url);
                  toast('Address copied', 'ok');
                }}
              >
                <Copy size={12} /> Copy
              </button>
            )}
            {open ? (
              <button className="btn-ghost text-xs" onClick={() => void toggleTable(false)}>
                Close the table
              </button>
            ) : (
              <button className="btn-primary text-xs" onClick={() => void toggleTable(true)}>
                Open the table
              </button>
            )}
            {campaignId != null && (
              <Link to={`/campaign?show=table`} className="ml-auto text-xs text-arcane hover:text-gold" onClick={() => setShown(false)}>
                Handbook and links
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** One line for the Live page before a session: whether players can reach the handbook, with the switch or the address. */
export function TablePlayersLine() {
  const { open, campaignId, book } = useTable();
  if (open == null) return null;
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-dim" data-testid="table-players-line">
      <Radio size={14} className={open ? 'text-ok' : ''} aria-hidden />
      {open ? (
        <>
          <span>Players: the table is open</span>
          {campaignId != null && book && <span className="num text-xs text-ink/90 select-all break-all">{handbookUrl(book)}</span>}
        </>
      ) : (
        <>
          <span>Players: the table is closed</span>
          <button className="btn text-xs" onClick={() => void toggleTable(true)}>
            Open the table
          </button>
        </>
      )}
    </p>
  );
}
