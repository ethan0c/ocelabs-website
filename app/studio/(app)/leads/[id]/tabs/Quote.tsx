import Estimator from '@/components/quote/Estimator';
import type { Lead } from '@/lib/db';
import { PACKAGES, defaultInput, type Kind } from '@/lib/pricing';
import { CALL_NOTES, leadQuote } from '@/lib/studio';
import { QUESTIONS } from '@/app/q/[token]/questions';

/*
 * The lead's quote, built here and saved as you go. With no quote yet it
 * starts on the package the recap named, and the description box starts
 * with everything we know: their message, the call, the questionnaire.
 */
export default function QuoteTab({ lead }: { lead: Lead }) {
  const answers = lead.questionnaire ?? {};
  const recapKind = answers._recap_kind as Kind | undefined;
  const start = leadQuote(lead) ?? {
    ...defaultInput(recapKind && recapKind in PACKAGES ? recapKind : 'website'),
    email: lead.email,
    client: lead.company ?? '',
  };
  const initial = { ...start, brief: start.brief?.trim() ? start.brief : briefSeed(lead) };

  return (
    <Estimator
      mode="lead"
      leadId={lead.id}
      initial={initial}
      proposalHref={`/studio/leads/${lead.id}?tab=proposal`}
      pdfHref={`/studio/leads/${lead.id}/proposal/pdf`}
    />
  );
}

/** What we know about the project, as a starting description. */
function briefSeed(lead: Lead) {
  const a = lead.questionnaire ?? {};
  const qa = QUESTIONS.flatMap((g) => g.items)
    .filter((q) => a[q.id]?.trim())
    .map((q) => `${q.text}\n${a[q.id].trim()}`);
  return [
    lead.summary,
    lead.message && `They wrote: ${lead.message}`,
    lead.budget && `Budget they gave: ${lead.budget}`,
    a[CALL_NOTES] && `Call notes: ${a[CALL_NOTES]}`,
    ...qa,
    lead.notes && `Our notes: ${lead.notes}`,
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 4000);
}
