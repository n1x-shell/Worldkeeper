/**
 * The session log's lines for what players were told during play (1.1.20, live-15): "Players learned of Millbrook",
 * "Players learned: Millbrook, A first look", and, when the GM takes it back, "Players no longer know: Millbrook, A
 * first look". The recap reads them back, so writing and reading are kept together here.
 */

/** Who learned it: "Players", or, with two or more campaigns, "Players of Table B" or "All players". */
export function revealWho(campaignTitle: string | null, manyCampaigns: boolean) {
  if (!manyCampaigns) return 'Players';
  return campaignTitle ? `Players of ${campaignTitle}` : 'All players';
}

/** A line for the log: what they learned (sections, facts), or only that the record exists when there is nothing more. */
export function revealLine(who: string, name: string, told: string[], takenBack = false) {
  const verb = takenBack ? 'no longer know' : 'learned';
  return told.length ? `${who} ${verb}: ${name}, ${told.join('; ')}` : `${who} ${verb} of ${name}`;
}

export interface RevealLineRead {
  takenBack: boolean;
  /** Only that the record exists (or no longer). */
  recordOnly: boolean;
  /** What was told after the record's name, as written; empty when only the record. */
  told: string[];
}

/**
 * Read a reveal line back. `name` is the record's name, to take it off the front of what was told. Also reads the
 * lines written before 1.1.20 ("Revealed to players: record made known to players; section “Overview”; fact: ...").
 * Null when the text is neither.
 */
export function readRevealLine(text: string, name: string | null): RevealLineRead | null {
  const old = /^Revealed to [^:]+: ([\s\S]*)$/.exec(text);
  if (old) {
    const parts = old[1].split('; ');
    const told = parts.filter((n) => !/^record (made known to|hidden from) /.test(n)).map((n) => n.replace(/^fact: /, ''));
    return { takenBack: parts.some((n) => n.startsWith('record hidden from ')) && !told.length, recordOnly: !told.length, told };
  }
  const m = /^(?:Players|All players|Players of .+?) (learned|no longer know)(:| of) ([\s\S]*)$/.exec(text);
  if (!m) return null;
  const takenBack = m[1] === 'no longer know';
  if (m[2] === ' of') return { takenBack, recordOnly: true, told: [] };
  let rest = m[3];
  if (name && rest.startsWith(`${name}, `)) rest = rest.slice(name.length + 2);
  else {
    const comma = rest.indexOf(', ');
    if (comma >= 0) rest = rest.slice(comma + 2);
  }
  return { takenBack, recordOnly: false, told: rest.split('; ').filter(Boolean) };
}
