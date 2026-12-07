import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { and, desc, eq, inArray, isNull, ne } from 'drizzle-orm';
import { db, events, leads, payments, proposals, type Lead, type Payment, type Proposal, type Questionnaire, type Stage } from '@/lib/db';
import { siteUrl } from '@/lib/auth';
import * as E from '@/lib/emails';
import { draftMail, gmailConfigured, sendMail, type Attachment } from '@/lib/gmail';
import { CONTENT_DEADLINE_DAYS, FIRST_LOOK_DAYS, PROPOSAL_VALID_DAYS, WARRANTY_DAYS, computeQuote, warrantyDays, usd, weeksLabel, type QuoteInput } from '@/lib/pricing';
import { buildProposal, hasEdits, proposalFileName, quoteWithProposalEdits, type ProposalEdits } from '@/lib/proposal';
import { renderProposalPdf } from '@/lib/proposal-pdf';
import { computeDashboard } from '@/lib/dashboard';
import { addBusinessDays, addDays, dueToday, upcoming, type AutoKind, type FlowProposal } from '@/lib/flow';
import { gistOf } from '@/lib/summarize';
import { notifyNewLead, notifyStudio } from '@/lib/notify';
import { createDraftInvoice, createRetainer, dashboardUrl, endRetainer, finalizeAndSend, findOrCreateCustomer, stripe, stripeLive } from '@/lib/stripe';

/*
 * The client workflow (docs/client-workflow.txt) as code. Each stage's
 * trigger is a function here; the emails go out from hello@ through Gmail,
 * invoices through Stripe, and every step is written to the lead's event
 * log. What needs a person — the call, the quote, review feedback, the
 * day-30 observation — is left as a studio action or a Gmail draft.
 */

const signer = () => process.env.STUDIO_SIGNER || 'The OCE Labs team';
export const calLink = () => process.env.CAL_LINK || 'https://cal.com/ocelabs/intro';
export const token = () => randomBytes(18).toString('base64url');

export { addBusinessDays, addDays };

/* ── Reads ─────────────────────────────────────────────────────────────── */

export async function getLead(id: string) {
  return db.query.leads.findFirst({ where: eq(leads.id, id) });
}

export async function listLeads() {
  return db.select().from(leads).orderBy(desc(leads.createdAt));
}

export async function leadDetail(id: string) {
  const lead = await getLead(id);
  if (!lead) return null;
  const [log, props, pays] = await Promise.all([
    db.select().from(events).where(eq(events.leadId, id)).orderBy(desc(events.at)),
    db.select().from(proposals).where(eq(proposals.leadId, id)).orderBy(desc(proposals.createdAt)),
    db.select().from(payments).where(eq(payments.leadId, id)).orderBy(payments.stageIndex),
  ]);
  return { lead, log, proposals: props, payments: pays };
}

export async function log(leadId: string, kind: string, detail?: Record<string, unknown>) {
  await db.insert(events).values({ leadId, kind, detail: detail ?? null });
}

async function update(id: string, patch: Partial<Lead>) {
  const [row] = await db.update(leads).set(patch).where(eq(leads.id, id)).returning();
  return row;
}

export async function setStage(id: string, stage: Stage, nextAction?: string | null, nextActionAt?: Date | null) {
  const row = await update(id, {
    stage,
    nextAction: nextAction ?? null,
    nextActionAt: nextActionAt ?? null,
    // Reopening a closed lead puts it back in front of the daily job.
    closedAt: stage.startsWith('closed') ? new Date() : null,
  });
  await log(id, `stage:${stage}`);
  return row;
}

/** The "Next" line on a lead, edited by hand. Clearing the text clears the date. */
export async function setNext(id: string, nextAction: string | null, nextActionAt: Date | null) {
  await update(id, { nextAction: nextAction || null, nextActionAt: nextAction ? nextActionAt : null });
}

/** Moving a lead by hand from the More menu: what's next stays as it was. */
export async function overrideStage(id: string, stage: Stage) {
  const lead = await getLead(id);
  if (!lead) throw new Error('No such lead.');
  return setStage(id, stage, lead.nextAction, lead.nextActionAt);
}

export async function setNotes(id: string, notes: string) {
  await update(id, { notes });
}

/** The card at the top of the lead: who they are and where they came from. */
export async function setDetails(id: string, d: { name: string; company: string; email: string; source: string; budget: string }) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) throw new Error('Enter a valid email address.');
  await update(id, {
    name: d.name || null,
    company: d.company || null,
    email: d.email,
    source: d.source || 'referral',
    budget: d.budget || null,
  });
  await log(id, 'details');
}

/** Send, and record. Falls back to a logged "would send" when Gmail isn't connected yet. */
async function send(leadId: string, kind: string, to: string, mail: E.Email, attachments?: Attachment[]) {
  if (!(await gmailConfigured())) {
    await log(leadId, `email:${kind}:skipped`, { to, subject: mail.subject, reason: 'Gmail not connected' });
    return false;
  }
  const res = await sendMail({ to, subject: mail.subject, text: mail.text, attachments });
  await log(leadId, `email:${kind}`, { to, subject: mail.subject, gmailId: res.id, threadId: res.threadId });
  return true;
}

async function draft(leadId: string, kind: string, to: string, mail: E.Email) {
  if (!(await gmailConfigured())) {
    await log(leadId, `draft:${kind}:skipped`, { to, reason: 'Gmail not connected' });
    return false;
  }
  const res = await draftMail({ to, subject: mail.subject, text: mail.text });
  await log(leadId, `draft:${kind}`, { to, subject: mail.subject, draftId: res.id });
  return true;
}

/* ── Stage 1: inquiry ──────────────────────────────────────────────────── */

export async function createLead(input: {
  name?: string | null;
  company?: string | null;
  email: string;
  message?: string | null;
  budget?: string | null;
  source?: string;
  /** Where the enquiry came from (page, landing page, referrer, UTM tags): kept on the inquiry event. */
  from?: Record<string, string>;
}) {
  const [lead] = await db
    .insert(leads)
    .values({
      name: input.name?.trim() || null,
      company: input.company?.trim() || null,
      email: input.email.trim().toLowerCase(),
      message: input.message?.trim() || null,
      budget: input.budget || null,
      source: input.source ?? 'contact form',
      stage: 'new',
      nextAction: 'Reply with Email A',
      nextActionAt: addBusinessDays(new Date(), 1),
    })
    .returning();
  await log(lead.id, 'inquiry', { message: lead.message, budget: lead.budget, ...(input.from && { from: input.from }) });
  return lead;
}

