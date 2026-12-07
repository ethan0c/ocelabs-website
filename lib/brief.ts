import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import {
  ADDONS,
  CUSTOM_KINDS,
  PACKAGES,
  RETAINERS,
  RUSH,
  sanitise,
  usd,
  weeksLabel,
  type Kind,
  type QuoteInput,
} from '@/lib/pricing';

/*
 * "Price it" in the estimator: the project as we'd describe it to each other,
 * in, and a first pass at the quote out, with the reasons and what to ask
 * before trusting it. A draft for one of us to check, never sent as is. The
 * price book below is the same one the estimator uses, so the model only
 * ever picks from things we sell, and the estimator does the arithmetic.
 */

export type BriefDraft = {
  input: QuoteInput;
  summary: string;
  reasons: string[];
  questions: string[];
};

const KINDS = Object.keys(PACKAGES) as Kind[];
const SELLABLE_RETAINERS = RETAINERS.filter((r) => r.id !== 'custom');

function priceBook() {
  const packages = KINDS.map((k) => {
    const p = PACKAGES[k];
    const pages = p.pages ? `${p.pages} pages included, then ${usd.format(p.extraPage)} a page` : 'no page count';
    return `- ${k}: ${p.label}, ${usd.format(p.base)}. ${p.blurb} ${pages}. ${weeksLabel(p.weeks)}.`;
  }).join('\n');

  const addons = ADDONS.map((a) => {
    const bits = [
      `${a.id}: ${a.label}, ${usd.format(a.price)}${a.unit ? ` ${a.unit}` : ''}`,
      a.custom != null ? `built custom ${usd.format(a.custom)} (only on ${CUSTOM_KINDS.join(' or ')})` : '',
      a.tools ? `set up with ${a.tools}` : '',
      a.includedIn?.length ? `already included in ${a.includedIn.join(', ')}` : '',
      a.not?.length ? `not offered on ${a.not.join(', ')}` : '',
      a.ask ?? '',
    ].filter(Boolean);
    return `- ${bits.join('. ')}`;
  }).join('\n');

  const rush = RUSH.map((r) => `- ${r.id}: ${r.label}, +${r.pct}%${r.not?.length ? `, not offered on ${r.not.join(', ')}` : ''}`).join('\n');
  const retainers = SELLABLE_RETAINERS.map((r) => `- ${r.id}: ${r.label}${r.monthly ? `, ${usd.format(r.monthly)} a month` : ''}`).join('\n');

  return `PACKAGES\n${packages}\n\nADD-ONS (id: what it is)\n${addons}\n\nTIMELINE\n${rush}\n\nAFTER LAUNCH\n${retainers}`;
}

const SYSTEM = `You help a two-person web studio price a project. You get the project described in their own words (call notes, the client's message, questionnaire answers, or a few lines). You pick from the studio's price book only, and the studio's own estimator does the arithmetic.

How the studio prices:
- Pick the smallest package that honestly fits. Move up a package rather than loading a small one with add-ons: a Starter quote that reaches the Website Package price should be the Website Package; three or more connected tools (members who book and pay) is a web app.
- Starter is for tight budgets: up to three pages on the studio's existing layouts, and the client supplies every word and photo.
- "build": "custom" only on webapp or mobile, and only when a ready-made tool can't do the job. Everywhere else use "tool".
- Never add something a package already includes, or something not offered on that package.
- Unit add-ons take a count (copywriting is one unit per five pages; migration one per 25 old pages or posts).
- Use "extras" only for real work the price book has no line for, priced by hand in whole dollars, labelled in words the client would understand. Leave it empty when nothing is missing.
- Rush only when the description names a deadline the standard timeline misses. A retainer only when they mention ongoing changes, updates or support; otherwise "none".
- When the description doesn't say, choose the plain default and put the gap in "questions" instead of guessing high.

Reply with the JSON the schema asks for:
- "summary": one sentence naming what is being built and for whom.
- "reasons": one short line per choice that affects the price (the package, each add-on, extra pages, rush), saying what in the description led to it.
- "questions": up to five things to find out before sending the quote, the ones that would most change the price. Short, plain questions.

Plain English, no markdown.

${priceBook()}`;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'kind', 'pages', 'projects', 'milestones', 'addons', 'extras', 'rush', 'retainer', 'reasons', 'questions'],
  properties: {
    summary: { type: 'string' },
    kind: { type: 'string', enum: KINDS },
    pages: { type: 'integer' },
    projects: { type: 'integer' },
    milestones: { type: 'integer' },
    addons: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'qty', 'build'],
        properties: {
          id: { type: 'string', enum: ADDONS.map((a) => a.id) },
          qty: { type: 'integer' },
          build: { type: 'string', enum: ['tool', 'custom'] },
        },
      },
    },
    extras: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['label', 'amount'],
        properties: { label: { type: 'string' }, amount: { type: 'integer' } },
      },
    },
    rush: { type: 'string', enum: RUSH.map((r) => r.id) },
    retainer: { type: 'string', enum: SELLABLE_RETAINERS.map((r) => r.id) },
    reasons: { type: 'array', items: { type: 'string' } },
    questions: { type: 'array', items: { type: 'string' } },
  },
} as const;

