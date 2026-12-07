import { redirect } from 'next/navigation';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ preview?: string }> };

/** The wording editor moved into the lead's Proposal tab; old links land there. */
export default async function ProposalEditPage({ params, searchParams }: Props) {
  const [{ id }, { preview }] = await Promise.all([params, searchParams]);
  redirect(`/studio/leads/${id}?tab=proposal${preview === '1' ? '&view=preview' : ''}`);
}