/**
 * Email A: the reply with the booking link. The "about ___" phrase is written
 * from their message (lib/summarize.ts) unless one is given.
 */
/**
 * An email as one of us edited it before sending. Subject and body both
 * required; anything the client needs in it (a link) is checked by the caller.
 */
export type Override = { subject: string; text: string } | null | undefined;

function edited(built: E.Email, o: Override, mustKeep?: string): E.Email {
  if (!o) return built;
  const subject = o.subject.replace(/\s+/g, ' ').trim().slice(0, 200);
  const text = o.text.replace(/\r\n/g, '\n').trim();
  if (!subject) throw new Error('The email needs a subject.');
  if (!text) throw new Error('The email is empty.');
  if (mustKeep && !text.includes(mustKeep)) throw new Error(`Keep this link in the email: ${mustKeep}`);
  return { subject, text };
}

async function mailA(lead: Lead, topic?: string) {
  let t = topic?.trim();
  if (!t) {
    const gist = await gistOf(lead.message);
    t = gist.topic;
    if (gist.summary && !lead.summary) await update(lead.id, { summary: gist.summary });
  }
  return E.emailA({ name: lead.name, topic: t, calLink: calLink(), signer: signer() });
}

export async function sendEmailA(id: string, topic?: string, override?: Override) {
  const lead = await getLead(id);
  if (!lead) throw new Error('No such lead.');
  const mail = override ? edited({ subject: "", text: "" }, override) : await mailA(lead, topic);
  const ok = await send(id, 'A', lead.email, mail);
  await update(id, { nextAction: 'Nudge if no booking', nextActionAt: addBusinessDays(new Date(), 3) });
  return ok;
}

const mailA2 = (lead: Lead) => E.emailA2({ name: lead.name, calLink: calLink(), signer: signer() });

export async function sendEmailA2(id: string, override?: Override) {
  const lead = await getLead(id);
  if (!lead) throw new Error('No such lead.');
  const ok = await send(id, 'A2', lead.email, edited(mailA2(lead), override));
  await update(id, { nextAction: 'Close lost if still no reply', nextActionAt: addDays(new Date(), 7) });
  return ok;
}

/* ── Stage 2: the call ─────────────────────────────────────────────────── */

export async function bookCall(id: string, startAt: Date, endAt?: Date | null) {
  await update(id, { callAt: startAt });
  await setStage(id, 'call_booked', 'Send the recap (Email B) after the call', endAt ?? startAt);
}

/**
 * Cal.com webhook: match the attendee to their newest open lead at any
 * stage, or create one. A client further along (booking a check-in) keeps
 * their stage; the call goes on their lead as what's next.
 */
export async function handleCalBooking(email: string, name: string | null, startAt: Date, endAt: Date | null) {
  const e = email.toLowerCase();
  const open = await db
    .select()
    .from(leads)
    .where(and(eq(leads.email, e), isNull(leads.closedAt)))
    .orderBy(desc(leads.createdAt))
    .limit(1);
  let lead = open[0];
  if (lead && lead.stage !== 'new' && lead.stage !== 'call_booked') {
    await log(lead.id, 'webhook:cal:booking', { startAt, endAt });
    await update(lead.id, { callAt: startAt, nextAction: 'Call with them (booked on Cal.com)', nextActionAt: startAt });
    return lead;
  }
  const fresh = !lead;
  if (!lead) lead = await createLead({ name, email: e, source: 'cal.com' });
  await log(lead.id, 'webhook:cal:booking', { startAt, endAt });
  await bookCall(lead.id, startAt, endAt);
  if (fresh) await notifyNewLead(lead, { emailASent: false });
  return lead;
}

/* ── Stage 3: recap + questionnaire ────────────────────────────────────── */

export async function ensureQuestionnaireToken(id: string) {
  const lead = await getLead(id);
  if (!lead) throw new Error('No such lead.');
  if (lead.questionnaireToken) return lead.questionnaireToken;
  const t = token();
  await update(id, { questionnaireToken: t });
  return t;
}

export const questionnaireLink = (t: string) => `${siteUrl()}/q/${t}`;

/*
 * Before the client returns the questionnaire, the lead's questionnaire
 * field holds what we typed on the call. Keys starting with "_" are ours
 * (the call notes) and never reach the client.
 */
export const CALL_NOTES = '_call_notes';
/** The recap draft as last edited, so it survives a reload. Bullets, package kind, range and timeline. */
export const RECAP_KEYS = ['_recap_b1', '_recap_b2', '_recap_b3', '_recap_b4', '_recap_kind', '_recap_range', '_recap_weeks'] as const;
const isPrivate = (k: string) => k.startsWith('_');

export function clientPrefill(q: Questionnaire | null | undefined): Questionnaire {
  return Object.fromEntries(Object.entries(q ?? {}).filter(([k]) => !isPrivate(k)));
}

function privatePart(q: Questionnaire | null | undefined): Questionnaire {
  return Object.fromEntries(Object.entries(q ?? {}).filter(([k]) => isPrivate(k)));
}

/** Autosave from the call: the answers and notes as typed so far. */
export async function saveCallAnswers(id: string, answers: Questionnaire) {
  const lead = await getLead(id);
  if (!lead) throw new Error('No such lead.');
  if (lead.questionnaireAt) throw new Error('The client has already returned the questionnaire.');
  await update(id, { questionnaire: Object.keys(answers).length ? answers : null });
}

export type RecapInput = { bullets: string[]; packageLabel: string; range: string; weeks: string; prefill?: Questionnaire };

const mailB = (lead: Lead, o: RecapInput, t: string) =>
  E.emailB({ ...o, prefilled: Boolean(o.prefill && Object.keys(o.prefill).length), name: lead.name, questionnaireLink: questionnaireLink(t), signer: signer() });

