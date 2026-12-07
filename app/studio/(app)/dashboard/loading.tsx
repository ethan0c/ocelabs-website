import { Bone, Skeleton } from '@/components/studio/Motion';

/** The dashboard's shape: four figures, then the charts' frames. */
export default function Loading() {
  return (
    <Skeleton>
      <header className="shell page-head studio-head">
        <div className="sk-stack">
          <Bone w="4rem" h="0.7rem" />
          <Bone w="22rem" h="4.5rem" />
          <Bone w="26rem" />
        </div>
      </header>
      <section className="shell studio-body">
        <div className="stat-row">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="stat sk-stack">
              <Bone w="6rem" h="0.7rem" />
              <Bone w="5rem" h="2.2rem" />
              <Bone w="9rem" h="0.75rem" />
            </div>
          ))}
        </div>
        <div className="dash-charts">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="chart sk-stack">
              <Bone w="7rem" h="0.7rem" />
              <div className="sk-cols">
                {Array.from({ length: 12 }, (_, j) => (
                  <Bone key={j} w="100%" h={`${[20, 35, 25, 50, 40, 30, 60, 45, 70, 55, 65, 80][j]}%`} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </Skeleton>
  );
}
