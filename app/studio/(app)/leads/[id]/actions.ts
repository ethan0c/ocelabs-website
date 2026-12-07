'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth';
import type { Stage } from '@/lib/db/schema';
import * as S from '@/lib/studio';
import { draftRecap, type RecapDraft } from '@/lib/recap';
import { QUESTIONS } from '@/app/q/[token]/questions';

/*
 * Buttons on the lead page. Each one is a workflow step from lib/studio.ts;
 * this file only reads the form and reports back.
 */

export type ActionState = { ok?: string; error?: string };

async function run(id: string, fn: () => Promise<string>): Promise<ActionState> {
  await requireSession(`/studio/leads/${id}`);
  try {
    const ok = await fn();
    revalidatePath(`/studio/leads/${id}`);
    revalidatePath('/studio');
    return { ok };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Something went wrong.' };
  }
}

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export async function act(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = str(form, 'id');
  const what = str(form, 'action');

  switch (what) {
    case 'emailA':
      return run(id, async () => ((await S.sendEmailA(id, str(form, 'topic'))) ? 'Email A sent.' : 'Gmail is not connected; nothing sent.'));
    case 'emailA2':
      return run(id, async () => ((await S.sendEmailA2(id)) ? 'Nudge sent.' : 'Gmail is not connected; nothing sent.'));
    case 'bookCall': {
      const at = new Date(str(form, 'callAt'));
      if (Number.isNaN(at.getTime())) return { error: 'Pick a date and time for the call.' };
      return run(id, async () => {
        await S.bookCall(id, at);
        return 'Call booked.';
      });
    }
    case 'recap': {
      const bullets = [1, 2, 3, 4].map((n) => str(form, `b${n}`)).filter(Boolean);
      if (bullets.length < 2) return { error: 'Add at least two recap points.' };
      const prefill: Record<string, string> = {};
      for (const q of QUESTIONS.flatMap((g) => g.items)) {
        const v = str(form, `pre_${q.id}`);
        if (v) prefill[q.id] = v.slice(0, 4000);
      }
      return run(id, async () => {
        const ok = await S.sendRecap(id, {
          bullets,
          packageLabel: str(form, 'packageLabel') || 'Website Package',
          range: str(form, 'range') || '$5,000 to $10,000',
          weeks: str(form, 'weeks') || '4 to 6 weeks',
          prefill,
        });
        return ok ? 'Recap sent with the questionnaire link.' : 'Gmail is not connected; the questionnaire link is on this page.';
      });
    }
    case 'proposal':
      return run(id, async () => {
        const r = await S.createAndSendProposal(id);
        return r.sent ? 'Proposal sent.' : `Proposal created (Gmail not connected). Link: ${S.proposalLink(r.proposal.token)}`;
      });
    case 'customPayment':
      return run(id, async () => {
        await S.sendCustomPayment(id, Number(str(form, 'stageIndex')));
        return 'Invoice sent for the selected payment.';
      });
    case 'brandFiles':
      return run(id, async () => {
        await S.markBrandFiles(id);
        return 'Brand files marked as received.';
      });
    case 'copy':
      return run(id, async () => {
        await S.markCopy(id);
        return 'Copy marked as received.';
      });
    case 'designApproved':
      return run(id, async () => {
        await S.approveDesign(id);
        return 'Design approved.';
      });
    case 'stagingApproved': {
      const extras: Array<{ label: string; amount: number }> = [];
      for (const n of [1, 2, 3]) {
        const label = str(form, `co${n}`);
        const amount = Number(str(form, `co${n}a`));
        if (label && amount > 0) extras.push({ label, amount: Math.round(amount) });
      }
      return run(id, async () => {
        await S.approveStaging(id, extras);
        return 'Staging approved. Check the payment schedule for any invoice to send.';
      });
    }
    case 'launched': {
      const domain = str(form, 'domain');
      if (!domain) return { error: 'Enter the live domain.' };
      return run(id, async () => {
        await S.markLaunched(id, {
          domain,
          analyticsLink: str(form, 'analyticsLink') || undefined,
          repoLink: str(form, 'repoLink') || undefined,
          hostingLink: str(form, 'hostingLink') || undefined,
          searchConsoleLink: str(form, 'searchConsoleLink') || undefined,
        });
        return 'Handover email sent. Day 30 is scheduled.';
      });
    }
    case 'retainerStart': {
      const monthly = Number(str(form, 'monthly'));
      const startAt = new Date(`${str(form, 'startAt')}T12:00:00`);
      if (!(monthly > 0)) return { error: 'Enter a monthly price.' };
      if (Number.isNaN(startAt.getTime())) return { error: 'Pick a start date.' };
      return run(id, async () => {
        await S.startRetainer(id, monthly, startAt);
        return 'Retainer started. The client has the confirmation; Stripe sends the first invoice on the start date.';
      });
    }
    case 'retainerStop':
      return run(id, async () => {
        const until = await S.stopRetainer(id);
        return `Cancelled. It runs until ${until.toDateString()}; the client has been told.`;
      });
    case 'closeWon':
      return run(id, async () => {
        await S.closeLead(id, true);
        return 'Closed, won.';
      });
    case 'closeLost':
      return run(id, async () => {
        await S.closeLead(id, false);
        return 'Closed, lost.';
      });
    case 'test': {
      const on = str(form, 'test') === '1';
      return run(id, async () => {
        await S.setTest(id, on);
        return on ? 'Marked as test. It stays out of the dashboard.' : 'No longer a test.';
      });
    }
    case 'delete': {
      const result = await run(id, async () => {
        await S.deleteLead(id);
        return 'Deleted.';
      });
      // The list just loses the row. The lead's own page has nothing left to
      // show, so it passes `then` to be sent on. redirect() throws to work,
      // which is why it sits outside run().
      const then = str(form, 'then');
      if (result.ok && then.startsWith('/')) redirect(then);
      return result;
    }
    case 'stage': {
      const stage = str(form, 'stage') as Stage;
      return run(id, async () => {
        await S.setStage(id, stage, str(form, 'nextAction') || null, null);
        return 'Stage updated.';
      });
    }
    case 'notes':
      return run(id, async () => {
        await S.setNotes(id, str(form, 'notes'));
        return 'Notes saved.';
      });
    case 'details':
      return run(id, async () => {
        await S.setDetails(id, {
          name: str(form, 'name'),
          company: str(form, 'company'),
          email: str(form, 'email'),
          source: str(form, 'source'),
          budget: str(form, 'budget'),
        });
        return 'Details saved.';
      });
    default:
      return { error: 'Unknown action.' };
  }
}

