'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  ADDONS,
  CONTENT_DEADLINE_DAYS,
  DISCOUNTS,
  DISCOUNT_CAP,
  EXTRA_PROJECT_SHARE,
  GROUPS,
  MOBILE_DEPOSIT_PCT,
  MOBILE_MAX_MILESTONES,
  MOBILE_MIN_MILESTONES,
  PACKAGES,
  RETAINERS,
  addonPrice,
  buildOf,
  canBuildCustom,
  computeQuote,
  defaultInput,
  encodeInput,
  quoteParts,
  rushOptions,
  rushWeeks,
  scheduleFor,
  summaryText,
  usd,
  weeksLabel,
  type Addon,
  type Kind,
  type QuoteInput,
} from '@/lib/pricing';
import { diffInputs, switchKind } from '@/lib/quote-diff';
import type { BriefDraft } from '@/lib/brief';
import { createInvoice, type InvoiceResult } from '@/app/pricing/stripe';
import { addLeadNote, priceBriefAction, saveQuoteDraft } from '@/app/pricing/actions';
import CountUp from '@/components/studio/CountUp';
import { Bone } from '@/components/studio/Motion';
import Reveal, { RevealList, collapseThen } from '@/components/studio/Reveal';

/*
 * The estimator, in a lead's Quote tab (saves to the lead as you go) or on
 * /pricing as a scratch calculator (state in the URL). Top to bottom it is
 * the order we think in: what the project is, the package, what's on it,
 * then the terms, which mostly stay at their defaults and so fold away.
 */

type Props =
  | { mode: 'lead'; leadId: string; initial: QuoteInput; proposalHref: string; pdfHref: string }
  | { mode: 'scratch'; initial: QuoteInput | null };

type Save = { kind: 'idle' | 'saving' | 'saved' } | { kind: 'error'; message: string };

/** Colours for the money bar, in fixed order; validated for the white surface. Labels carry the numbers. */
const PART_COLOR: Record<string, string> = {
  package: '#257de0',
  pages: '#f47230',
  addons: '#00b894',
  custom: '#f2a600',
  sites: '#6a4ce2',
  rush: '#008a17',
};

/** The light ones take ink text inside the bar; white on them falls under 3:1. */
const INK_ON = new Set(['pages', 'addons', 'custom']);

const pct = (n: number, of: number) => (of > 0 ? Math.round((n / of) * 100) : 0);

