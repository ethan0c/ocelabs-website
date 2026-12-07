import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Studio — OCE Labs',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  if (await getSession()) redirect('/studio');
  const { error } = await searchParams;
  return (
    <section className="s-hero">
      <div className="s-hero-slot" data-shape-slot="hero" />
      <h1 className="s-display">
        <span className="l">
          <span>Studio</span>
        </span>
      </h1>
      <div className="s-grid s-hero-foot">
        <p>Leads, proposals and invoices. For the team only.</p>
        <div className="s-signin">
          <a className="s-signin-go" href="/api/auth/google">
            Sign in with Google <span aria-hidden="true">&#8599;&#xFE0E;</span>
          </a>
          <p className="s-signin-note" data-kind={error ? 'error' : undefined} role="status">
            {error}
          </p>
        </div>
      </div>
    </section>
  );
}