export async function sendRecap(id: string, o: RecapInput, override?: Override) {
  const lead = await getLead(id);
  if (!lead) throw new Error('No such lead.');
  const t = await ensureQuestionnaireToken(id);
  // Answers we already have from the call start the questionnaire off; the client can change them.
  if (!lead.questionnaireAt) {
    const merged = { ...privatePart(lead.questionnaire), ...o.prefill };
    await update(id, { questionnaire: Object.keys(merged).length ? merged : null });
  }
  const ok = await send(id, 'B', lead.email, edited(mailB(lead, o, t), override, questionnaireLink(t)));
  await setStage(id, 'recap_sent', 'Nudge for the questionnaire', addBusinessDays(new Date(), 5));
  return ok;
}

export async function leadByQuestionnaireToken(t: string) {
  return db.query.leads.findFirst({ where: eq(leads.questionnaireToken, t) });
}

/** A refusal worded for the client: safe to show them as it is. Any other error stays on our side. */
export class ClientError extends Error {}

export async function submitQuestionnaire(t: string, answers: Questionnaire) {
  const lead = await leadByQuestionnaireToken(t);
  if (!lead) throw new ClientError('This link is not valid.');
  await update(lead.id, {
    // Their answers replace our pre-fill; our call notes stay.
    questionnaire: { ...privatePart(lead.questionnaire), ...answers },
    questionnaireAt: new Date(),
    nextAction: 'Build the quote and send the proposal',
    nextActionAt: addBusinessDays(new Date(), 2),
    ...(answers.company && !lead.company ? { company: answers.company } : {}),
  });
  await log(lead.id, 'questionnaire', { answered: Object.keys(answers).length });
  await notifyStudio(lead, 'Questionnaire in', `${Object.keys(answers).length} answers. The quote is due within two business days.`);
  await checkKickoff(lead.id);
  return lead;
}

/* ── Stage 4: quote + proposal ─────────────────────────────────────────── */

export async function saveQuote(id: string, quote: QuoteInput) {
  await update(id, {
    quote,
    ...(quote.client ? { company: quote.client } : {}),
  });
  await log(id, 'quote:saved', { total: computeQuote(quote).total });
}

/**
 * The estimator inside a lead saves as you go. The quote is written every
 * time; the log gets one line a sitting, not one a keystroke.
 */
export async function autosaveQuote(id: string, quote: QuoteInput) {
  const row = await update(id, { quote });
  if (!row) throw new Error('No such lead.');
  const last = await db.query.events.findFirst({
    where: and(eq(events.leadId, id), eq(events.kind, 'quote:saved')),
    orderBy: desc(events.at),
  });
  if (!last || Date.now() - last.at.getTime() > 30 * 60_000) await log(id, 'quote:saved', { total: computeQuote(quote).total });
}

export const proposalLink = (t: string) => `${siteUrl()}/p/${t}`;

/** The lead's saved quote with the lead's own email and company filled in. */
export function leadQuote(lead: Lead): QuoteInput | null {
  if (!lead.quote) return null;
  return { ...lead.quote, email: lead.email, client: lead.quote.client || lead.company || '' };
}

/** The proposal as it would be sent now: the saved quote with the lead's wording edits. */
export function leadProposalDoc(lead: Lead, now = new Date()) {
  const quote = leadQuote(lead);
  if (!quote) return null;
  const q = computeQuote(quote);
  try { return buildProposal(quoteWithProposalEdits(q, lead.proposalEdits), now, lead.proposalEdits); }
  catch { return buildProposal(q, now, lead.proposalEdits); }
}

/** Wording changes from the studio editor. Null clears them. */
export async function saveProposalEdits(id: string, edits: ProposalEdits | null) {
  await update(id, { proposalEdits: hasEdits(edits) ? edits : null });
  await log(id, edits ? 'proposal:edited' : 'proposal:edits-cleared', edits ? { blocks: Object.keys(edits.blocks ?? {}).length, extra: Object.keys(edits.extra ?? {}).length } : undefined);
}

export async function createAndSendProposal(id: string) {
  const lead = await getLead(id);
  if (!lead) throw new Error('No such lead.');
  const quote = leadQuote(lead);
  if (!quote) throw new Error('Save a quote for this lead first (open the estimator from this page).');
  const q = quoteWithProposalEdits(computeQuote(quote), lead.proposalEdits);
  const now = new Date();
  const proposalToken = token();
  const expiresAt = addDays(now, PROPOSAL_VALID_DAYS);
  const outgoing = E.emailCWithEdits({
    name: lead.name,
    company: quote.client || 'your project',
    q,
    proposalLink: proposalLink(proposalToken),
    validUntil: expiresAt,
    calLink: calLink(),
    signer: signer(),
    timeline: lead.proposalEdits?.timeline,
    questionnaireDone: Boolean(lead.questionnaireAt),
  }, lead.proposalEdits?.email);

  // One live proposal at a time: anything older still unsigned is voided.
  await db
    .update(proposals)
    .set({ status: 'void' })
    .where(and(eq(proposals.leadId, id), inArray(proposals.status, ['draft', 'sent', 'expired'])));

  const [p] = await db
    .insert(proposals)
    .values({
      leadId: id,
      token: proposalToken,
      quote,
      priced: q,
      edits: hasEdits(lead.proposalEdits) ? lead.proposalEdits : null,
      sentAt: now,
      expiresAt,
      status: 'sent',
    })
    .returning();

  const ok = await send(
    id,
    'C',
    lead.email,
    outgoing,
  );
  await setStage(id, 'proposal_sent', 'Nudge, day 5', addDays(now, 5));
  return { proposal: p, sent: ok };
}

export async function proposalByToken(t: string) {
  return db.query.proposals.findFirst({ where: eq(proposals.token, t) });
}

export async function markProposalViewed(p: Proposal) {
  if (p.viewedAt) return;
  await db.update(proposals).set({ viewedAt: new Date() }).where(eq(proposals.id, p.id));
  await log(p.leadId, 'proposal:viewed');
}

/** The quote as it was priced when sent. Proposals from before `priced` existed are recomputed. */
export function proposalQuote(p: Proposal) {
  return p.priced ?? quoteWithProposalEdits(computeQuote(p.quote), p.edits);
}

/** Money a client paid before signing (an invoice made by hand). Signing then bills only the rest. */
export async function paidBeforeSigning(leadId: string) {
  const rows = await db.select({ amount: payments.amount }).from(payments).where(and(eq(payments.leadId, leadId), eq(payments.status, 'paid')));
  return rows.reduce((sum, r) => sum + r.amount, 0);
}