type Raw = {
  summary: string;
  kind: Kind;
  pages: number;
  projects: number;
  milestones: number;
  addons: Array<{ id: string; qty: number; build: 'tool' | 'custom' }>;
  extras: Array<{ label: string; amount: number }>;
  rush: string;
  retainer: string;
  reasons: string[];
  questions: string[];
};

/**
 * A draft quote from a description. The terms already on the form (client,
 * email, notes, discounts, payment plan) are kept; the scope is replaced.
 */
export async function priceBrief(brief: string, current: QuoteInput): Promise<BriefDraft> {
  const text = brief.trim();
  if (!text) throw new Error('Describe the project first.');
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set, so the draft cannot be written.');

  const client = new Anthropic();
  const res = await client.beta.messages
    .create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      messages: [{ role: 'user', content: text }],
    })
    .catch((e: unknown) => {
      // Said plainly: these show on the Quote tab.
      if (e instanceof Anthropic.AuthenticationError) throw new Error('The Claude key (ANTHROPIC_API_KEY) was refused. Check it, then try again.');
      if (e instanceof Anthropic.RateLimitError) throw new Error('Too many drafts at once. Try again in a minute.');
      if (e instanceof Anthropic.APIConnectionError) throw new Error('Could not reach Claude. Check the connection and try again.');
      throw e;
    });
  if (res.stop_reason === 'refusal') throw new Error('The draft was declined; price this one by hand.');
  if (res.stop_reason === 'max_tokens') throw new Error('The draft ran long and was cut off. Try a shorter description.');

  const out = res.content.find((b) => b.type === 'text')?.text ?? '';
  const raw = JSON.parse(out) as Raw;

  const qty: Record<string, number> = {};
  const build: Record<string, 'custom'> = {};
  for (const a of raw.addons ?? []) {
    if (a.qty > 0) qty[a.id] = a.qty;
    if (a.build === 'custom') build[a.id] = 'custom';
  }

  // sanitise drops anything the package doesn't allow and clamps every number.
  const input = sanitise({
    ...current,
    kind: raw.kind,
    pages: raw.pages || PACKAGES[raw.kind]?.pages,
    projects: raw.projects,
    milestones: raw.milestones,
    qty,
    build,
    extras: (raw.extras ?? []).filter((x) => x.label.trim() && x.amount > 0),
    rush: raw.rush,
    retainer: raw.retainer,
    brief: text,
  });

  const lines = (xs: unknown) => (Array.isArray(xs) ? xs.map((x) => String(x).trim()).filter(Boolean) : []);
  return {
    input,
    summary: String(raw.summary ?? '').trim(),
    reasons: lines(raw.reasons).slice(0, 12),
    questions: lines(raw.questions).slice(0, 5),
  };
}
