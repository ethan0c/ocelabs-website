'use server';

import { revalidatePath } from 'next/cache';
import { requireSession } from '@/lib/auth';
import { priceBrief, type BriefDraft } from '@/lib/brief';
import { sanitise, type QuoteInput } from '@/lib/pricing';
import { autosaveQuote, getLead, setNotes } from '@/lib/studio';

const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

/** The Quote tab saves itself. The lead's own email and company always win over the form's. */
export async function saveQuoteDraft(leadId: string, raw: Partial<QuoteInput>): Promise<{ ok: true } | { error: string }> {
  await requireSession(`/studio/leads/${leadId}?tab=quote`);
  try {
    const lead = await getLead(leadId);
    if (!lead) return { error: 'This lead no longer exists.' };
    const input = sanitise(raw);
    await autosaveQuote(leadId, { ...input, email: lead.email, client: input.client || lead.company || '' });
    return { ok: true };
  } catch (e) {
    return { error: message(e, 'Could not save.') };
  }
}

/** "Price it": the description in, a draft quote out. Nothing is saved until one of us applies it. */
export async function priceBriefAction(brief: string, current: Partial<QuoteInput>): Promise<BriefDraft | { error: string }> {
  await requireSession('/pricing');
  try {
    return await priceBrief(brief, sanitise(current));
  } catch (e) {
    return { error: message(e, 'Could not draft a price.') };
  }
}


/** "Add to notes" on a Price it question: appended to the lead's own notes, which the client never sees. */
export async function addLeadNote(leadId: string, text: string): Promise<{ ok: true } | { error: string }> {
  await requireSession(`/studio/leads/${leadId}?tab=quote`);
  const line = text.replace(/\s+/g, ' ').trim().slice(0, 500);
  if (!line) return { error: 'Nothing to add.' };
  try {
    const lead = await getLead(leadId);
    if (!lead) return { error: 'This lead no longer exists.' };
    await setNotes(leadId, [lead.notes?.trim(), `Ask: ${line}`].filter(Boolean).join('\n'));
    revalidatePath(`/studio/leads/${leadId}`);
    return { ok: true };
  } catch (e) {
    return { error: message(e, 'Could not add it.') };
  }
}