/** The document as sent: the frozen quote and the frozen wording edits. */
export function proposalDoc(p: Proposal) {
  return buildProposal(proposalQuote(p), p.createdAt, p.edits);
}

/* ── Stage 5: signature → deposit ──────────────────────────────────────── */

export async function signProposal(t: string, s: { name: string; email: string; ip: string; ua: string }) {
  const p = await proposalByToken(t);
  if (!p) throw new ClientError('This proposal link is not valid.');
  if (p.status === 'signed') throw new ClientError('This proposal has already been signed.');
  if (p.status === 'void') throw new ClientError('This proposal has been replaced. Check your email for the current one.');
  if (p.expiresAt.getTime() < Date.now()) throw new ClientError('This proposal has expired. Reply to our email and we will re-quote.');
  const lead = await getLead(p.leadId);
  if (!lead) throw new Error('No such lead.');

  const doc = proposalDoc(p);
  const unsigned = await renderProposalPdf(doc);
  const docHash = createHash('sha256').update(unsigned).digest('hex');
  const signedAt = new Date();

  const [signed] = await db
    .update(proposals)
    .set({ status: 'signed', signedAt, signerName: s.name, signerEmail: s.email, signerIp: s.ip, signerUa: s.ua, docHash })
    .where(and(eq(proposals.id, p.id), ne(proposals.status, 'signed')))
    .returning();
  if (!signed) throw new ClientError('This proposal has already been signed.');
  await log(lead.id, 'proposal:signed', { signerName: s.name, signerEmail: s.email, ip: s.ip, docHash });

  const pdf = await renderProposalPdf(doc, {
    signerName: s.name,
    signerEmail: s.email,
    signedAt,
    ip: s.ip,
    userAgent: s.ua,
    docHash,
    studioSigner: process.env.OCE_LEGAL_NAME || 'OCE Labs',
  });
  const attachment: Attachment = { filename: proposalFileName(doc.client).replace(/\.pdf$/, '-signed.pdf'), contentType: 'application/pdf', data: pdf };

  // Payment schedule from the signed quote; the deposit goes out now.
  const q = proposalQuote(p);
  await db.delete(payments).where(and(eq(payments.leadId, lead.id), eq(payments.status, 'scheduled')));

  // Paid ahead of signing (an invoice made by hand): bill only what's left, at launch.
  const paidRows = await db.select().from(payments).where(and(eq(payments.leadId, lead.id), eq(payments.status, 'paid')));
  const paidSum = paidRows.reduce((sum, r) => sum + r.amount, 0);
  if (paidSum > 0) {
    await db.update(payments).set({ proposalId: p.id }).where(and(eq(payments.leadId, lead.id), eq(payments.status, 'paid')));
    const balance = Math.max(0, q.total - paidSum);
    if (balance > 0 && p.edits?.payments?.length) {
      let credit = paidSum;
      const remaining = q.payments.flatMap((pay, i) => {
        const applied = Math.min(credit, pay.amount);
        credit -= applied;
        const amount = pay.amount - applied;
        return amount ? [{ leadId: lead.id, proposalId: p.id, stageIndex: i, label: pay.label, pct: 0, amount, trigger: pay.trigger, dueDays: pay.dueDays, status: 'scheduled' as const }] : [];
      });
      await db.insert(payments).values(remaining);
    } else if (balance > 0) {
      const last = q.payments[q.payments.length - 1];
      await db.insert(payments).values({
        leadId: lead.id,
        proposalId: p.id,
        stageIndex: Math.max(...paidRows.map((r) => r.stageIndex)) + 1,
        label: 'Balance',
        pct: Math.round((balance / q.total) * 100),
        amount: balance,
        trigger: last.trigger,
        dueDays: last.dueDays,
        status: 'scheduled',
      });
    }
    await log(lead.id, 'payments:paid-ahead', { paid: paidSum, balance });
    const to = [lead.email, s.email.toLowerCase()].filter((e, i, a) => a.indexOf(e) === i).join(', ');
    await send(lead.id, 'D', to, E.emailD({ name: lead.name, depositAmount: 0, paidAlready: paidSum, balance, customPaymentSchedule: Boolean(p.edits?.payments?.length), questionnaireDone: Boolean(lead.questionnaireAt), folderLink: process.env.CLIENT_FOLDER_LINK, signer: signer() }), [attachment]);
    await notifyStudio(lead, 'Proposal signed', `Signed by ${s.name} <${s.email}>. ${usd.format(paidSum)} was already paid.${balance > 0 ? p.edits?.payments?.length ? ` ${usd.format(balance)} remains on the signed custom schedule.` : ` The ${usd.format(balance)} balance is scheduled for launch.` : ''}`);
    await setStage(lead.id, 'signed', 'Chase the kickoff items', addBusinessDays(signedAt, 3));
    await checkKickoff(lead.id);
    return { proposal: signed, pdf, invoiceError: null };
  }

  const rows = await db
    .insert(payments)
    .values(
      q.payments.map((pay, i) => ({
        leadId: lead.id,
        proposalId: p.id,
        stageIndex: i,
        label: pay.label,
        pct: pay.pct,
        amount: pay.amount,
        trigger: pay.trigger,
        dueDays: pay.dueDays,
        status: 'scheduled' as const,
      })),
    )
    .returning();

  let invoiceError: string | null = null;
  try {
    await sendPayment(lead, rows[0], p.quote);
  } catch (e) {
    invoiceError = e instanceof Error ? e.message : 'Stripe failed';
    await log(lead.id, 'invoice:error', { stage: 0, error: invoiceError });
  }

  // The signed copy goes to the lead and, if they typed a different one, the signer.
  const to = [lead.email, s.email.toLowerCase()].filter((e, i, a) => a.indexOf(e) === i).join(', ');
  await send(lead.id, 'D', to, E.emailD({ name: lead.name, depositAmount: rows[0].amount, full: rows.length === 1, questionnaireDone: Boolean(lead.questionnaireAt), folderLink: process.env.CLIENT_FOLDER_LINK, signer: signer() }), [attachment]);
  await notifyStudio(lead, 'Proposal signed', `Signed by ${s.name} <${s.email}>. ${invoiceError ? `The deposit invoice failed: ${invoiceError}` : 'The deposit invoice went out through Stripe.'}`);
  await setStage(lead.id, 'signed', invoiceError ? `Deposit invoice failed: ${invoiceError}` : 'Chase the kickoff items', addBusinessDays(signedAt, 3));
  return { proposal: signed, pdf, invoiceError };
}