export default function Estimator(props: Props) {
  const lead = props.mode === 'lead' ? props : null;
  const [input, setInput] = useState<QuoteInput>(() => props.initial ?? defaultInput());
  const [save, setSave] = useState<Save>({ kind: 'idle' });
  const [dropped, setDropped] = useState<string[]>([]);
  const [termsOpen, setTermsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const set = <K extends keyof QuoteInput>(key: K, value: QuoteInput[K]) => setInput((s) => ({ ...s, [key]: value }));
  const est = useMemo(() => computeQuote(input), [input]);
  const encoded = useMemo(() => encodeInput(input), [input]);

  /* Scratch: the quote lives in the URL, so a reload or a pasted link brings it back. */
  useEffect(() => {
    if (lead) return;
    const url = new URL(window.location.href);
    url.searchParams.set('q', encoded);
    window.history.replaceState(null, '', url);
  }, [encoded, lead]);

  /* Lead: save a moment after the last change. Leaving with changes unsaved asks first. */
  const [savedAs, setSavedAs] = useState(encoded);
  const unsaved = Boolean(lead) && encoded !== savedAs;
  useEffect(() => {
    if (!lead || encoded === savedAs) return;
    const t = setTimeout(async () => {
      setSave({ kind: 'saving' });
      const r = await saveQuoteDraft(lead.leadId, input);
      if ('error' in r) setSave({ kind: 'error', message: r.error });
      else {
        setSavedAs(encoded);
        setSave({ kind: 'saved' });
      }
    }, 700);
    return () => clearTimeout(t);
  }, [encoded, savedAs, input, lead]);
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText(est));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* Clipboard blocked; the summary is on screen. */
    }
  };

  const pick = (k: Kind) => {
    if (k === input.kind) return;
    const r = switchKind(input, k);
    setInput(r.input);
    setDropped(r.dropped);
  };

  return (
    <div className="est qt">
      <div className="est-form">
        <Brief input={input} setInput={setInput} leadId={lead?.leadId ?? null} />

        {/* Package */}
        <section className="qt-block" aria-labelledby="qt-pkg">
          <h2 className="qt-label" id="qt-pkg">Package</h2>
          <div className="qt-pkgs" role="radiogroup" aria-labelledby="qt-pkg">
            {(Object.keys(PACKAGES) as Kind[]).map((k) => {
              const p = PACKAGES[k];
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={input.kind === k}
                  className="qt-pkg"
                  onClick={() => pick(k)}
                >
                  <span className="qt-pkg-name">{p.label}</span>
                  <span className="qt-pkg-price">{usd.format(p.base)}</span>
                  <span className="qt-pkg-meta">{weeksLabel(p.weeks)}</span>
                  <span className="qt-pkg-blurb">{p.blurb}</span>
                </button>
              );
            })}
          </div>
          <Reveal show={dropped.length > 0}>
            {dropped.length > 0 && (
            <p className="qt-note" role="status">
              {PACKAGES[input.kind].label} doesn&rsquo;t offer {dropped.join(', ')}, so {dropped.length > 1 ? 'they came' : 'it came'} off.{' '}
              <button type="button" className="ulink ulink--muted qt-inline" onClick={() => setDropped([])}>
                OK
              </button>
            </p>
            )}
          </Reveal>
        </section>

        <Scope input={input} set={set} />
        <Addons input={input} set={set} />
        <Lines input={input} set={set} />

        {/* Terms: one line until someone needs to change them. */}
        <section className="qt-block" aria-labelledby="qt-terms">
          <h2 className="qt-label" id="qt-terms">Terms</h2>
          <div className="qt-terms-line">
            <span>{termsLine(input, est.pct)}</span>
            <button type="button" className="btn btn--sm" aria-expanded={termsOpen} onClick={() => setTermsOpen((o) => !o)}>
              {termsOpen ? 'Done' : 'Change'}
            </button>
          </div>
          <Reveal show={termsOpen}>
            <Terms input={input} set={set} close={() => setTermsOpen(false)} />
          </Reveal>
        </section>

        {/* What the client reads */}
        <section className="qt-block" aria-labelledby="qt-notes">
          <h2 className="qt-label" id="qt-notes">
            Notes for the proposal <span className="qt-label-aside">The client sees these</span>
          </h2>
          {!lead && (
            <div className="qt-pair">
              <div className="field">
                <label htmlFor="est-client">Client</label>
                <input id="est-client" type="text" value={input.client} onChange={(e) => set('client', e.target.value)} placeholder="Legal name, as on the contract" />
              </div>
              <div className="field">
                <label htmlFor="est-email">Client email</label>
                <input id="est-email" type="email" value={input.email} onChange={(e) => set('email', e.target.value)} placeholder="Where invoices go" />
              </div>
            </div>
          )}
          <textarea
            className="qt-textarea"
            rows={3}
            value={input.notes}
            onChange={(e) => set('notes', e.target.value)}
            placeholder="Assumptions and exclusions, in the client's words"
            aria-label="Notes for the proposal"
          />
        </section>
      </div>

      {/* Summary */}
      <aside className="est-summary qt-sum" aria-label="Quote summary">
        <div className="qt-sum-head">
          <p className="qt-label">Total{input.client ? ` · ${input.client}` : ''}</p>
          {lead && <SaveNote save={unsaved && save.kind !== 'error' ? { kind: 'saving' } : save} />}
        </div>
        <p className="qt-total">
          <CountUp value={est.total} format="usd" />
        </p>
        <dl className="qt-facts">
          <div>
            <dt>Quote as</dt>
            <dd>
              {usd.format(est.low)} to {usd.format(est.high)}
            </dd>
          </div>
          <div>
            <dt>Timeline</dt>
            <dd>{weeksLabel(est.weeks)}</dd>
          </div>
          {est.monthly > 0 && (
            <div>
              <dt>Retainer</dt>
              <dd>{usd.format(est.monthly)}/mo</dd>
            </div>
          )}
        </dl>

        <MoneyBar est={est} />
        <PaymentsBar est={est} />

        <Reveal show={est.thirdParty.length > 0}>
          <p className="qt-note">
            <span className="qt-label">They pay for</span> {est.thirdParty.join('; ')}
          </p>
        </Reveal>
        <p className="qt-note">Content due {CONTENT_DEADLINE_DAYS} days after kickoff.</p>

        <Reveal show={est.warnings.length > 0}>
          <RevealList className="est-warnings" items={est.warnings.map((w) => ({ key: w, node: w }))} />
        </Reveal>

        <div className="qt-actions">
          {lead ? (
            <>
              <a className="btn btn--primary" href={lead.proposalHref}>
                Proposal
              </a>
              <a className="btn" href={lead.pdfHref}>
                PDF
              </a>
            </>
          ) : (
            <>
              <a className="btn btn--primary" href={`/pricing/proposal?q=${encoded}`}>
                Preview proposal
              </a>
              <a className="btn" href={`/pricing/proposal/pdf?q=${encoded}`}>
                PDF
              </a>
            </>
          )}
          <button type="button" className="btn" onClick={copy}>
            {copied ? 'Copied' : 'Copy summary'}
          </button>
        </div>

        {!lead && <Invoices est={est} encoded={encoded} />}
      </aside>
    </div>
  );
}

