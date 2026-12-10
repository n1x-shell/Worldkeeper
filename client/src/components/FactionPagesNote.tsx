import { Link } from 'react-router-dom';

const PAGES = {
  agendas: { to: '/agendas', name: 'Faction Agendas', does: 'what each faction is doing in this campaign' },
  web: { to: '/campaign/faction-web', name: 'Faction Web', does: 'who is allied with whom, and who the players know of' },
  standing: { to: '/campaign/standing', name: 'Faction Standing', does: "the party's Renown with each faction" },
} as const;

/** One line on each of the three faction pages, saying what the other two are for (campaign-11). */
export function FactionPagesNote({ here }: { here: keyof typeof PAGES }) {
  const others = (Object.keys(PAGES) as (keyof typeof PAGES)[]).filter((k) => k !== here);
  return (
    <p className="text-sm text-dim">
      {others.map((k, i) => (
        <span key={k}>
          {i > 0 && '; '}
          <Link to={PAGES[k].to} className="text-arcane hover:text-gold">
            {PAGES[k].name}
          </Link>
          {i === 0 ? ' shows ' : ', '}
          {PAGES[k].does}
        </span>
      ))}
      .
    </p>
  );
}