/** Create and send one scheduled payment as a Stripe invoice. */
export async function sendPayment(lead: Lead, pay: Payment, quote: QuoteInput, extras: Array<{ label: string; amount: number }> = []) {
  if (pay.status !== 'scheduled') throw new Error(`Payment "${pay.label}" was already ${pay.status}.`);
  // Describe the invoice from the signed proposal, not today's price book.
  const signedP = pay.proposalId ? await db.query.proposals.findFirst({ where: eq(proposals.id, pay.proposalId) }) : null;
  const q = signedP ? proposalQuote(signedP) : computeQuote(quote);
  const customer = await findOrCreateCustomer(lead.email, quote.client || lead.company || lead.name);
  const invoice = await createDraftInvoice({
    customer,
    amount: pay.amount,
    line: `${q.pkg.label}${quote.client ? ` for ${quote.client}` : ''}: ${pay.label.toLowerCase()}${pay.pct ? ` (${pay.pct}%)` : ''}`,
    memo: `${pay.label}, ${pay.pct ? `${pay.pct}% of ${usd.format(q.total)}` : usd.format(pay.amount)}. ${pay.trigger}.`,
    dueDays: pay.dueDays,
    metadata: { lead: lead.id, stage: String(pay.stageIndex), package: q.pkg.label },
  });
  for (const x of extras) {
    await stripe('/invoiceitems', { customer, invoice: invoice.id, currency: 'usd', amount: String(Math.round(x.amount * 100)), description: x.label });
  }
  const sent = await finalizeAndSend(invoice.id);
  await db
    .update(payments)
    .set({ status: 'sent', stripeInvoiceId: sent.id, stripeUrl: dashboardUrl(sent), sentAt: new Date() })
    .where(eq(payments.id, pay.id));
  await log(lead.id, 'invoice:sent', { stage: pay.stageIndex, label: pay.label, amount: pay.amount, invoice: sent.id, extras });
  return sent;
}

/** Custom phase invoices are sent one at a time from the signed schedule. */
export async function sendCustomPayment(id: string, stageIndex: number) {
  const lead = await getLead(id);
  if (!lead?.quote) throw new Error('No quote on this lead.');
  const signed = await db.query.proposals.findFirst({ where: and(eq(proposals.leadId, id), eq(proposals.status, 'signed')), orderBy: desc(proposals.createdAt) });
  if (!signed?.edits?.payments?.length) throw new Error('This lead has no signed custom payment schedule.');
  if (!Number.isInteger(stageIndex) || stageIndex < 0) throw new Error('Choose a payment stage.');
  const pay = await db.query.payments.findFirst({
    where: and(eq(payments.leadId, id), eq(payments.proposalId, signed.id), eq(payments.stageIndex, stageIndex), eq(payments.status, 'scheduled')),
  });
  if (!pay) throw new Error('That payment is not scheduled or was already invoiced.');
  await sendPayment(lead, pay, signed.quote);
}

/** The fields of a Stripe invoice the webhook needs. */
export type PaidInvoice = {
  id: string;
  livemode?: boolean;
  amount_paid?: number;
  customer_email?: string | null;
  billing_reason?: string | null;
  metadata?: Record<string, string> | null;
};

/** Stripe webhook: invoice.paid. */
export async function handleInvoicePaid(inv: PaidInvoice) {
  const pay = await db.query.payments.findFirst({ where: eq(payments.stripeInvoiceId, inv.id) });
  if (!pay) return recordHandInvoice(inv);
  if (pay.status === 'paid') return null;
  await db.update(payments).set({ status: 'paid', paidAt: new Date() }).where(eq(payments.id, pay.id));
  await log(pay.leadId, 'invoice:paid', { stage: pay.stageIndex, label: pay.label, amount: pay.amount });
  if (pay.stageIndex === 0) await checkKickoff(pay.leadId);
  return pay;
}

/**
 * A paid invoice we didn't schedule: one made by hand, from the estimator or
 * the Stripe dashboard. Matched to its lead by the invoice's lead tag, else
 * by the client's email, and recorded as paid so the lead knows it's in.
 * Retainer invoices are subscriptions and are left alone.
 */
async function recordHandInvoice(inv: PaidInvoice) {
  if (inv.billing_reason && inv.billing_reason !== 'manual') return null;
  const amount = Math.round((inv.amount_paid ?? 0) / 100);
  if (amount <= 0) return null;

  let lead = inv.metadata?.lead ? await getLead(inv.metadata.lead) : undefined;
  if (!lead && inv.customer_email) {
    lead = await db.query.leads.findFirst({ where: eq(leads.email, inv.customer_email.toLowerCase()), orderBy: desc(leads.createdAt) });
  }
  if (!lead) return null;

  const existing = await db.select().from(payments).where(eq(payments.leadId, lead.id));
  const p = await db.query.proposals.findFirst({
    where: and(eq(proposals.leadId, lead.id), ne(proposals.status, 'void')),
    orderBy: desc(proposals.createdAt),
  });
  const total = p ? proposalQuote(p).total : lead.quote ? computeQuote(lead.quote).total : 0;
  const [row] = await db
    .insert(payments)
    .values({
      leadId: lead.id,
      proposalId: p?.id ?? null,
      stageIndex: existing.length ? Math.max(...existing.map((r) => r.stageIndex)) + 1 : 0,
      label: 'Payment, invoiced by hand',
      pct: total ? Math.round((amount / total) * 100) : 0,
      amount,
      trigger: 'Invoiced outside the proposal schedule',
      dueDays: 0,
      status: 'paid',
      stripeInvoiceId: inv.id,
      stripeUrl: dashboardUrl({ id: inv.id, livemode: Boolean(inv.livemode) }),
      sentAt: new Date(),
      paidAt: new Date(),
    })
    .returning();
  await log(lead.id, 'invoice:paid', { stage: row.stageIndex, label: row.label, amount, invoice: inv.id, byHand: true });
  const unsigned = p?.status !== 'signed';
  await notifyStudio(
    lead,
    'Payment in',
    `${usd.format(amount)} paid on a Stripe invoice made outside the proposal. It's recorded on this lead.` +
      (unsigned ? ' The proposal isn\u2019t signed yet; ask them to sign it. Signing won\u2019t bill them again.' : ''),
  );
  if (row.stageIndex === 0) await checkKickoff(lead.id);
  return row;
}