/* ── Project description and Price it ─────────────────────────────────── */

function Brief({
  input,
  setInput,
  leadId,
}: {
  input: QuoteInput;
  setInput: React.Dispatch<React.SetStateAction<QuoteInput>>;
  leadId: string | null;
}) {
  const [draft, setDraft] = useState<BriefDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [undo, setUndo] = useState<QuoteInput | null>(null);
  const [noted, setNoted] = useState<Record<number, 'saving' | 'done' | string>>({});
  const [pricing, startPricing] = useTransition();
  const brief = input.brief ?? '';

  const price = () => {
    if (!brief.trim() || pricing) return;
    setError(null);
    setUndo(null);
    startPricing(async () => {
      const r = await priceBriefAction(brief, input);
      if ('error' in r) setError(r.error);
      else {
        setDraft(r);
        setNoted({});
      }
    });
  };

  // The draft is compared with the form as it is now, so edits made while it was being written still show.
  const changes = draft ? diffInputs(input, draft.input) : [];
  const before = computeQuote(input).total;
  const after = draft ? computeQuote({ ...draft.input, notes: input.notes, client: input.client, email: input.email }).total : 0;

  const apply = () => {
    if (!draft) return;
    setUndo(input);
    // Scope from the draft; the description, terms and words stay ours.
    setInput((s) => ({
      ...draft.input,
      brief: s.brief,
      notes: s.notes,
      client: s.client,
      email: s.email,
      discounts: s.discounts,
      customPct: s.customPct,
      customAmount: s.customAmount,
      plan: s.plan,
    }));
    setDraft(null);
  };

  const note = async (i: number, q: string) => {
    if (!leadId) return;
    setNoted((n) => ({ ...n, [i]: 'saving' }));
    const r = await addLeadNote(leadId, q);
    setNoted((n) => ({ ...n, [i]: 'error' in r ? r.error : 'done' }));
  };

  return (
    <section className="qt-block qt-brief" aria-labelledby="qt-brief">
      <h2 className="qt-label" id="qt-brief">
        The project <span className="qt-label-aside">Ours, never on the proposal</span>
      </h2>
      <textarea
        className="qt-textarea"
        rows={6}
        value={brief}
        onChange={(e) => setInput((s) => ({ ...s, brief: e.target.value }))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            price();
          }
        }}
        placeholder="What they're after, in our words: who it's for, what it has to do, the deadline, what they already have."
        aria-label="Project description"
      />
      <div className="qt-brief-bar">
        <button type="button" className="btn btn--primary" onClick={price} disabled={!brief.trim() || pricing}>
          {pricing ? 'Pricing…' : 'Price it'}
        </button>
        <span className="qt-hint">
          Drafts the package and add-ons below. Nothing changes until you apply it. ⌘↵
        </span>
        <Reveal inline show={Boolean(undo)}>
          {undo && (
          <button
            type="button"
            className="ulink ulink--muted qt-inline"
            onClick={() => {
              setInput((s) => ({ ...undo, brief: s.brief }));
              setUndo(null);
            }}
          >
            Undo apply
          </button>
          )}
        </Reveal>
      </div>
      <Reveal show={Boolean(error)}>
        <p className="form-note" data-kind="error" role="alert">
          {error}
        </p>
      </Reveal>

      <Reveal show={pricing}>
        <div className="qt-suggest qt-suggest--wait" role="status" aria-label="Writing a suggested quote">
          <div className="qt-suggest-head">
            <p className="qt-label">Suggested</p>
            <Bone w="7rem" />
          </div>
          <Bone w="70%" />
          {[58, 44, 66, 38].map((w, i) => (
            <span key={i} className="qt-wait-line">
              <Bone w="0.7rem" h="0.7rem" />
              <Bone w={`${w}%`} />
              <Bone w="3.5rem" />
            </span>
          ))}
          <p className="qt-hint">Reading the description against the price book. About ten to twenty seconds.</p>
        </div>
      </Reveal>

      <Reveal show={Boolean(draft) && !pricing}>
        {draft && (
        <div className="qt-suggest" role="region" aria-label="Suggested quote">
          <div className="qt-suggest-head">
            <p className="qt-label">Suggested</p>
            <p className="qt-suggest-total">
              {usd.format(before)} → <strong>{usd.format(after)}</strong>
            </p>
          </div>
          <p className="qt-suggest-summary">{draft.summary}</p>
          {changes.length ? (
            <ul className="qt-diff">
              {changes.map((c, i) => (
                <li key={i} data-sign={c.sign}>
                  <span className="qt-diff-sign" aria-hidden="true">
                    {c.sign === '~' ? '→' : c.sign === '+' ? '+' : '−'}
                  </span>
                  <span>{c.text}</span>
                  {c.amount ? <span className="qt-diff-amt">{c.amount > 0 ? '+' : '−'}{usd.format(Math.abs(c.amount))}</span> : <span />}
                </li>
              ))}
            </ul>
          ) : (
            <p className="qt-note">Same as the quote you have.</p>
          )}
          {draft.reasons.length > 0 && (
            <details className="qt-why">
              <summary>Why</summary>
              <ul>
                {draft.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </details>
          )}
          {draft.questions.length > 0 && (
            <div className="qt-ask">
              <p className="qt-label">Ask before sending</p>
              <ul>
                {draft.questions.map((q, i) => (
                  <li key={i}>
                    <span>{q}</span>
                    {leadId &&
                      (noted[i] === 'done' ? (
                        <span className="qt-hint">In notes</span>
                      ) : (
                        <button type="button" className="ulink ulink--muted qt-inline" disabled={noted[i] === 'saving'} onClick={() => note(i, q)}>
                          {noted[i] && noted[i] !== 'saving' ? 'Try again' : 'Add to notes'}
                        </button>
                      ))}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="qt-suggest-bar">
            <button type="button" className="btn btn--primary" onClick={apply} disabled={!changes.length}>
              Apply
            </button>
            <button type="button" className="btn" onClick={() => setDraft(null)}>
              Discard
            </button>
          </div>
        </div>
        )}
      </Reveal>
    </section>
  );
}

/* ── Scope ─────────────────────────────────────────────────────────────── */

type SetFn = <K extends keyof QuoteInput>(key: K, value: QuoteInput[K]) => void;

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max?: number; onChange: (n: number) => void; label: string }) {
  const clamp = (n: number) => Math.max(min, Math.min(max ?? Infinity, Math.floor(n) || min));
  return (
    <span className="qt-step">
      <button type="button" onClick={() => onChange(clamp(value - 1))} disabled={value <= min} aria-label={`Fewer ${label}`}>
        −
      </button>
      <input type="number" value={value} min={min} max={max} onChange={(e) => onChange(clamp(Number(e.target.value)))} aria-label={label} />
      <button type="button" onClick={() => onChange(clamp(value + 1))} disabled={max != null && value >= max} aria-label={`More ${label}`}>
        +
      </button>
    </span>
  );
}

function Scope({ input, set }: { input: QuoteInput; set: SetFn }) {
  const pkg = PACKAGES[input.kind];
  return (
    <section className="qt-block" aria-labelledby="qt-scope">
      <h2 className="qt-label" id="qt-scope">Scope</h2>
      <Reveal show={pkg.pages > 0}>
        <div className="qt-row">
          <span className="est-row-main">
            <span className="est-row-label">Pages</span>
            <span className="est-row-note">
              {pkg.pages} included, then {usd.format(pkg.extraPage)} each
            </span>
          </span>
          <Stepper value={input.pages} min={1} onChange={(n) => set('pages', n)} label="pages" />
        </div>
      </Reveal>
      <div className="qt-row">
        <span className="est-row-main">
          <span className="est-row-label">Sites or apps</span>
          <span className="est-row-note">Each one after the first at {Math.round(EXTRA_PROJECT_SHARE * 100)}%, with a bulk discount.</span>
        </span>
        <Stepper value={input.projects} min={1} onChange={(n) => set('projects', n)} label="sites or apps" />
      </div>
      <Reveal show={input.kind === 'mobile'}>
        <div className="qt-row">
          <span className="est-row-main">
            <span className="est-row-label">Payments after the deposit</span>
            <span className="est-row-note">{MOBILE_DEPOSIT_PCT}% down, then equal milestones.</span>
          </span>
          <Stepper value={input.milestones} min={MOBILE_MIN_MILESTONES} max={MOBILE_MAX_MILESTONES} onChange={(n) => set('milestones', n)} label="milestones" />
        </div>
      </Reveal>
    </section>
  );
}

/* ── Add-ons: what's on, then find or browse the rest ─────────────────── */

function Addons({ input, set }: { input: QuoteInput; set: SetFn }) {
  const [query, setQuery] = useState('');
  const kind = input.kind;
  const offered = ADDONS.filter((a) => !a.not?.includes(kind));
  const included = offered.filter((a) => a.includedIn?.includes(kind));
  const on = offered.filter((a) => !a.includedIn?.includes(kind) && (input.qty[a.id] ?? 0) > 0);
  const rest = offered.filter((a) => !a.includedIn?.includes(kind) && !(input.qty[a.id] ?? 0));
  const q = query.trim().toLowerCase();
  const found = q ? rest.filter((a) => `${a.label} ${a.tools ?? ''} ${a.group}`.toLowerCase().includes(q)) : [];

  const setCount = (id: string, n: number) => set('qty', { ...input.qty, [id]: Math.max(0, Math.floor(n)) });
  const add = (a: Addon) => {
    setCount(a.id, 1);
    setQuery('');
  };

  return (
    <section className="qt-block" aria-labelledby="qt-addons">
      <h2 className="qt-label" id="qt-addons">
        Add-ons <span className="qt-label-aside">{on.length ? `${on.length} on` : 'None yet'}</span>
      </h2>

      {/* Every add-on that could be on has a place, so one being added opens where it belongs and one removed folds away. */}
      {ADDONS.filter((a) => !a.includedIn?.includes(kind)).map((a) => {
        const live = !a.not?.includes(kind) && (input.qty[a.id] ?? 0) > 0;
        const n = Math.max(1, input.qty[a.id] ?? 0);
        const build = buildOf(a, input);
        const price = addonPrice(a, build);
        return (
          <Reveal key={a.id} show={live}>
          <div className="qt-row qt-on">
            <span className="est-row-main">
              <span className="est-row-label">{a.label}</span>
              <span className="est-row-note">
                {build === 'custom' ? 'Built custom.' : a.tools ? `With ${a.tools}; they pay its subscription.` : a.unit ? `${usd.format(price)} ${a.unit}` : ''}
                {a.ask ? <span className="qt-ask-hint"> {a.ask}</span> : null}
              </span>
              {canBuildCustom(a, kind) && (
                <span className="qt-seg" role="radiogroup" aria-label={`How ${a.label} is delivered`}>
                  {(['tool', 'custom'] as const).map((b) => (
                    <button
                      key={b}
                      type="button"
                      role="radio"
                      aria-checked={build === b}
                      onClick={() => set('build', { ...input.build, [a.id]: b })}
                    >
                      {b === 'tool' ? `Tool ${usd.format(a.price)}` : `Custom ${usd.format(a.custom!)}`}
                    </button>
                  ))}
                </span>
              )}
            </span>
            <span className="qt-on-side">
              {a.unit && <Stepper value={n} min={1} onChange={(v) => setCount(a.id, v)} label={`${a.label} count`} />}
              <span className="est-row-price">{usd.format(price * n)}</span>
              <button type="button" className="qt-x" onClick={() => setCount(a.id, 0)} aria-label={`Remove ${a.label}`}>
                ×
              </button>
            </span>
          </div>
          </Reveal>
        );
      })}

      <Reveal show={included.length > 0}>
        <p className="qt-note">
          <span className="qt-label">Included</span> {included.map((a) => a.label).join(' · ')}
        </p>
      </Reveal>

      <div className="qt-find">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && found[0]) {
              e.preventDefault();
              add(found[0]);
            }
            if (e.key === 'Escape') setQuery('');
          }}
          placeholder="Find an add-on: booking, shop, copy…"
          aria-label="Find an add-on"
        />
      </div>

      {q ? (
        <div className="qt-list">
          {found.length ? found.map((a) => <AddRow key={a.id} a={a} kind={kind} onAdd={() => add(a)} />) : <p className="qt-note">Nothing matches. Add it as one of your own lines below.</p>}
        </div>
      ) : (
        GROUPS.map((g) => {
          const items = rest.filter((a) => a.group === g);
          if (!items.length) return null;
          const count = on.filter((a) => a.group === g).length;
          return (
            <details key={g} className="qt-group">
              <summary>
                <span>{g}</span>
                <span className="qt-hint">{count ? `${count} on · ` : ''}{items.length} more</span>
              </summary>
              <div className="qt-list">
                {offered
                  .filter((a) => a.group === g && !a.includedIn?.includes(kind))
                  .map((a) => (
                    <Reveal key={a.id} show={!(input.qty[a.id] ?? 0)}>
                      <AddRow a={a} kind={kind} onAdd={() => add(a)} />
                    </Reveal>
                  ))}
              </div>
            </details>
          );
        })
      )}
    </section>
  );
}

