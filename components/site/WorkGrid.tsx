import WorkCard from './WorkCard';
import { clipFor, type Project } from '@/lib/projects';

/**
 * The pictured projects in the uneven grid. `children` fills the cell after
 * the last one. Placement comes from position alone (see .s-cards), so the
 * sizes hint follows the same six-step pattern.
 */
const WIDE = [0, 3, 4];

export default function WorkGrid({
  projects,
  detail = false,
  children,
}: {
  projects: Project[];
  /** Adds each project's description under its name. */
  detail?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="s-grid s-cards">
      {projects.map((p, i) => (
        <WorkCard
          key={p.name}
          index={i}
          name={p.name}
          kind={p.kind}
          desc={detail ? p.desc : undefined}
          href={p.study ?? p.href}
          external={!p.study}
          shot={p.shot}
          clip={clipFor(p.shot)}
          sizes={`(max-width: 800px) 100vw, ${WIDE.includes(i % 6) ? '66vw' : '34vw'}`}
          priority={i === 0}
          phones={p.phones}
          ground={p.ground}
        />
      ))}
      {children}
    </div>
  );
}
