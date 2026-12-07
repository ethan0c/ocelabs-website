import StudioNav from '@/components/StudioNav';
import { devAuth, requireSession } from '@/lib/auth';
import DetailsMotion from '@/components/studio/DetailsMotion';

export const dynamic = 'force-dynamic';

/** Everything under /studio except sign-in: signed in, or sent to sign in. */
export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession('/studio');
  return (
    <div className="studio">
      <StudioNav email={session.email} dev={devAuth()} />
      {children}
      <DetailsMotion />
    </div>
  );
}
