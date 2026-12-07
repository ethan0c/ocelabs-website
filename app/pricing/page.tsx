import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Estimator from '@/components/quote/Estimator';
import { decodeInput } from '@/lib/pricing';

export const metadata: Metadata = {
  title: 'Calculator — OCE Labs',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ q?: string; lead?: string }> };

/*
 * The scratch calculator. Signed-in only. State lives in the URL, so a quote
 * is a link. A lead's quote is built in its own Quote tab; old links that
 * name a lead go there.
 */
export default async function PricingPage({ searchParams }: Props) {
  const { q, lead } = await searchParams;
  if (lead) redirect(`/studio/leads/${encodeURIComponent(lead)}?tab=quote`);

  return (
    <>
      <header className="shell page-head est-head">
        <div>
          <p className="eyebrow rise rise-1">Internal</p>
          <h1 className="h1 rise rise-2">Calculator.</h1>
          <p className="lede rise rise-3">
            For a quick number. A lead&rsquo;s quote lives in its Quote tab and saves there.
          </p>
        </div>
      </header>

      <section className="shell">
        <Estimator mode="scratch" initial={decodeInput(q)} />
      </section>
    </>
  );
}