/* ── Stage 6: kickoff ──────────────────────────────────────────────────── */

export async function markBrandFiles(id: string) {
  await update(id, { brandFilesAt: new Date() });
  await log(id, 'kickoff:brand-files');
  await checkKickoff(id);
}

export async function markCopy(id: string) {
  await update(id, { copyAt: new Date() });
  await log(id, 'kickoff:copy');
  await checkKickoff(id);
}

/** When all four items are in, kickoff happens by itself. */
export async function checkKickoff(id: string) {
  const lead = await getLead(id);
  if (!lead || lead.kickoffAt || !lead.quote) return false;
  if (!lead.questionnaireAt || !lead.brandFilesAt || !lead.copyAt) return false;
  const deposit = await db.query.payments.findFirst({ where: and(eq(payments.leadId, id), eq(payments.stageIndex, 0)) });
  if (!deposit || deposit.status !== 'paid') return false;

  // The timeline they signed, not whatever the quote says now.
  const signed = await db.query.proposals.findFirst({ where: and(eq(proposals.leadId, id), eq(proposals.status, 'signed')), orderBy: desc(proposals.createdAt) });
  const q = signed ? proposalQuote(signed) : computeQuote(lead.quote);
  const kickoff = new Date();
  const days = q.weeks[1] * 7; // the high end: a date in writing should be one we can keep
  const launch = addDays(kickoff, days);
  const company = lead.quote.client || lead.company || 'your project';
  await update(id, { kickoffAt: kickoff, launchAt: launch });
  await send(
    id,
    'E',
    lead.email,
    E.emailE({
      name: lead.name,
      company,
      kickoff,
      launch,
      contentDeadline: addDays(kickoff, CONTENT_DEADLINE_DAYS),
      firstLook: addBusinessDays(kickoff, FIRST_LOOK_DAYS),
      designReview: addDays(kickoff, Math.round(days * 0.35)),
      stagingReview: addDays(kickoff, Math.round(days * 0.85)),
      signer: signer(),
    }),
  );
  await setStage(id, 'building', 'Friday update', nextFriday(kickoff));
  return true;
}

function nextFriday(from: Date) {
  const d = new Date(from);
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7 || 7));
  d.setHours(9, 0, 0, 0);
  return d;
}

/* ── Stage 7: build ────────────────────────────────────────────────────── */

export async function approveDesign(id: string) {
  const lead = await getLead(id);
  if (!lead || !lead.quote) throw new Error('No quote on this lead.');
  await update(id, { designApprovedAt: new Date() });
  await log(id, 'review:design-approved');
  const signed = await db.query.proposals.findFirst({ where: and(eq(proposals.leadId, id), eq(proposals.status, 'signed')), orderBy: desc(proposals.createdAt) });
  if (signed?.edits?.payments?.length) return;
  // Web App: the 30% design-approved payment goes out now.
  const mid = await db.query.payments.findFirst({
    where: and(eq(payments.leadId, id), eq(payments.status, 'scheduled'), eq(payments.label, 'Design approved')),
  });
  if (mid) await sendPayment(lead, mid, lead.quote);
}

/** What the final invoice will come to: unsent milestones fold into it, plus change orders. */
async function finalAmount(id: string, extras: Array<{ label: string; amount: number }>) {
  const remaining = await db.select().from(payments).where(and(eq(payments.leadId, id), eq(payments.status, 'scheduled')));
  if (!remaining.length) return 0;
  return remaining.reduce((s, e) => s + e.amount, 0) + extras.reduce((s, x) => s + x.amount, 0);
}

const mailG = (lead: Lead, amount: number, extras: Array<{ label: string; amount: number }>) =>
  E.emailG({ name: lead.name, company: lead.quote?.client || lead.company || 'your site', amount, changeOrders: extras.map((x) => `${x.label}, ${usd.format(x.amount)}`).join('; ') || null, signer: signer() });

/** Whether approving staging sends Email G: not on a signed custom schedule, which invoices phase by phase. */
export async function stagingSendsEmail(id: string) {
  const signed = await db.query.proposals.findFirst({ where: and(eq(proposals.leadId, id), eq(proposals.status, 'signed')), orderBy: desc(proposals.createdAt) });
  return !signed?.edits?.payments?.length;
}

export async function approveStaging(id: string, extras: Array<{ label: string; amount: number }> = [], override?: Override) {
  const lead = await getLead(id);
  if (!lead || !lead.quote) throw new Error('No quote on this lead.');
  await update(id, { stagingApprovedAt: new Date() });
  await log(id, 'review:staging-approved', { extras });
  const signed = await db.query.proposals.findFirst({ where: and(eq(proposals.leadId, id), eq(proposals.status, 'signed')), orderBy: desc(proposals.createdAt) });
  if (signed?.edits?.payments?.length) {
    if (extras.length) throw new Error('Add change orders to a separate invoice for a custom payment schedule.');
    await setStage(id, 'review', 'Send custom payment milestones when each phase is approved', null);
    return;
  }
  const remaining = await db
    .select()
    .from(payments)
    .where(and(eq(payments.leadId, id), eq(payments.status, 'scheduled')))
    .orderBy(payments.stageIndex);
  const final = remaining[remaining.length - 1];
  let amount = 0;
  if (final) {
    // Any earlier unsent milestones fold into the final invoice.
    const earlier = remaining.slice(0, -1);
    for (const e of earlier) {
      await db.update(payments).set({ status: 'void' }).where(eq(payments.id, e.id));
    }
    const folded = earlier.map((e) => ({ label: `${e.label} (${e.pct}%)`, amount: e.amount }));
    amount = final.amount + earlier.reduce((s, e) => s + e.amount, 0) + extras.reduce((s, x) => s + x.amount, 0);
    await sendPayment(lead, final, lead.quote, [...folded, ...extras]);
  }
  await send(id, 'G', lead.email, edited(mailG(lead, amount, extras), override));
  await setStage(id, 'review', 'Go live when the final invoice is paid', null);
}

