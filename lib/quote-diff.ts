import { ADDONS, PACKAGES, RETAINERS, RUSH, addonPrice, buildOf, type QuoteInput } from '@/lib/pricing';

/*
 * What a "Price it" draft would change on the quote, line by line, so it can
 * be read before it's applied. Pure, so the estimator can show it as you go.
 */

export type Change = {
  sign: '+' | '-' | '~';
  text: string;
  /** What the line adds or takes away, where it has a price of its own. */
  amount?: number;
};

const name = <T extends { id: string; label: string }>(list: T[], id: string) => list.find((x) => x.id === id)?.label ?? id;

export function diffInputs(from: QuoteInput, to: QuoteInput): Change[] {
  const out: Change[] = [];

  if (from.kind !== to.kind) {
    out.push({ sign: '~', text: `${PACKAGES[from.kind].label} → ${PACKAGES[to.kind].label}`, amount: PACKAGES[to.kind].base - PACKAGES[from.kind].base });
  }
  if (from.pages !== to.pages && PACKAGES[to.kind].pages > 0) out.push({ sign: '~', text: `Pages ${from.pages} → ${to.pages}` });
  if (from.projects !== to.projects) out.push({ sign: '~', text: `Sites or apps ${from.projects} → ${to.projects}` });
  if (to.kind === 'mobile' && from.milestones !== to.milestones) out.push({ sign: '~', text: `Payments after the deposit ${from.milestones} → ${to.milestones}` });

  for (const a of ADDONS) {
    if (a.not?.includes(to.kind) || a.includedIn?.includes(to.kind)) continue;
    const n0 = from.qty[a.id] ?? 0;
    const n1 = to.qty[a.id] ?? 0;
    const b0 = buildOf(a, from);
    const b1 = buildOf(a, to);
    const count = (n: number) => (a.unit && n > 1 ? ` ×${n}` : '');
    if (!n0 && n1) out.push({ sign: '+', text: `${a.label}${count(n1)}${b1 === 'custom' ? ', built custom' : ''}`, amount: addonPrice(a, b1) * n1 });
    else if (n0 && !n1 && !a.not?.includes(from.kind)) out.push({ sign: '-', text: `${a.label}${count(n0)}`, amount: -addonPrice(a, b0) * n0 });
    else if (n0 && n1 && (n0 !== n1 || b0 !== b1)) {
      const how = b0 !== b1 ? `, ${b0 === 'custom' ? 'custom' : 'a tool'} → ${b1 === 'custom' ? 'custom' : 'a tool'}` : '';
      out.push({ sign: '~', text: `${a.label}${n0 !== n1 ? ` ×${n0} → ×${n1}` : ''}${how}`, amount: addonPrice(a, b1) * n1 - addonPrice(a, b0) * n0 });
    }
  }

  const key = (x: { label: string; amount: number }) => `${x.label.trim().toLowerCase()}|${x.amount}`;
  const had = new Set(from.extras.map(key));
  const has = new Set(to.extras.map(key));
  for (const x of to.extras) if (!had.has(key(x)) && x.label.trim()) out.push({ sign: '+', text: x.label, amount: x.amount });
  for (const x of from.extras) if (!has.has(key(x)) && x.label.trim()) out.push({ sign: '-', text: x.label, amount: -x.amount });

  if (from.rush !== to.rush) out.push({ sign: '~', text: `Timeline: ${name(RUSH, from.rush)} → ${name(RUSH, to.rush)}` });
  if (from.retainer !== to.retainer) out.push({ sign: '~', text: `After launch: ${name(RETAINERS, from.retainer)} → ${name(RETAINERS, to.retainer)}` });
  return out;
}

/**
 * Moving to another package: add-ons it doesn't offer come off, and the page
 * count follows the package unless someone changed it by hand.
 */
export function switchKind(input: QuoteInput, kind: QuoteInput['kind']): { input: QuoteInput; dropped: string[] } {
  const dropped: string[] = [];
  const qty: Record<string, number> = {};
  for (const [id, n] of Object.entries(input.qty)) {
    const a = ADDONS.find((x) => x.id === id);
    if (!a || !n) continue;
    if (a.not?.includes(kind)) dropped.push(a.label);
    else if (!a.includedIn?.includes(kind)) qty[id] = n;
  }
  const pages = input.pages === PACKAGES[input.kind].pages ? PACKAGES[kind].pages : input.pages;
  const rush = RUSH.find((r) => r.id === input.rush && !r.not?.includes(kind)) ? input.rush : 'none';
  return { input: { ...input, kind, qty, pages, rush }, dropped };
}
