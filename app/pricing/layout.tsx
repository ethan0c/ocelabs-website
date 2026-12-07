import StudioNav from '@/components/StudioNav';
import { devAuth, requireSession } from '@/lib/auth';
import DetailsMotion from '@/components/studio/DetailsMotion';

export const dynamic = 'force-dynamic';

/** The estimator and proposal preview are studio pages that kept their URL. */
export default async function PricingLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession('/pricing');
  return (
    <div className="studio">
      <StudioNav email={session.email} dev={devAuth()} />
      {children}
      <DetailsMotion />
    </div>
  );
}
