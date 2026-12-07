import type { Metadata } from 'next';
import Link from 'next/link';
import { PHASES, PHASE_LABEL, phaseOf, todayItems, upcoming } from '@/lib/flow';
import { nowMs } from '@/lib/now';
import { computeQuote, usd } from '@/lib/pricing';
import { homeData } from '@/lib/studio';
import { ago, relWhen } from '@/components/studio/when';
import Action from './leads/[id]/Action';
import { FORWARD, Page } from '@/components/studio/Motion';
import Reveal, { RevealList } from '@/components/studio/Reveal';

export const metadata: Metadata = {
  title: 'Today — OCE Labs Studio',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/*
 * What needs one of us now, then every open lead by phase. Today holds one
 * row a lead with one button; things the studio does by itself show quietly
 * underneath, with Skip.
 */
export default async function StudioHome({ searchParams }: { searchParams: Promise<{ closed?: string }> }) {
  const { closed: showClosed } = await searchParams;
  const now = new Date(nowMs());
  const { all, rows } = await homeData();
  const items = todayItems(rows, now);
  const urgent = items.filter((i) => i.tone === 'urgent');
  const calm = items.filter((i) => i.tone === 'calm');

  const open = rows.map((r) => r.lead);
  const closed = all.filter((l) => l.closedAt);
  const total = (q: (typeof open)[number]['quote']) => (q ? computeQuote(q).total : 0);
  const byPhase = PHASES.map((p) => {
    const leads = open.filter((l) => phaseOf(l.stage) === p).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return { phase: p, leads, value: leads.reduce((s, l) => s + total(l.quote), 0) };
  });
  const quoted = byPhase.reduce((s, g) => s + g.value, 0);
  const autoFor = (id: string) => {
    const r = rows.find((x) => x.lead.id === id);
    return r ? upcoming(r.lead, r.events, r.proposal, now).find((u) => !u.skipped && u.at.getTime() > now.getTime()) : undefined;
  };

  return (
    <Page>
      <header className="shell page-head studio-head">
        <div>
          <p className="eyebrow rise rise-1">Studio</p>
          <h1 className="h1 rise rise-2">Today.</h1>
          <p className="lede rise rise-3">
            {urgent.length ? `${urgent.length} ${urgent.length === 1 ? 'thing needs' : 'things need'} you` : 'Nothing needs you'}
            {calm.length ? `, ${calm.length} going out on ${calm.length === 1 ? 'its' : 'their'} own` : ''}.
          </p>
        </div>
        <Link href="/studio/leads/new" className="btn" transitionTypes={FORWARD}>
          Add a lead
        </Link>
      </header>

      <section className="shell studio-body">
          <RevealList
            as="ol"
            className="today"
            items={items.map((i, n) => ({
              key: i.leadId,
              node: (
              <div className="today-row" data-tone={i.tone} style={{ animationDelay: `${n * 40}ms` }}>
                <span className="today-mark" aria-hidden="true" />
                <span className="today-main">
                  <Link href={`/studio/leads/${i.leadId}`} className="today-lead" transitionTypes={FORWARD}>
                    {i.lead}
                  </Link>
                  <span className="today-why">{i.why}</span>
                </span>
                <span className="today-when">{i.when ? relWhen(i.when, now) : ''}</span>
                <span className="today-act">
                  {i.skip && (
                    <Action id={i.leadId} action="skip" label="Skip" small>
                      <input type="hidden" name="kind" value={i.skip} />
                    </Action>
                  )}
                  <Link className={`btn btn--sm${i.tone === 'urgent' ? ' btn--primary' : ''}`} href={`/studio/leads/${i.leadId}${i.action.tab === 'now' ? '' : `?tab=${i.action.tab}`}`} transitionTypes={FORWARD}>
                    {i.action.label}
                  </Link>
                </span>
              </div>
              ),
            }))}
          />
        <Reveal show={!items.length}>
          <p className="today-empty">All clear. Anything the studio sends by itself shows up here the day before, with Skip.</p>
        </Reveal>

        <div className="pipe-head">
          <h2 className="pipe-title">
            <span className="qt-label">Pipeline</span>
            <span>
              {open.length} open · {usd.format(quoted)} quoted
            </span>
          </h2>
          <Link href={showClosed ? '/studio' : '/studio?closed=1'} className="ulink ulink--muted">
            {showClosed ? 'Hide closed' : `Show closed (${closed.length})`}
          </Link>
        </div>

        {/* Counts by phase, as one strip: where the work is piling up. */}
        <ol className="pipe-strip" aria-label="Open leads by phase">
          {byPhase.map((g) => (
            <li key={g.phase} data-empty={!g.leads.length || undefined}>
              <a href={`#phase-${g.phase}`}>
                <span className="qt-label">{PHASE_LABEL[g.phase]}</span>
                <span className="pipe-count">{g.leads.length}</span>
                <span className="pipe-value">{g.value ? usd.format(g.value) : '—'}</span>
              </a>
            </li>
          ))}
        </ol>

        {byPhase
          .filter((g) => g.leads.length)
          .map((g) => (
            <section key={g.phase} id={`phase-${g.phase}`} className="pipe-group">
              <h3 className="qt-label">
                {PHASE_LABEL[g.phase]} · {g.leads.length}
              </h3>
              <ul className="pipe-list">
                {g.leads.map((l) => {
                  const auto = autoFor(l.id);
                  return (
                    <li key={l.id}>
                      <Link href={`/studio/leads/${l.id}`} className="pipe-row" transitionTypes={FORWARD}>
                        <span className="pipe-name">
                          {l.company || l.name || l.email}
                          {l.test && <span className="pipe-tag">Test</span>}
                        </span>
                        <span className="pipe-sum">{l.summary ?? l.nextAction ?? ''}</span>
                        <span className="pipe-auto">{auto ? `${auto.label.replace(/ \(.*\)$/, '')} ${relWhen(auto.at, now)}` : ''}</span>
                        <span className="pipe-num">{l.quote ? usd.format(total(l.quote)) : '—'}</span>
                        <span className="pipe-age">{ago(l.createdAt, now)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

        {!open.length && <p className="empty">No open leads. The contact form creates them, or add one by hand.</p>}

        {showClosed && closed.length > 0 && (
          <section className="pipe-group">
            <h3 className="qt-label">Closed · {closed.length}</h3>
            <ul className="pipe-list">
              {closed.map((l) => (
                <li key={l.id} data-closed>
                  <Link href={`/studio/leads/${l.id}`} className="pipe-row" transitionTypes={FORWARD}>
                    <span className="pipe-name">
                      {l.company || l.name || l.email}
                      {l.test && <span className="pipe-tag">Test</span>}
                    </span>
                    <span className="pipe-sum">{l.stage === 'closed_won' ? 'Won' : 'Lost'}</span>
                    <span className="pipe-auto" />
                    <span className="pipe-num">{l.quote ? usd.format(total(l.quote)) : '—'}</span>
                    <span className="pipe-age">{l.closedAt ? ago(l.closedAt, now) : ''}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>
    </Page>
  );
}
