import type { CSSProperties } from 'react';
import type { Point } from '@/lib/dashboard';
import { usd } from '@/lib/pricing';

/*
 * The dashboard's charts, drawn on the server. Square marks, one series
 * each in ink, the current month in the accent. Faint gridlines at round
 * numbers; values on the marks that matter and on hover or focus for the
 * rest; a table under each for anyone who wants every number. Bars grow in
 * once, staggered, and sit still with reduced motion.
 */

/** 1,284 → 1.3K, 12,900 → 13K. Chart labels only; the tables print the full number. */
export function compact(n: number, money = false) {
  const s = n >= 10000 ? `${Math.round(n / 1000)}K` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K` : String(n);
  return money ? `$${s}` : s;
}

const full = (n: number, money?: boolean) => (money ? usd.format(n) : String(n));

/** A round top for the axis: 1, 2 or 5 times a power of ten, so the gridlines land on plain numbers. */
export function niceMax(max: number) {
  if (max <= 0) return 4;
  const step = max / 2;
  const pow = 10 ** Math.floor(Math.log10(step));
  const unit = [1, 2, 2.5, 5, 10].find((m) => m * pow >= step)! * pow;
  return Math.max(2, Math.ceil(unit) * 2);
}

const delay = (i: number): CSSProperties => ({ '--i': i } as CSSProperties);

function Table({ rows, money, extra }: { rows: Point[]; money?: boolean; extra?: (r: Point) => string }) {
  return (
    <details className="chart-table">
      <summary>As a table</summary>
      <table>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row">{r.label}</th>
              <td>{full(r.value, money)}</td>
              {extra && <td>{extra(r)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Columns over time. The last point is the current month, in the accent. */
export function Columns({ title, points, money }: { title: string; points: Point[]; money?: boolean }) {
  // Drawn at about the size it shows, so 10px type stays 10px.
  const W = 640;
  const H = 220;
  const left = 40;
  const top = 24;
  const bottom = 24;
  const plotW = W - left;
  const plotH = H - top - bottom;
  const base = H - bottom;
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const slot = plotW / points.length;
  const bw = Math.min(28, slot - 10);
  const last = points.length - 1;
  const peak = Math.max(...points.map((p) => p.value));
  const biggest = points.findIndex((p) => p.value === peak);
  const total = points.reduce((s, p) => s + p.value, 0);

  return (
    <figure className="chart">
      <figcaption className="chart-head">
        <span className="qt-label">{title}</span>
        <span className="chart-sum">{money ? usd.format(total) : total} in 12 months</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title} by month, ${full(total, money)} in twelve months`}>
        {[0, 0.5, 1].map((f) => {
          const y = base - f * plotH;
          return (
            <g key={f} className="chart-grid">
              <line x1={left} x2={W} y1={y} y2={y} data-base={f === 0 || undefined} />
              <text x={left - 6} y={y + 3} textAnchor="end">
                {compact(max * f, money)}
              </text>
            </g>
          );
        })}
        {points.map((p, i) => {
          const x = left + i * slot + (slot - bw) / 2;
          const h = (p.value / max) * plotH;
          const shown = p.value > 0 && (i === last || i === biggest);
          return (
            <g key={p.key} className="chart-col" tabIndex={0} aria-label={`${p.label}: ${full(p.value, money)}`}>
              {/* The whole slot is the hover target, not just the bar. */}
              <rect className="chart-hit" x={left + i * slot} y={top - 14} width={slot} height={plotH + 14} />
              {h > 0 && <rect className="chart-bar" x={x} y={base - h} width={bw} height={h} data-current={i === last || undefined} style={delay(i)} />}
              <text className="chart-val" data-shown={shown || undefined} x={x + bw / 2} y={Math.max(10, base - h - 6)} textAnchor="middle">
                {compact(p.value, money)}
              </text>
              <text className="chart-tick" x={x + bw / 2} y={H - 6} textAnchor="middle">
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>
      <Table rows={points} money={money} />
    </figure>
  );
}

/**
 * Horizontal bars, one a row, in the order given, with the value printed at
 * the end and an optional second figure after it (a phase's quoted value).
 */
export function HBars({ title, rows, note, empty = 'Nothing yet.' }: { title: string; rows: Point[]; note?: (r: Point) => string; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const any = rows.some((r) => r.value > 0);
  return (
    <figure className="chart">
      <figcaption className="chart-head">
        <span className="qt-label">{title}</span>
      </figcaption>
      {any ? (
        <ul className="hbars">
          {rows.map((r, i) => (
            <li key={r.key} data-zero={!r.value || undefined}>
              <span className="hbars-label">{r.label}</span>
              <span className="hbars-track">
                {r.value > 0 && <span className="hbars-fill" style={{ ...delay(i), width: `${(r.value / max) * 100}%` }} />}
              </span>
              <span className="hbars-val">
                {r.value}
                {note && r.value > 0 && <span className="hbars-note"> · {note(r)}</span>}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="chart-empty">{empty}</p>
      )}
      <Table rows={rows} extra={note} />
    </figure>
  );
}

/** One ratio as a meter: won against lost, both counted out loud. */
export function WinMeter({ won, lost }: { won: number; lost: number }) {
  const closed = won + lost;
  const rate = closed ? won / closed : 0;
  return (
    <figure className="chart">
      <figcaption className="chart-head">
        <span className="qt-label">Win rate</span>
        <span className="chart-sum">of leads that closed</span>
      </figcaption>
      {closed ? (
        <>
          <p className="meter-figure">
            {Math.round(rate * 100)}%<sup className="fig-note">
              ({won} of {closed})
            </sup>
          </p>
          <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(rate * 100)} aria-label="Win rate">
            {won > 0 && <span className="meter-won" style={{ flexGrow: won }} />}
            {lost > 0 && <span className="meter-lost" style={{ flexGrow: lost }} />}
          </div>
          <ul className="meter-legend">
            <li>
              <span className="meter-key meter-key--won" aria-hidden="true" /> Won <span>{won}</span>
            </li>
            <li>
              <span className="meter-key meter-key--lost" aria-hidden="true" /> Lost <span>{lost}</span>
            </li>
          </ul>
        </>
      ) : (
        <p className="chart-empty">Nothing has closed yet.</p>
      )}
    </figure>
  );
}
