import type { Metadata } from 'next';
import { Columns, HBars, WinMeter } from '@/components/Charts';
import CountUp from '@/components/studio/CountUp';
import { Page } from '@/components/studio/Motion';
import { nowMs } from '@/lib/now';
import { usd } from '@/lib/pricing';
import { dashboardStats } from '@/lib/studio';

export const metadata: Metadata = {
  title: 'Dashboard — OCE Labs Studio',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/** The studio at a glance: the headline numbers, then where the work and the money are. Test leads are left out. */
export default async function DashboardPage() {
  const d = await dashboardStats(new Date(nowMs()));
  const quoted = d.phases.reduce((s, p) => s + p.value, 0);

  const stats: Array<{ label: string; value: number; money?: boolean; sub: string }> = [
    { label: 'Open leads', value: d.open, sub: d.dueNow ? `${d.dueNow} due now` : 'Nothing due' },
    { label: 'Quoted, open', value: quoted, money: true, sub: 'Saved quotes on open leads' },
    { label: 'Paid, all time', value: d.paidTotal, money: true, sub: d.outstanding ? `${usd.format(d.outstanding)} invoiced, not yet paid` : 'Nothing outstanding' },
    { label: 'Retainers', value: d.retainers.count, sub: d.retainers.monthly ? `${usd.format(d.retainers.monthly)} a month` : 'None running' },
  ];

  return (
    <Page>
      <header className="shell page-head studio-head">
        <div>
          <p className="eyebrow rise rise-1">Studio</p>
          <h1 className="h1 rise rise-2">Dashboard.</h1>
          <p className="lede rise rise-3">Every lead except the ones marked as test. Monthly charts cover the last twelve months.</p>
        </div>
      </header>

      <section className="shell studio-body">
        <div className="stat-row">
          {stats.map((s) => (
            <div key={s.label} className="stat">
              <p className="qt-label">{s.label}</p>
              <p className="stat-value">
                <CountUp value={s.value} format={s.money ? 'usd' : 'int'} start={0} ms={700} />
              </p>
              <p className="stat-sub">{s.sub}</p>
            </div>
          ))}
        </div>

        <div className="dash-charts">
          <Columns title="New leads" points={d.leadsByMonth} />
          <Columns title="Paid" points={d.paidByMonth} money />
          <HBars
            title="Open, by phase"
            rows={d.phases.map((p) => ({ key: p.key, label: p.label, value: p.count }))}
            note={(r) => {
              const v = d.phases.find((p) => p.key === r.key)?.value ?? 0;
              return v ? `${usd.format(v)} quoted` : 'no quotes';
            }}
            empty="No open leads."
          />
          <WinMeter won={d.won} lost={d.lost} />
          <HBars title="Where leads come from" rows={d.sources} empty="No leads in the last twelve months." />
        </div>
      </section>
    </Page>
  );
}