/* ── Stages 8–10: launch, handover, day 30 ─────────────────────────────── */

export type LaunchInput = { domain: string; analyticsLink?: string; repoLink?: string; hostingLink?: string; searchConsoleLink?: string; guideLink?: string };

const fixUntil = (lead: Lead, from: Date) => addDays(from, lead.quote ? warrantyDays(lead.quote.kind) : WARRANTY_DAYS);
const mailH = (lead: Lead, o: LaunchInput, until: Date) => E.emailH({ ...o, name: lead.name, until, signer: signer() });

export async function markLaunched(id: string, o: LaunchInput, override?: Override) {
  const lead = await getLead(id);
  if (!lead) throw new Error('No such lead.');
  const now = new Date();
  const until = fixUntil(lead, now);
  const mail = edited(mailH(lead, o, until), override);
  await update(id, { domain: o.domain, handoverAt: now, launchAt: now });
  await send(id, 'H', lead.email, mail);
  await setStage(id, 'launched', 'Day-30 email (drafted for you)', until);
}

/* ── Email drafts ──────────────────────────────────────────────────────── */

export type DraftKind = 'emailA' | 'emailA2' | 'recap' | 'stagingApproved' | 'launched' | 'retainerStart';

/**
 * The email a studio button would send, written out for one of us to read
 * and edit first. Nothing is sent or changed here, except that the recap
 * needs its questionnaire link to exist.
 */
export async function previewEmail(
  id: string,
  kind: DraftKind,
  input: { topic?: string; recap?: RecapInput; extras?: Array<{ label: string; amount: number }>; launch?: LaunchInput; monthly?: number; startAt?: Date },
): Promise<{ to: string; mail: E.Email; mustKeep?: string }> {
  const lead = await getLead(id);
  if (!lead) throw new Error('No such lead.');
  const to = lead.email;
  switch (kind) {
    case 'emailA':
      return { to, mail: await mailA(lead, input.topic) };
    case 'emailA2':
      return { to, mail: mailA2(lead) };
    case 'recap': {
      if (!input.recap) throw new Error('Fill in the recap first.');
      const t = await ensureQuestionnaireToken(id);
      return { to, mail: mailB(lead, input.recap, t), mustKeep: questionnaireLink(t) };
    }
    case 'stagingApproved': {
      const extras = input.extras ?? [];
      return { to, mail: mailG(lead, await finalAmount(id, extras), extras) };
    }
    case 'launched':
      if (!input.launch?.domain) throw new Error('Enter the live domain.');
      return { to, mail: mailH(lead, input.launch, fixUntil(lead, new Date())) };
    case 'retainerStart':
      if (!(input.monthly && input.monthly > 0)) throw new Error('Enter a monthly price.');
      if (!input.startAt || Number.isNaN(input.startAt.getTime())) throw new Error('Pick a start date.');
      return { to, mail: mailJ(lead, input.monthly, input.startAt) };
  }
}

/* ── Retainer ──────────────────────────────────────────────────────────── */

/** Monthly subscription in Stripe, invoiced by email; confirmation email to the client. */
const mailJ = (lead: Lead, monthly: number, startAt: Date) => E.emailJ({ name: lead.name, domain: lead.domain, monthly, startAt, signer: signer() });

export async function startRetainer(id: string, monthly: number, startAt: Date, override?: Override) {
  const lead = await getLead(id);
  if (!lead) throw new Error('No such lead.');
  const mail = edited(mailJ(lead, monthly, startAt), override);
  if (lead.retainerSubId && lead.retainerStatus === 'active') throw new Error('This client already has an active retainer.');
  if (!(monthly > 0)) throw new Error('Enter a monthly price.');
  const customer = await findOrCreateCustomer(lead.email, lead.quote?.client || lead.company || lead.name);
  const sub = await createRetainer({
    customer,
    monthly,
    startAt,
    label: `Monthly retainer${lead.domain ? ` for ${lead.domain}` : ''}`,
    metadata: { lead: lead.id },
  });
  await update(id, { retainerMonthly: Math.round(monthly), retainerSubId: sub.id, retainerStartAt: startAt, retainerStatus: 'active' });
  await log(id, 'retainer:started', { monthly, startAt, subscription: sub.id });
  await send(id, 'J', lead.email, mail);
  if (!lead.closedAt) await setStage(id, 'closed_won');
  return sub;
}

export async function stopRetainer(id: string) {
  const lead = await getLead(id);
  if (!lead?.retainerSubId) throw new Error('No retainer on this lead.');
  const sub = await endRetainer(lead.retainerSubId) as { cancel_at?: number; current_period_end?: number; items?: { data?: Array<{ current_period_end?: number }> } };
  const endTs = sub.cancel_at ?? sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end;
  const until = endTs ? new Date(endTs * 1000) : new Date();
  await update(id, { retainerStatus: 'ending' });
  await log(id, 'retainer:cancelled', { until });
  await send(id, 'Jend', lead.email, E.emailJEnd({ name: lead.name, until, signer: signer() }));
  return until;
}

/** Stripe webhook: the subscription has actually ended. */
export async function handleRetainerEnded(subId: string) {
  const lead = await db.query.leads.findFirst({ where: eq(leads.retainerSubId, subId) });
  if (!lead) return;
  await update(lead.id, { retainerStatus: 'ended' });
  await log(lead.id, 'retainer:ended');
}

export const retainerDashboard = (subId: string) =>
  `https://dashboard.stripe.com/${stripeLive() ? '' : 'test/'}subscriptions/${subId}`;

export async function closeLead(id: string, won: boolean) {
  await setStage(id, won ? 'closed_won' : 'closed_lost');
}

/* ── Test leads ────────────────────────────────────────────────────────── */

export async function setTest(id: string, test: boolean) {
  await update(id, { test });
  await log(id, test ? 'test:marked' : 'test:cleared');
}

/**
 * Only a lead marked as test can go; everything else is a record. The rows
 * under it (events, proposals, payments) cascade. Anything it created in
 * Stripe stays there.
 */
export async function deleteLead(id: string) {
  const lead = await getLead(id);
  if (!lead) throw new Error('Lead not found.');
  if (!lead.test) throw new Error('Only a lead marked as test can be deleted.');
  await db.delete(leads).where(eq(leads.id, id));
}

/* ── Dashboard ─────────────────────────────────────────────────────────── */

