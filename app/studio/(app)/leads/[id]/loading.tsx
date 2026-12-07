import { Bone, Skeleton } from '@/components/studio/Motion';

/** A lead: header, phase track, tabs, a card. Laid out like the real page so nothing jumps. */
export default function Loading() {
  return (
    <Skeleton>
      <header className="shell lead-head">
        <div className="sk-stack">
          <Bone w="8rem" h="0.7rem" />
          <Bone w="18rem" h="2.4rem" />
          <Bone w="20rem" />
          <Bone w="min(40rem, 100%)" h="2.6rem" className="sk-gap" />
        </div>
        <div className="phase-track sk-track">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className="sk-step">
              <Bone w="0.75rem" h="0.75rem" />
              <Bone w="4rem" h="0.75rem" />
            </span>
          ))}
        </div>
        <div className="lead-tabs sk-tabs">
          {[3, 3.5, 4.5, 3, 4.5].map((w, i) => (
            <Bone key={i} w={`${w}rem`} h="0.9rem" />
          ))}
        </div>
      </header>
      <div className="shell lead-body">
        <div className="now">
          <div className="card sk-stack">
            <Bone w="10rem" h="0.7rem" />
            <Bone w="80%" />
            <Bone w="60%" />
            <Bone w="9rem" h="2.2rem" className="sk-gap" />
          </div>
          <div className="card card--quiet sk-stack">
            <Bone w="8rem" h="0.7rem" />
            <Bone />
            <Bone w="70%" />
          </div>
        </div>
      </div>
    </Skeleton>
  );
}
