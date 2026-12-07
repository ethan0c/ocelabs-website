import { Bone, Skeleton } from '@/components/studio/Motion';

/** Today, while it loads: the heading, a few rows, the phase strip. */
export default function Loading() {
  return (
    <Skeleton>
      <header className="shell page-head studio-head">
        <div className="sk-stack">
          <Bone w="4rem" h="0.7rem" />
          <Bone w="16rem" h="4.5rem" />
          <Bone w="12rem" />
        </div>
      </header>
      <section className="shell studio-body">
        <ol className="today">
          {[0, 1, 2].map((i) => (
            <li key={i} className="today-row">
              <Bone w="0.5rem" h="0.5rem" />
              <span className="sk-stack">
                <Bone w={['10rem', '8rem', '12rem'][i]} />
                <Bone w={['24rem', '18rem', '21rem'][i]} h="0.75rem" />
              </span>
              <Bone w="4rem" h="0.7rem" />
              <Bone w="6rem" h="1.9rem" />
            </li>
          ))}
        </ol>
        <Bone w="14rem" h="0.7rem" className="sk-gap" />
        <div className="pipe-strip">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Bone key={i} h="5.5rem" />
          ))}
        </div>
      </section>
    </Skeleton>
  );
}