export async function dashboardStats(now = new Date()) {
  const [rows, pays] = await Promise.all([
    db.select().from(leads).where(eq(leads.test, false)),
    db
      .select({ amount: payments.amount, status: payments.status, paidAt: payments.paidAt })
      .from(payments)
      .innerJoin(leads, eq(payments.leadId, leads.id))
      .where(eq(leads.test, false)),
  ]);
  return computeDashboard(rows, pays, now);
}

/* ── The daily job ─────────────────────────────────────────────────────── */

export type CronReport = string[];

export async function runDaily(now = new Date()): Promise<CronReport> {
  const out: CronReport = [];
  const open = await db.select().from(leads).where(and(isNull(leads.closedAt)));
  const ids = open.map((l) => l.id);
  const [evs, props] = ids.length
    ? await Promise.all([
        db.select({ leadId: events.leadId, kind: events.kind, at: events.at }).from(events).where(inArray(events.leadId, ids)),
        db.select().from(proposals).where(and(inArray(proposals.leadId, ids), eq(proposals.status, 'sent'))).orderBy(desc(proposals.createdAt)),
      ])
    : [[], []];

  for (const lead of open) {
    try {
      const p = props.find((x) => x.leadId === lead.id) ?? null;
      const item = dueToday(upcoming(lead, evs.filter((e) => e.leadId === lead.id), p, now), now);
      if (!item) continue;
      const company = (p?.quote.client || lead.quote?.client || lead.company || 'your project');

      switch (item.kind) {
        case 'A2':
          await sendEmailA2(lead.id);
          out.push(`A2 → ${lead.email}`);
          break;
        case 'closeLost':
          await closeLead(lead.id, false);
          out.push(`closed lost (no reply) ${lead.email}`);
          break;
        case 'Qnudge':
          if (!lead.questionnaireToken) break;
          await send(lead.id, 'Qnudge', lead.email, E.emailQuestionnaireNudge({ name: lead.name, questionnaireLink: questionnaireLink(lead.questionnaireToken), signer: signer() }));
          await update(lead.id, { nextAction: 'Questionnaire still out', nextActionAt: addBusinessDays(now, 5) });
          out.push(`questionnaire nudge → ${lead.email}`);
          break;
        case 'expire':
          if (!p) break;
          await db.update(proposals).set({ status: 'expired' }).where(eq(proposals.id, p.id));
          await update(lead.id, { nextAction: 'Proposal expired: re-quote or close', nextActionAt: now });
          await log(lead.id, 'proposal:expired');
          out.push(`proposal expired ${lead.email}`);
          break;
        case 'C12':
        case 'C5': {
          if (!p?.sentAt) break;
          const last = item.kind === 'C12';
          await send(lead.id, item.kind, lead.email, E.emailCNudge({ name: lead.name, company, proposalLink: proposalLink(p.token), validUntil: p.expiresAt, last, signer: signer() }));
          await update(lead.id, last ? { nextAction: 'Proposal expires', nextActionAt: p.expiresAt } : { nextAction: 'Nudge, day 12', nextActionAt: addDays(p.sentAt, 12) });
          out.push(`C day-${last ? 12 : 5} → ${lead.email}`);
          break;
        }
        case 'F': {
          // Friday updates are drafted on Fridays only.
          if (now.getDay() !== 5 || !item.week) break;
          await draft(lead.id, `F:${item.week}`, lead.email, E.emailF({ name: lead.name, company, week: item.week, launch: lead.launchAt, signer: signer() }));
          await update(lead.id, { nextAction: `Send the week ${item.week} update (drafted)`, nextActionAt: now });
          out.push(`F week ${item.week} drafted for ${lead.email}`);
          break;
        }
        case 'I':
          await draft(lead.id, 'I', lead.email, E.emailI({ name: lead.name, domain: lead.domain || 'the site', days: lead.quote ? warrantyDays(lead.quote.kind) : WARRANTY_DAYS, monthly: lead.quote ? computeQuote(lead.quote).monthly || null : null, signer: signer() }));
          await update(lead.id, { nextAction: 'Send the fix-period email (drafted), then close', nextActionAt: now });
          out.push(`I drafted for ${lead.email}`);
          break;
      }
    } catch (e) {
      out.push(`ERROR ${lead.email}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return out;
}

/** Skip, or un-skip, one automatic step on a lead. The job reads the newest of the two. */
export async function setSkip(id: string, kind: AutoKind, skip: boolean) {
  await log(id, `${skip ? 'skip' : 'unskip'}:${kind}`);
}

/**
 * The studio's home: every lead, and for the open ones what Today needs
 * (their log and the proposal that's out), loaded in three queries.
 */
export async function homeData() {
  const all = await listLeads();
  const open = all.filter((l) => !l.closedAt);
  const ids = open.map((l) => l.id);
  const [evs, props] = ids.length
    ? await Promise.all([
        db.select({ leadId: events.leadId, kind: events.kind, at: events.at }).from(events).where(inArray(events.leadId, ids)),
        db.select().from(proposals).where(and(inArray(proposals.leadId, ids), eq(proposals.status, 'sent'))).orderBy(desc(proposals.createdAt)),
      ])
    : [[], []];
  const rows = open.map((lead) => ({
    lead: { ...lead, hasQuote: Boolean(lead.quote) },
    events: evs.filter((e) => e.leadId === lead.id),
    proposal: props.find((x) => x.leadId === lead.id) ?? null,
  }));
  return { all, rows };
}

/** The lead's automatic steps, for its page. */
export function leadUpcoming(lead: Lead, log: Array<{ kind: string; at: Date }>, props: Proposal[], now = new Date()) {
  const p: FlowProposal = props.find((x) => x.status === 'sent') ?? null;
  return upcoming(lead, log, p, now);
}

/* ── Summaries for the studio UI ───────────────────────────────────────── */

export function quoteSummary(quote: QuoteInput | null, edits?: ProposalEdits | null) {
  if (!quote) return null;
  let q = computeQuote(quote);
  try { q = quoteWithProposalEdits(q, edits); } catch { /* The schedule must be fixed before sending. */ }
  return { total: usd.format(q.total), pkg: q.pkg.label, weeks: edits?.timeline || weeksLabel(q.weeks), deposit: usd.format(q.payments[0].amount) };
}
