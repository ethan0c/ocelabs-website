import { PHASES, PHASE_LABEL, type Phase } from '@/lib/flow';

/**
 * Where the lead is, as six steps: done ones ticked, the current one marked
 * in the accent. A lost lead shows the track greyed with where it stopped.
 */
export default function PhaseTrack({ phase, stopped }: { phase: Phase | 'lost'; stopped?: Phase | null }) {
  const at = phase === 'lost' ? PHASES.indexOf(stopped ?? 'inquiry') : PHASES.indexOf(phase);
  return (
    <ol className="phase-track" data-lost={phase === 'lost' || undefined} aria-label="Phase">
      {PHASES.map((p, i) => {
        const state = i < at ? 'done' : i === at ? 'now' : 'next';
        return (
          <li key={p} data-state={state} aria-current={state === 'now' ? 'step' : undefined}>
            {/* A mark, not a box: done is ticked, now is the site's pink dot, ahead is just its number. Nothing here is clickable, so nothing looks like a checkbox. */}
            <span className="phase-mark" aria-hidden="true">
              {state === 'done' ? '✓' : state === 'next' ? String(i + 1).padStart(2, '0') : ''}
            </span>
            <span className="phase-name">{PHASE_LABEL[p]}</span>
          </li>
        );
      })}
      {phase === 'lost' && <li className="phase-lost">Closed, lost</li>}
    </ol>
  );
}
