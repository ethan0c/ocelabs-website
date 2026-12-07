import Link from 'next/link';

const when = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

const EMAIL: Record<string, string> = {
  A: 'Booking link (A)',
  A2: 'Booking nudge (A2)',
  B: 'Recap and questionnaire (B)',
  Qnudge: 'Questionnaire nudge',
  C: 'Proposal (C)',
  C5: 'Proposal nudge, day 5',
  C12: 'Proposal nudge, day 12',
  D: 'Signed, welcome (D)',
  E: 'Kickoff (E)',
  G: 'Final invoice (G)',
  H: 'Handover (H)',
  J: 'Retainer started (J)',
  Jend: 'Retainer ended',
};

/** An event as a line we'd read; anything unknown shows its raw name. */
function label(kind: string) {
  const [head, a, b] = kind.split(':');
  if (head === 'email') return b === 'skipped' ? `${EMAIL[a] ?? a}: logged, Gmail not connected` : `Sent ${EMAIL[a] ?? a}`;
  if (head === 'draft') return `Drafted in Gmail: ${a === 'F' ? `Friday update, week ${b}` : a === 'I' ? 'fix-period email' : a}`;
  if (head === 'skip') return `Skipped ${EMAIL[a] ?? a}`;
  if (head === 'unskip') return `Put back ${EMAIL[a] ?? a}`;
  if (head === 'stage') return `Moved to ${a.replace(/_/g, ' ')}`;
  if (kind === 'quote:saved') return 'Quote saved';
  return kind;
}

/** The record, newest first. */
export default function Activity({ log, all, id }: { log: Array<{ id: number; kind: string; at: Date; detail: Record<string, unknown> | null }>; all: boolean; id: string }) {
  const shown = all ? log : log.slice(0, 20);
  return (
    <section className="card">
      <h2 className="qt-label">Activity</h2>
      <ul className="studio-log">
        {shown.map((e) => (
          <li key={e.id}>
            <span className="tbl-sub">{when.format(e.at)}</span>
            <span>{label(e.kind)}</span>
            {e.detail && 'error' in e.detail && <span className="tbl-sub">{String(e.detail.error)}</span>}
            {e.detail && 'reason' in e.detail && <span className="tbl-sub">{String(e.detail.reason)}</span>}
          </li>
        ))}
      </ul>
      {!all && log.length > 20 && (
        <Link className="ulink ulink--muted" href={`/studio/leads/${id}?tab=activity&all=1`} scroll={false}>
          Show all {log.length}
        </Link>
      )}
    </section>
  );
}
