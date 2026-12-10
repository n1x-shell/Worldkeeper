/**
 * What the GM hands the players, and whether they can reach it (1.1.17, UX review 2.3): a notice where something is
 * given while the table is closed, and each character's own link, copied as the whole address with a QR code to scan.
 */
import { useEffect, useState } from 'react';
import { Copy, QrCode as QrIcon, Radio } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { toggleTable, useTableOpen } from '../lib/table';
import { QrCode } from './HandbookAddress';
import { Card, Modal, toast } from './ui';

/** Shown in place after giving something while the table is closed: nobody can see it yet. Gone once the table opens. */
export function TableClosedNotice({ className = '' }: { className?: string }) {
  const open = useTableOpen();
  if (open !== false) return null;
  return (
    <div role="status" className={`flex flex-wrap items-center gap-2 rounded-md border border-warn/50 bg-warn/10 px-2.5 py-1.5 text-xs text-ink ${className}`} data-testid="table-closed-notice">
      <span className="flex-1 min-w-0">The table is closed, so no player can see this yet.</span>
      <button className="btn text-xs" onClick={() => void toggleTable(true)}>
        <Radio size={12} /> Open the table
      </button>
    </div>
  );
}

interface Handbook {
  code: string;
  addresses: string[];
  port: number;
}

/** The campaign's handbook address on the table server, and a character's own address under it. */
function useCharacterAddress(campaignId: number) {
  const { data } = useApi<Handbook>(`/api/campaigns/${campaignId}/handbook`);
  return data ? (code: string) => `http://${data.addresses[0] ?? 'localhost'}:${data.port}/player/c/${data.code}/me/${code}` : null;
}

function copyLink(url: string) {
  void navigator.clipboard?.writeText(url);
  toast('Link copied', 'ok');
}

/** A character's link: shown, copied whole, and a QR code to scan at the table. */
function LinkButtons({ url, name }: { url: string; name: string }) {
  const [qr, setQr] = useState(false);
  return (
    <>
      <button className="btn text-xs" onClick={() => copyLink(url)} aria-label={`Copy link: ${name}`}>
        <Copy size={12} /> Copy link
      </button>
      <button className="btn-ghost text-xs" onClick={() => setQr(true)} aria-label={`QR code: ${name}’s link`}>
        <QrIcon size={12} /> QR
      </button>
      {qr && (
        <Modal title={`${name}’s link`} onClose={() => setQr(false)}>
          <div className="flex flex-col items-center gap-3 text-center">
            <QrCode text={url} size={240} label={`QR code for ${url}`} />
            <p className="text-sm text-dim">The player scans this to open their own sheet. Only they and you can see it.</p>
            <div className="text-xs break-all">{url}</div>
            <button className="btn text-xs" onClick={() => copyLink(url)}>
              <Copy size={12} /> Copy link
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

/** Says the table is closed, with the button that opens it. Nothing while it's open. */
function ClosedLine() {
  const open = useTableOpen();
  if (open !== false) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-dim">
      The table is closed, so the link won’t open yet.
      <button className="btn text-xs" onClick={() => void toggleTable(true)}>
        <Radio size={12} /> Open the table
      </button>
    </span>
  );
}

/** In the "For the GM" band above a character's sheet: "Player's link: CODE [Copy link] [QR]". */
export function PlayerLinkBar({ campaignId, code, name }: { campaignId: number; code: string; name: string }) {
  const address = useCharacterAddress(campaignId);
  const url = address?.(code);
  return (
    <div className="space-y-1" data-testid="player-link">
      <span className="label">Player’s link</span>
      <div className="flex flex-wrap items-center gap-1.5">
        <b className="num text-gold tracking-widest" title={url}>
          {code}
        </b>
        {url && <LinkButtons url={url} name={name || 'This character'} />}
        <ClosedLine />
      </div>
    </div>
  );
}

/** On the campaign overview, by the handbook card: every character's link, so one screen hands out everything. */
export function PlayersLinksCard({ campaignId, characters }: { campaignId: number; characters: { id: number; name: string; kind: string }[] }) {
  const address = useCharacterAddress(campaignId);
  const [codes, setCodes] = useState<Record<number, string>>({});
  const ids = characters.map((c) => c.id).join(',');
  useEffect(() => {
    let live = true;
    void Promise.all(characters.map((c) => api.get<{ code: string }>(`/api/characters/${c.id}/page`).then((p) => [c.id, p.code] as const))).then((rows) => {
      if (live) setCodes(Object.fromEntries(rows));
    });
    return () => {
      live = false;
    };
    // Read again only when the characters themselves change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);
  if (!characters.length) return null;
  return (
    <Card title="Players’ links" className="space-y-2">
      <p className="text-xs text-dim">Each player’s own sheet on the table. Copy a link and send it, or show its QR code at the table.</p>
      <ClosedLine />
      <ul className="space-y-1.5">
        {characters.map((c) => {
          const code = codes[c.id];
          const url = code && address ? address(code) : null;
          return (
            <li key={c.id} className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="min-w-0 flex-1 truncate">{c.name || 'Unnamed'}</span>
              <span className="num text-xs text-gold tracking-widest">{code ?? '…'}</span>
              {url && <LinkButtons url={url} name={c.name || 'This character'} />}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/**
 * Beside a published recap (after-3): where players read it, that edits reach them as they are typed, and whether the
 * table is open, with its address to copy, or the button that opens it.
 */
export function RecapPublishedLine({ campaignId }: { campaignId: number }) {
  const open = useTableOpen();
  const { data } = useApi<Handbook>(`/api/campaigns/${campaignId}/handbook`);
  const url = data ? `http://${data.addresses[0] ?? 'localhost'}:${data.port}/player/c/${data.code}/recaps` : null;
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-gold/40 bg-gold/5 px-3 py-2 text-xs text-ink" data-testid="recap-published">
      <span>Players read it in their handbook, under Session Recaps. Edits go to them as you type.</span>
      {open === false ? (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          The table is closed, so no player can see it yet.
          <button className="btn text-xs" onClick={() => void toggleTable(true)}>
            <Radio size={12} /> Open the table
          </button>
        </span>
      ) : open && url ? (
        <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5">
          The table is open at <span className="break-all num">{url}</span>
          <button className="btn text-xs" onClick={() => copyLink(url)} aria-label="Copy the recaps address">
            <Copy size={12} /> Copy
          </button>
        </span>
      ) : null}
    </div>
  );
}
