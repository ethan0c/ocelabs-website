import Link from 'next/link';
import ProposalView from '@/components/ProposalView';
import { computeQuote } from '@/lib/pricing';
import { buildProposal, quoteWithProposalEdits } from '@/lib/proposal';
import { leadQuote, proposalLink, quoteSummary, type leadDetail } from '@/lib/studio';
import { relDay } from '@/components/studio/when';
import Action from '../Action';
import ProposalEditor from '../proposal/ProposalEditor';

type Detail = NonNullable<Awaited<ReturnType<typeof leadDetail>>>;

const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

/*
 * The proposal: its words (saved as you go), a preview exactly as the client
 * sees it, and the send. The email that carries it is edited with the words,
 * under "Proposal email".
 */
export default function ProposalTab({ d, preview, now }: { d: Detail; preview: boolean; now: Date }) {
  const { lead, proposals } = d;
  const id = lead.id;
  const quote = leadQuote(lead);
  const live = proposals.find((p) => p.status === 'sent');
  const signed = proposals.find((p) => p.status === 'signed');

  if (!quote) {
    return (
      <section className="card">
        <h2 className="qt-label">No quote yet</h2>
        <p>
          The proposal is written around the quote. <Link className="ulink" href={`/studio/leads/${id}?tab=quote`}>Build it in the Quote tab</Link>; it saves as you go.
        </p>
      </section>
    );
  }

  const q = computeQuote(quote);
  const generated = buildProposal(q);
  let editedQuote = q;
  try {
    editedQuote = quoteWithProposalEdits(q, lead.proposalEdits);
  } catch {
    /* A schedule that no longer adds up: the editor shows it for correction. */
  }
  const edited = buildProposal(editedQuote, now, lead.proposalEdits);
  const s = quoteSummary(lead.quote, lead.proposalEdits);
  const base = `/studio/leads/${id}?tab=proposal`;

  return (
    <div className="prop-tab">
      <section className="card prop-send">
        <div>
          <h2 className="qt-label">{signed ? 'Signed' : live ? 'Out with the client' : 'Ready to send'}</h2>
          {signed ? (
            <p>
              Signed by {signed.signerName} {signed.signedAt ? relDay(signed.signedAt, now) : ''}. <a className="ulink" href={proposalLink(signed.token)}>Their page</a>
            </p>
          ) : live ? (
            <p>
              Sent {live.sentAt ? relDay(live.sentAt, now) : '—'}
              {live.viewedAt ? `, opened ${relDay(live.viewedAt, now)}` : ', not opened yet'}. Held until {day.format(live.expiresAt)}.{' '}
              <a className="ulink" href={proposalLink(live.token)}>Their page</a>
            </p>
          ) : (
            <p>
              {s?.total} · {s?.pkg} · {s?.weeks}. Read it in Preview, then send.
            </p>
          )}
        </div>
        {!signed && (
          <Action
            id={id}
            action="proposal"
            label={live ? 'Send a new version' : 'Send proposal (Email C)'}
            primary
            confirm={live ? 'This replaces the proposal they have with a fresh one. Continue?' : undefined}
          />
        )}
      </section>

      <div className="prop-tab-bar">
        <nav className="seg-links" aria-label="Proposal view">
          <Link href={base} aria-current={!preview ? 'page' : undefined} scroll={false}>
            Words
          </Link>
          <Link href={`${base}&view=preview`} aria-current={preview ? 'page' : undefined} scroll={false}>
            Preview
          </Link>
        </nav>
        <a className="btn btn--sm" href={`/studio/leads/${id}/proposal/pdf`}>
          PDF
        </a>
      </div>

      {preview ? (
        <div className="prop-preview">
          <ProposalView pr={edited} />
        </div>
      ) : (
        <ProposalEditor
          id={id}
          generated={generated}
          quote={q}
          edits={lead.proposalEdits ?? null}
          emailContext={{
            name: lead.name,
            company: quote.client || 'your project',
            signer: process.env.STUDIO_SIGNER || 'The OCE Labs team',
            bookingLink: process.env.CAL_LINK || 'https://cal.com/ocelabs/intro',
            validUntil: generated.validUntil,
            questionnaireDone: Boolean(lead.questionnaireAt),
          }}
        />
      )}

      {proposals.length > 0 && (
        <details className="now-more">
          <summary>Every version sent ({proposals.length})</summary>
          <ul className="studio-list">
            {proposals.map((p) => (
              <li key={p.id}>
                <span>
                  {p.status} · {day.format(p.createdAt)} · held until {day.format(p.expiresAt)}
                  {p.viewedAt ? ` · viewed ${day.format(p.viewedAt)}` : ''}
                  {p.signedAt ? ` · signed by ${p.signerName}` : ''}
                </span>
                <span className="studio-list-links">
                  <a className="ulink" href={proposalLink(p.token)}>link</a>
                  <a className="ulink" href={`/p/${p.token}/pdf`}>pdf</a>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
