import Link from 'next/link';
import type { Upcoming } from '@/lib/flow';
import { phaseOf } from '@/lib/flow';
import { computeQuote, usd } from '@/lib/pricing';
import { proposalLink, questionnaireLink, quoteSummary, retainerDashboard, type leadDetail } from '@/lib/studio';
import { relDay, relWhen } from '@/components/studio/when';
import Reveal, { RevealList } from '@/components/studio/Reveal';
import Action from '../Action';
import EmailDraft from '../EmailDraft';
import RecapForm from '../RecapForm';

type Detail = NonNullable<Awaited<ReturnType<typeof leadDetail>>>;

const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

/*
 * The one thing to do in this phase, and what the studio does by itself.
 * Every email a button here sends opens as a draft first.
 */
export default function Now({ d, upcoming, gmail, now }: { d: Detail; upcoming: Upcoming[]; gmail: boolean; now: Date }) {
  const { lead, log, proposals, payments } = d;
  const id = lead.id;
  const phase = phaseOf(lead.stage);
  const q = quoteSummary(lead.quote, lead.proposalEdits);
  const sentA = log.find((e) => e.kind === 'email:A');
  const live = proposals.find((p) => p.status === 'sent');
  const signed = proposals.find((p) => p.status === 'signed');
  const signedCustom = signed?.edits?.payments?.length ? signed : null;
  const deposit = payments.find((p) => p.stageIndex === 0);
  const tab = (t: string) => `/studio/leads/${id}?tab=${t}`;

  return (
    <div className="now">
      <div className="now-main">
        <Reveal show={Boolean((lead.summary || lead.message) && (phase === 'inquiry' || phase === 'call'))}>
        {(lead.summary || lead.message) && (phase === 'inquiry' || phase === 'call') && (
          <section className="card">
            <h2 className="qt-label">What they want</h2>
            {lead.summary && <p className="studio-summary">{lead.summary}</p>}
            {lead.message && <p className="studio-msg">{lead.message}</p>}
          </section>
        )}
        </Reveal>

        <Reveal show={Boolean(phase === 'inquiry')}>
        {phase === 'inquiry' && (
          <section className="card">
            <h2 className="qt-label">Get a call booked</h2>
            {!sentA ? (
              <EmailDraft id={id} kind="emailA" gmail={gmail} send="Send Email A">
                <p>Reply with the booking link (Email A).</p>
                <div className="field field--inline">
                  <label htmlFor="topic">What they wrote about</label>
                  <input id="topic" name="topic" type="text" placeholder="a site for the dental practice (blank: written from their message)" />
                </div>
              </EmailDraft>
            ) : (
              <>
                <p>
                  Booking link sent {relDay(sentA.at, now)}. Waiting for them to pick a time; Cal.com bookings land here on their own.
                </p>
                {!log.some((e) => e.kind === 'email:A2') && (
                  <EmailDraft id={id} kind="emailA2" gmail={gmail} write="Nudge them now (A2)" send="Send the nudge" quiet />
                )}
              </>
            )}
            <CallTime id={id} callAt={lead.callAt} />
          </section>
        )}
        </Reveal>

        <Reveal show={Boolean(phase === 'call')}>
        {phase === 'call' && (
          <section className="card">
            <h2 className="qt-label">
              Call {lead.callAt ? relWhen(lead.callAt, now) : ''} · then the recap
            </h2>
            <RecapForm id={id} saved={lead.questionnaire ?? {}} gmail={gmail} />
            <CallTime id={id} callAt={lead.callAt} />
          </section>
        )}
        </Reveal>

        <Reveal show={Boolean(phase === 'quote')}>
        {phase === 'quote' && (
          <section className="card">
            <h2 className="qt-label">{lead.questionnaireAt ? 'Questionnaire is back' : 'Waiting on the questionnaire'}</h2>
            {lead.questionnaireAt ? (
              <p>
                Returned {relDay(lead.questionnaireAt, now)}. Answers are in the <Link className="ulink" href={tab('client')}>Client</Link> tab and in the quote&rsquo;s description.
              </p>
            ) : (
              lead.questionnaireToken && (
                <p className="tbl-sub">
                  Their link: <a className="ulink" href={questionnaireLink(lead.questionnaireToken)}>{questionnaireLink(lead.questionnaireToken)}</a>
                </p>
              )
            )}
            <QuoteLine q={q} />
            <div className="act-row">
              <Link className={`btn${q ? '' : ' btn--primary'}`} href={tab('quote')}>
                {q ? 'Open quote' : 'Price it'}
              </Link>
              {q && (
                <Link className="btn btn--primary" href={tab('proposal')}>
                  Review and send proposal
                </Link>
              )}
            </div>
          </section>
        )}
        </Reveal>

        <Reveal show={Boolean(phase === 'proposal')}>
        {phase === 'proposal' && (
          <section className="card">
            <h2 className="qt-label">Proposal out</h2>
            {live ? (
              <p>
                Sent {live.sentAt ? relDay(live.sentAt, now) : '—'}
                {live.viewedAt ? `, opened ${relDay(live.viewedAt, now)}` : ', not opened yet'}. Held until {day.format(live.expiresAt)}.{' '}
                <a className="ulink" href={proposalLink(live.token)}>Their page</a>
              </p>
            ) : (
              <p className="tbl-sub">No proposal is out. Send one from the Proposal tab.</p>
            )}
            <QuoteLine q={q} />
            <div className="act-row">
              <Link className="btn" href={tab('proposal')}>
                {live ? 'Change and resend' : 'Send proposal'}
              </Link>
            </div>
          </section>
        )}
        </Reveal>

        <Reveal show={Boolean(['signed', 'kickoff'].includes(lead.stage))}>
        {['signed', 'kickoff'].includes(lead.stage) && (
          <section className="card">
            <h2 className="qt-label">Kickoff starts by itself when all four are in</h2>
            <ul className="studio-check">
              {[
                { label: 'Deposit paid', done: deposit?.status === 'paid' },
                { label: 'Questionnaire returned', done: Boolean(lead.questionnaireAt) },
                { label: 'Brand files received', done: Boolean(lead.brandFilesAt), action: 'brandFiles' },
                { label: 'Existing copy received', done: Boolean(lead.copyAt), action: 'copy' },
              ].map((k) => (
                <li key={k.label} data-done={k.done || undefined}>
                  <span>
                    {k.done ? '✓' : '○'} {k.label}
                  </span>
                  {!k.done && k.action && <Action id={id} action={k.action} label="Mark received" small />}
                </li>
              ))}
            </ul>
          </section>
        )}
        </Reveal>

        <Reveal show={Boolean(['building', 'review'].includes(lead.stage))}>
        {['building', 'review'].includes(lead.stage) && (
          <section className="card">
            <h2 className="qt-label">Build</h2>
            <p className="tbl-sub">
              Kickoff {lead.kickoffAt ? day.format(lead.kickoffAt) : '—'} · launch {lead.launchAt ? day.format(lead.launchAt) : '—'}
            </p>
            <ol className="steps">
              <li data-done={Boolean(lead.designApprovedAt) || undefined}>
                <span>Design approved{lead.designApprovedAt ? ` ${relDay(lead.designApprovedAt, now)}` : ''}</span>
                {!lead.designApprovedAt && <Action id={id} action="designApproved" label="Mark approved" small />}
              </li>
              <li data-done={Boolean(lead.stagingApprovedAt) || undefined}>
                <span>Staging approved{lead.stagingApprovedAt ? ` ${relDay(lead.stagingApprovedAt, now)}` : ''}</span>
                {!lead.stagingApprovedAt &&
                  (signedCustom ? (
                    <Action id={id} action="stagingApproved" label="Mark approved" small>
                      <p className="tbl-sub">Custom schedule: send each invoice from Payments below.</p>
                    </Action>
                  ) : (
                    <EmailDraft id={id} kind="stagingApproved" gmail={gmail} write="Write Email G" send="Approve and send the final invoice">
                      <p className="tbl-sub">Sends the final invoice with Email G. Add any change orders first.</p>
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="field field--inline field--pair">
                          <input name={`co${n}`} type="text" placeholder={`Change order ${n} (optional)`} aria-label={`Change order ${n}`} />
                          <input name={`co${n}a`} type="number" min={0} placeholder="$" aria-label={`Change order ${n} amount`} />
                        </div>
                      ))}
                    </EmailDraft>
                  ))}
              </li>
              <li>
                <span>Live</span>
                {lead.stagingApprovedAt && (
                  <EmailDraft id={id} kind="launched" gmail={gmail} write="Write the handover (Email H)" send="Mark live and send">
                    {[
                      ['domain', 'Live domain', 'example.com'],
                      ['guideLink', 'Update guide link', 'A shared doc or video'],
                      ['analyticsLink', 'Analytics link', ''],
                      ['repoLink', 'Repository link', ''],
                      ['hostingLink', 'Hosting link', ''],
                      ['searchConsoleLink', 'Search Console link', ''],
                    ].map(([n, l, ph]) => (
                      <div key={n} className="field field--inline">
                        <label htmlFor={n}>{l}</label>
                        <input id={n} name={n} type="text" placeholder={ph} defaultValue={n === 'domain' ? lead.domain ?? '' : ''} />
                      </div>
                    ))}
                  </EmailDraft>
                )}
              </li>
            </ol>
          </section>
        )}
        </Reveal>

        <Reveal show={Boolean(lead.stage === 'launched')}>
        {lead.stage === 'launched' && (
          <section className="card">
            <h2 className="qt-label">Live</h2>
            <p>
              {lead.domain ? (
                <a href={`https://${lead.domain.replace(/^https?:\/\//, '')}`} target="_blank" rel="noopener noreferrer" className="ulink">
                  {lead.domain}
                </a>
              ) : (
                'The site'
              )}{' '}
              live since {lead.handoverAt ? day.format(lead.handoverAt) : '—'}.
            </p>
            <Action id={id} action="closeWon" label="Close, won" />
          </section>
        )}
        </Reveal>

        <Reveal show={Boolean((['launched', 'closed_won'].includes(lead.stage) || lead.retainerSubId))}>
        {(['launched', 'closed_won'].includes(lead.stage) || lead.retainerSubId) && (
          <section className="card">
            <h2 className="qt-label">Retainer</h2>
            {lead.retainerSubId && lead.retainerStatus !== 'ended' ? (
              <>
                <p>
                  {usd.format(lead.retainerMonthly ?? 0)}/mo · {lead.retainerStatus === 'ending' ? 'cancelled, runs to the end of the paid month' : 'active'}
                  {lead.retainerStartAt ? ` · from ${day.format(lead.retainerStartAt)}` : ''}
                </p>
                <div className="act-row">
                  <a className="btn" href={retainerDashboard(lead.retainerSubId)} target="_blank" rel="noopener noreferrer">
                    Open in Stripe <span aria-hidden="true">&#8599;&#xFE0E;</span>
                  </a>
                  {lead.retainerStatus === 'active' && <Action id={id} action="retainerStop" label="Cancel retainer" confirm="Cancel at the end of the paid month and email the client?" />}
                </div>
              </>
            ) : (
              <EmailDraft id={id} kind="retainerStart" gmail={gmail} write="Write the retainer email (J)" send="Start retainer and send" quiet>
                <div className="field field--inline field--pair">
                  <input name="monthly" type="number" min={1} step={50} defaultValue={lead.quote ? computeQuote(lead.quote).monthly || 300 : 300} aria-label="Monthly price" />
                  <input name="startAt" type="date" defaultValue={retainerStartDefault(lead.handoverAt, now)} aria-label="Start date" />
                </div>
                <p className="tbl-sub">Monthly price and start date. Stripe invoices on that date each month.</p>
              </EmailDraft>
            )}
          </section>
        )}
        </Reveal>

        <Reveal show={Boolean(phase === 'lost')}>
        {phase === 'lost' && (
          <section className="card">
            <h2 className="qt-label">Closed as lost</h2>
            <p className="tbl-sub">{lead.closedAt ? day.format(lead.closedAt) : ''}. To pick it back up, move it to a stage from More.</p>
          </section>
        )}
        </Reveal>

        <Reveal show={Boolean(payments.length > 0)}>
        {payments.length > 0 && (
          <section className="card">
            <h2 className="qt-label">Payments</h2>
            <ul className="studio-list">
              {payments.map((p) => (
                <li key={p.id}>
                  <span>
                    {p.label}
                    {p.pct ? ` ${p.pct}%` : ''} · {usd.format(p.amount)} · {p.status}
                    {p.paidAt ? ` ${day.format(p.paidAt)}` : p.sentAt ? ` ${day.format(p.sentAt)}` : ''}
                  </span>
                  {p.stripeUrl && (
                    <a className="ulink" href={p.stripeUrl} target="_blank" rel="noopener noreferrer">
                      Stripe
                    </a>
                  )}
                  {p.status === 'scheduled' && signedCustom?.id === p.proposalId ? (
                    <Action id={id} action="customPayment" label="Send invoice" small confirm={`Send the ${usd.format(p.amount)} ${p.label} invoice now?`}>
                      <input type="hidden" name="stageIndex" value={p.stageIndex} />
                    </Action>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        )}
        </Reveal>
      </div>

      <aside className="now-side">
        <section className="card card--quiet">
          <h2 className="qt-label">Goes out on its own</h2>
          <RevealList
            className="auto-list"
            items={upcoming.map((u) => ({
              key: `${u.kind}${u.week ?? ''}`,
              node: (
                <div className="auto-row" data-skipped={u.skipped || undefined}>
                  <span className="auto-when">{u.at.getTime() <= now.getTime() ? 'next run' : relDay(u.at, now)}</span>
                  <span className="auto-what">{u.label}</span>
                  {u.skippable && (
                    <Action id={id} action={u.skipped ? 'unskip' : 'skip'} label={u.skipped ? 'Undo skip' : 'Skip'} small>
                      <input type="hidden" name="kind" value={u.kind} />
                    </Action>
                  )}
                </div>
              ),
            }))}
          />
          <Reveal show={!upcoming.length}>
            <p className="tbl-sub">Nothing scheduled.</p>
          </Reveal>
          <p className="tbl-sub">The daily run sends at most one of these a day. Drafts land in Gmail for one of us to send.</p>
        </section>
      </aside>
    </div>
  );
}

function QuoteLine({ q }: { q: ReturnType<typeof quoteSummary> }) {
  if (!q) return <p className="tbl-sub">No quote yet.</p>;
  return (
    <p className="now-quote">
      <strong>{q.total}</strong> · {q.pkg} · {q.weeks} · deposit {q.deposit}
    </p>
  );
}

function CallTime({ id, callAt }: { id: string; callAt: Date | null }) {
  return (
    <details className="now-more">
      <summary>{callAt ? 'Change the call time' : 'Booked outside Cal.com? Set the call time'}</summary>
      <Action id={id} action="bookCall" label="Save call time" small>
        <div className="field field--inline">
          <label htmlFor="callAt">Call</label>
          <input id="callAt" name="callAt" type="datetime-local" defaultValue={callAt ? callAt.toISOString().slice(0, 16) : ''} />
        </div>
      </Action>
    </details>
  );
}

/** The day the included fixes end, or today if that has passed. */
function retainerStartDefault(handoverAt: Date | null, now: Date) {
  const d = handoverAt ? new Date(handoverAt.getTime() + 30 * 86400_000) : now;
  return (d.getTime() < now.getTime() ? now : d).toISOString().slice(0, 10);
}