/** Autosave while on the call. Only question ids, the call notes and the recap draft are kept. */
export async function saveCallAction(id: string, raw: Record<string, string>): Promise<{ ok: true } | { error: string }> {
  await requireSession(`/studio/leads/${id}`);
  const keys = new Set<string>([...QUESTIONS.flatMap((g) => g.items).map((q) => q.id), S.CALL_NOTES, ...S.RECAP_KEYS]);
  const answers: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const t = typeof v === 'string' ? v.trim() : '';
    if (keys.has(k) && t) answers[k] = t.slice(0, k === S.CALL_NOTES ? 20000 : 4000);
  }
  try {
    await S.saveCallAnswers(id, answers);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not save.' };
  }
}

/**
 * The on-call answers and the call notes → the recap form's fields. A draft,
 * nothing is sent. Answers are passed as question and answer so the drafter
 * knows which is which.
 */
export async function draftRecapAction(id: string, answers: Record<string, string>): Promise<RecapDraft | { error: string }> {
  await requireSession(`/studio/leads/${id}`);
  const qa = QUESTIONS.flatMap((g) => g.items)
    .filter((q) => answers[q.id]?.trim())
    .map((q) => `Q: ${q.text}\nA: ${answers[q.id].trim()}`);
  const notes = answers[S.CALL_NOTES]?.trim();
  const text = [...qa, ...(notes ? [`Call notes:\n${notes}`] : [])].join('\n\n');
  try {
    return await draftRecap(text);
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not draft the recap.' };
  }
}
