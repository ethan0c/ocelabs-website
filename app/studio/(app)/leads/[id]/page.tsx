import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { STAGES, STAGE_LABEL, type Stage } from '@/lib/db/schema';
import { PHASE_LABEL, phaseOf, type Phase } from '@/lib/flow';
import { gmailConfigured } from '@/lib/gmail';
import { nowMs } from '@/lib/now';
import { leadDetail, leadUpcoming } from '@/lib/studio';
import PhaseTrack from '@/components/studio/PhaseTrack';
import { BACK, Page, Swap } from '@/components/studio/Motion';
import TabLink from '@/components/studio/TabLink';
import { relWhen } from '@/components/studio/when';
import Action from './Action';
import Now from './tabs/Now';
import QuoteTab from './tabs/Quote';
import ProposalTab from './tabs/Proposal';
import Client from './tabs/Client';
import Activity from './tabs/Activity';

export const metadata: Metadata = { title: 'Lead — OCE Labs Studio', robots: { index: false } };
export const dynamic = 'force-dynamic';

const TABS = [
  { id: 'now', label: 'Now' },
  { id: 'quote', label: 'Quote' },
  { id: 'proposal', label: 'Proposal' },
  { id: 'client', label: 'Client' },
  { id: 'activity', label: 'Activity' },
] as const;
type Tab = (typeof TABS)[number]['id'];

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; view?: string; all?: string }>;
};

/*
 * One lead as a workspace: who and where up top, then tabs. Now holds the
 * one thing to do in this phase and what goes out on its own; the rest are
 * the quote, the proposal, the client's details and the record. Tabs are
 * links, so Back and a pasted URL land on the same view.
 */
export default async function LeadPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [d, gmail] = await Promise.all([leadDetail(id), gmailConfigured()]);
  if (!d) notFound();
  const { lead, log } = d;
  const tab: Tab = TABS.some((t) => t.id === sp.tab) ? (sp.tab as Tab) : 'now';
  const now = new Date(nowMs());
  const phase = phaseOf(lead.stage);
  const upcoming = leadUpcoming(lead, log, d.proposals, now);
  const who = lead.company || lead.name || lead.email;
  const overdue = lead.nextActionAt && lead.nextActionAt.getTime() <= now.getTime();

  return (
    <Page>
      <header className="shell lead-head">
        <p className="eyebrow">
          <Link href="/studio" transitionTypes={BACK}>
            Today
          </Link> · {phase === 'lost' ? 'Lost' : PHASE_LABEL[phase]}
          {lead.test && ' · Test'}
        </p>
        <div className="lead-title">
          <h1 className="h2">{who}</h1>
          <More id={id} stage={lead.stage} test={lead.test} closed={Boolean(lead.closedAt)} />
        </div>
        <p className="lead-contact">
          {lead.name && lead.company ? `${lead.name} · ` : ''}
          <a href={`mailto:${lead.email}`} className="ulink">
            {lead.email}
          </a>
          {lead.budget ? ` · budget ${lead.budget}` : ''} · via {lead.source}
        </p>

        <details className="lead-next" data-overdue={overdue || undefined}>
          <summary>
            <span className="qt-label">Next</span>
            <span>{lead.nextAction ?? 'Nothing set'}</span>
            {lead.nextActionAt && <span className="lead-next-when">{relWhen(lead.nextActionAt, now)}</span>}
            <span className="lead-next-edit">Edit</span>
          </summary>
          <Action id={id} action="next" label="Save">
            <div className="field field--inline field--pair">
              <input name="nextAction" type="text" defaultValue={lead.nextAction ?? ''} placeholder="What happens next" aria-label="Next step" />
              <input name="nextActionAt" type="datetime-local" defaultValue={local(lead.nextActionAt)} aria-label="When" />
            </div>
          </Action>
        </details>

        <PhaseTrack phase={phase} stopped={phase === 'lost' ? stoppedAt(log) : null} />

        <nav className="lead-tabs" aria-label="Lead">
          {TABS.map((t) => (
            <TabLink key={t.id} href={t.id === 'now' ? `/studio/leads/${id}` : `/studio/leads/${id}?tab=${t.id}`} current={tab === t.id}>
              {t.label}
              {t.id === 'quote' && lead.quote ? <span className="lead-tab-dot" aria-label="(has a quote)" /> : null}
            </TabLink>
          ))}
        </nav>
      </header>

      <div className="shell lead-body">
        <Swap id={`${tab}:${sp.view ?? ''}`}>
        {tab === 'now' && <Now d={d} upcoming={upcoming} gmail={gmail} now={now} />}
        {tab === 'quote' && <QuoteTab lead={lead} />}
        {tab === 'proposal' && <ProposalTab d={d} preview={sp.view === 'preview'} now={now} />}
        {tab === 'client' && <Client lead={lead} />}
        {tab === 'activity' && <Activity log={log} all={sp.all === '1'} id={id} />}
        </Swap>
      </div>
    </Page>
  );
}

/** Stage override, test flag, close and delete: rare, so out of the way. */
function More({ id, stage, test, closed }: { id: string; stage: Stage; test: boolean; closed: boolean }) {
  return (
    <details className="lead-more">
      <summary className="btn btn--sm">More</summary>
      <div className="lead-more-panel">
        <Action id={id} action="stage" label="Move" small>
          <div className="field field--inline">
            <label htmlFor="more-stage">Move to stage (what&rsquo;s next stays)</label>
            <select id="more-stage" name="stage" defaultValue={stage}>
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {STAGE_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
        </Action>
        {!closed && <Action id={id} action="closeLost" label="Close as lost" small confirm="Close this lead as lost? Nothing more goes out to them." />}
        {test ? (
          <>
            <Action id={id} action="test" label="Not a test" small>
              <input type="hidden" name="test" value="0" />
            </Action>
            <Action id={id} action="delete" label="Delete lead" small confirm="Delete this lead and everything on it? This cannot be undone.">
              <input type="hidden" name="then" value="/studio" />
            </Action>
          </>
        ) : (
          <Action id={id} action="test" label="Mark as test" small>
            <input type="hidden" name="test" value="1" />
          </Action>
        )}
        <p className="tbl-sub">{test ? 'A test lead stays off the dashboard and can be deleted.' : 'Only a test lead can be deleted.'}</p>
      </div>
    </details>
  );
}

/** For a lost lead, the phase it was in before it closed. */
function stoppedAt(log: Array<{ kind: string }>): Phase | null {
  for (const e of log) {
    if (!e.kind.startsWith('stage:') || e.kind === 'stage:closed_lost') continue;
    const p = phaseOf(e.kind.slice(6) as Stage);
    return p === 'lost' ? null : p;
  }
  return null;
}

/** A Date as the value a datetime-local input wants, in local time. */
function local(d: Date | null) {
  if (!d) return '';
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}