function AddRow({ a, kind, onAdd }: { a: Addon; kind: Kind; onAdd: () => void }) {
  const from = canBuildCustom(a, kind) ? `${usd.format(a.price)} or ${usd.format(a.custom!)} custom` : `${usd.format(a.price)}${a.unit ? ` ${a.unit}` : ''}`;
  return (
    <button type="button" className="qt-add" onClick={onAdd}>
      <span className="est-row-main">
        <span className="est-row-label">{a.label}</span>
        {a.ask && <span className="est-row-note qt-ask-hint">{a.ask}</span>}
      </span>
      <span className="est-row-price">{from}</span>
      <span className="qt-add-plus" aria-hidden="true">
        +
      </span>
    </button>
  );
}

/* ── Our own lines ─────────────────────────────────────────────────────── */

function Lines({ input, set }: { input: QuoteInput; set: SetFn }) {
  const setExtra = (i: number, patch: Partial<QuoteInput['extras'][number]>) =>
    set('extras', input.extras.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  // The line just added opens in; the rest were there already.
  const [fresh, setFresh] = useState(-1);
  return (
    <section className="qt-block" aria-labelledby="qt-lines">
      <h2 className="qt-label" id="qt-lines">
        Your own lines <span className="qt-label-aside">Priced by hand, shown as written</span>
      </h2>
      {input.extras.map((x, i) => (
        <Reveal key={i} show appear={i === fresh}>
        <div className="qt-row qt-line">
          <input
            type="text"
            value={x.label}
            onChange={(e) => setExtra(i, { label: e.target.value })}
            placeholder="What it is, in words the client understands"
            className="est-text"
            aria-label="Line description"
          />
          <span className="qt-on-side">
            <span className="est-pct">
              $
              <input
                type="number"
                min={0}
                step={50}
                value={x.amount}
                onChange={(e) => setExtra(i, { amount: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                className="est-num est-num--wide"
                aria-label="Line price in dollars"
              />
            </span>
            <button
              type="button"
              className="qt-x"
              onClick={(e) =>
                collapseThen(e.currentTarget.closest<HTMLElement>('.reveal'), () => {
                  setFresh(-1);
                  set('extras', input.extras.filter((_, j) => j !== i));
                })
              }
              aria-label="Remove line"
            >
              ×
            </button>
          </span>
        </div>
        </Reveal>
      ))}
      <button
        type="button"
        className="btn btn--sm est-add"
        onClick={() => {
          setFresh(input.extras.length);
          set('extras', [...input.extras, { label: '', amount: 0 }]);
        }}
      >
        Add a line
      </button>
    </section>
  );
}

/* ── Terms ─────────────────────────────────────────────────────────────── */

function termsLine(input: QuoteInput, discountPct: number) {
  const rush = rushOptions(input.kind).find((r) => r.id === input.rush)?.label ?? 'Standard timeline';
  const off = discountPct || input.customAmount ? `${discountPct ? `${discountPct}% off` : ''}${discountPct && input.customAmount ? ' + ' : ''}${input.customAmount ? `${usd.format(input.customAmount)} off` : ''}` : 'No discount';
  const plan = input.plan === 'full' ? 'Paid in full' : scheduleFor(input.kind, input.milestones).map((s) => s.pct).join('/');
  const ret = RETAINERS.find((r) => r.id === input.retainer);
  const after = !ret || ret.id === 'none' ? 'No retainer' : ret.id === 'custom' ? `Retainer ${usd.format(input.customRetainer)}/mo` : `Retainer ${usd.format(ret.monthly)}/mo`;
  return [rush, off, plan, after].join(' · ');
}

function Terms({ input, set, close }: { input: QuoteInput; set: SetFn; close: () => void }) {
  const pkg = PACKAGES[input.kind];
  return (
    <div
      className="qt-terms"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      <fieldset className="est-block">
        <legend className="est-legend">Timeline</legend>
        {rushOptions(input.kind).map((r) => (
          <label key={r.id} className="est-row" data-on={input.rush === r.id || undefined}>
            <input type="radio" name="rush" checked={input.rush === r.id} onChange={() => set('rush', r.id)} />
            <span className="est-row-main">
              <span className="est-row-label">{r.label}</span>
              <span className="est-row-note">{weeksLabel(rushWeeks(pkg.weeks, r.factor))} from kickoff</span>
            </span>
            <span className="est-row-price">{r.pct ? `+${r.pct}%` : '—'}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="est-block">
        <legend className="est-legend">Discounts</legend>
        {DISCOUNTS.map((d) => {
          const on = input.discounts.includes(d.id);
          return (
            <label key={d.id} className="est-row" data-on={on || undefined}>
              <input
                type="checkbox"
                checked={on}
                onChange={(e) => set('discounts', e.target.checked ? [...input.discounts, d.id] : input.discounts.filter((id) => id !== d.id))}
              />
              <span className="est-row-main">
                <span className="est-row-label">{d.label}</span>
              </span>
              <span className="est-row-price">-{d.pct}%</span>
            </label>
          );
        })}
        <div className="est-row est-row--input" data-on={input.customPct > 0 || undefined}>
          <span className="est-row-main">
            <span className="est-row-label">Custom discount</span>
            <span className="est-row-note">Percentages add up, to {DISCOUNT_CAP}% at most.</span>
          </span>
          <span className="est-pct">
            <input
              type="number"
              min={0}
              max={DISCOUNT_CAP}
              value={input.customPct}
              onChange={(e) => set('customPct', Math.min(DISCOUNT_CAP, Math.max(0, Number(e.target.value) || 0)))}
              className="est-num"
              aria-label="Custom discount percent"
            />
            %
          </span>
        </div>
        <div className="est-row est-row--input" data-on={input.customAmount > 0 || undefined}>
          <span className="est-row-main">
            <span className="est-row-label">Amount off</span>
            <span className="est-row-note">A flat amount, after the percentages.</span>
          </span>
          <span className="est-pct">
            $
            <input
              type="number"
              min={0}
              step={50}
              value={input.customAmount}
              onChange={(e) => set('customAmount', Math.max(0, Math.floor(Number(e.target.value) || 0)))}
              className="est-num est-num--wide"
              aria-label="Discount amount in dollars"
            />
          </span>
        </div>
      </fieldset>

      <fieldset className="est-block">
        <legend className="est-legend">Payment plan</legend>
        <label className="est-row" data-on={input.plan === 'standard' || undefined}>
          <input type="radio" name="plan" checked={input.plan === 'standard'} onChange={() => set('plan', 'standard')} />
          <span className="est-row-main">
            <span className="est-row-label">Standard schedule</span>
            <span className="est-row-note">{scheduleFor(input.kind, input.milestones).map((st) => `${st.pct}% ${st.label.toLowerCase()}`).join(', ')}</span>
          </span>
          <span className="est-row-price">—</span>
        </label>
        <label className="est-row" data-on={input.plan === 'full' || undefined}>
          <input type="radio" name="plan" checked={input.plan === 'full'} onChange={() => set('plan', 'full')} />
          <span className="est-row-main">
            <span className="est-row-label">Pay in full</span>
            <span className="est-row-note">One invoice for the whole amount, due on signature.</span>
          </span>
          <span className="est-row-price">100%</span>
        </label>
      </fieldset>

      <fieldset className="est-block">
        <legend className="est-legend">After launch</legend>
        {RETAINERS.map((r) => (
          <label key={r.id} className="est-row" data-on={input.retainer === r.id || undefined}>
            <input type="radio" name="retainer" checked={input.retainer === r.id} onChange={() => set('retainer', r.id)} />
            <span className="est-row-main">
              <span className="est-row-label">{r.label}</span>
            </span>
            <span className="est-row-price">{r.id === 'custom' ? 'Your price' : r.monthly ? `${usd.format(r.monthly)}/mo` : '—'}</span>
          </label>
        ))}
        <Reveal show={input.retainer === 'custom'}>
          <div className="est-row est-row--input" data-on>
            <span className="est-row-main">
              <span className="est-row-label">Custom retainer</span>
              <span className="est-row-note">Monthly, billed as a subscription.</span>
            </span>
            <span className="est-pct">
              $
              <input
                type="number"
                min={0}
                step={50}
                value={input.customRetainer}
                onChange={(e) => set('customRetainer', Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                className="est-num est-num--wide"
                aria-label="Custom retainer per month"
              />
              /mo
            </span>
          </div>
        </Reveal>
      </fieldset>
    </div>
  );
}

/* ── Summary figures ───────────────────────────────────────────────────── */

type Est = ReturnType<typeof computeQuote>;

/** Where the money goes: one tall segmented bar, square, with a legend that carries the numbers. */
function MoneyBar({ est }: { est: Est }) {
  const parts = quoteParts(est);
  const sum = parts.reduce((s, p) => s + p.amount, 0);
  if (!sum) return null;
  return (
    <figure className="qt-fig">
      <figcaption className="qt-label">Where the money goes</figcaption>
      <div className="qt-bar" role="img" aria-label={parts.map((p) => `${p.label} ${usd.format(p.amount)}`).join(', ')}>
        {parts.map((p) => {
          const share = pct(p.amount, sum);
          return (
            <span key={p.key} className="qt-seg-fill" data-ink={INK_ON.has(p.key) || undefined} style={{ flexGrow: p.amount, background: PART_COLOR[p.key] }} title={`${p.label}: ${usd.format(p.amount)} (${share}%)`}>
              {share >= 12 && <span className="qt-seg-pct">{share}%</span>}
            </span>
          );
        })}
      </div>
      <RevealList
        className="qt-legend"
        items={[
          ...parts.map((p) => ({
            key: p.key,
            node: (
              <span className="qt-legend-row">
                <span className="qt-swatch" style={{ background: PART_COLOR[p.key] }} aria-hidden="true" />
                <span>{p.label}</span>
                <span className="qt-legend-num">{usd.format(p.amount)}</span>
              </span>
            ),
          })),
          ...(est.discountAmt > 0
            ? [
                {
                  key: 'discount',
                  node: (
                    <span className="qt-legend-row qt-legend-off">
                      <span className="qt-swatch" aria-hidden="true" />
                      <span>
                        Discount {est.pct}%{est.capped ? ' (capped)' : ''}
                      </span>
                      <span className="qt-legend-num">−{usd.format(est.discountAmt)}</span>
                    </span>
                  ),
                },
              ]
            : []),
        ]}
      />
    </figure>
  );
}

/** The payments in order, each as wide as its share, with what triggers it. */
function PaymentsBar({ est }: { est: Est }) {
  if (!est.payments.length || !est.total) return null;
  return (
    <figure className="qt-fig">
      <figcaption className="qt-label">Payments</figcaption>
      <div className="qt-bar qt-bar--pay" aria-hidden="true">
        {est.payments.map((p, i) => (
          <span key={i} className="qt-seg-fill" data-i={Math.min(i, 3)} style={{ flexGrow: p.amount }} />
        ))}
      </div>
      <RevealList
        as="ol"
        className="qt-pays"
        items={est.payments.map((p, i) => ({
          key: String(i),
          node: (
            <span className="qt-pay-row">
              <span className="qt-swatch" data-i={Math.min(i, 3)} aria-hidden="true" />
              <span className="est-row-main">
                <span>
                  {p.label} <span className="qt-hint">{p.pct}%</span>
                </span>
                <span className="est-row-note">{p.trigger}</span>
              </span>
              <span className="qt-legend-num">{usd.format(p.amount)}</span>
            </span>
          ),
        }))}
      />
    </figure>
  );
}

function SaveNote({ save }: { save: Save }) {
  const text = save.kind === 'saving' ? 'Saving…' : save.kind === 'saved' ? 'Saved to the lead' : save.kind === 'error' ? save.message : 'Saves as you go';
  return (
    <span className="qt-save" data-kind={save.kind} role="status">
      {text}
    </span>
  );
}

/* ── Scratch mode: draft invoices in Stripe ───────────────────────────── */

function Invoices({ est, encoded }: { est: Est; encoded: string }) {
  const [invoices, setInvoices] = useState<Record<string, InvoiceResult | 'pending'>>({});
  const [, startTransition] = useTransition();
  const draft = (i: number) => {
    const key = `${encoded}:${i < 0 ? 'full' : i}`;
    setInvoices((s) => ({ ...s, [key]: 'pending' }));
    startTransition(async () => {
      const result = await createInvoice(encoded, i, null);
      setInvoices((s) => ({ ...s, [key]: result }));
    });
  };
  const cell = (key: string, i: number, label: string) => {
    const state = invoices[key];
    if (state && state !== 'pending' && 'url' in state) {
      return (
        <a className="btn btn--sm btn--primary" href={state.url} target="_blank" rel="noopener noreferrer">
          Open in Stripe <span aria-hidden="true">&#8599;&#xFE0E;</span>
        </a>
      );
    }
    return (
      <>
        <button type="button" className="btn btn--sm" disabled={state === 'pending'} onClick={() => draft(i)}>
          {state === 'pending' ? 'Drafting…' : label}
        </button>
        {state && state !== 'pending' && 'error' in state && (
          <span className="form-note" data-kind="error">
            {state.error}
          </span>
        )}
      </>
    );
  };
  return (
    <details className="qt-group qt-invoices">
      <summary>
        <span>Invoices</span>
        <span className="qt-hint">Draft each payment in Stripe</span>
      </summary>
      <ul className="est-pay">
        {est.payments.map((p, i) => (
          <li key={i}>
            <span className="est-pay-main">
              <span>
                {p.label} {p.pct}%
              </span>
              <span className="est-row-note">{usd.format(p.amount)}</span>
            </span>
            <span className="est-pay-side">{cell(`${encoded}:${i}`, i, 'Draft')}</span>
          </li>
        ))}
      </ul>
      {est.input.plan === 'standard' && <div className="est-full">{cell(`${encoded}:full`, -1, `Or draft ${usd.format(est.total)} in one`)}</div>}
    </details>
  );
}
