import Image from 'next/image';

/*
 * Geometry of the frame render in /work/phone/iphone-frame.png (944x1902).
 * The screen box runs a few pixels under the bezel on every side and is
 * clipped by iphone-screen-mask.png, the bezel's exact interior, so the
 * screen follows the squircle corners and the Dynamic Island at any size.
 */
const FRAME = { width: 944, height: 1902 };
const BOX = { x: 47, y: 44, width: 850, height: 1814 };

const screen = {
  left: `${(BOX.x / FRAME.width) * 100}%`,
  top: `${(BOX.y / FRAME.height) * 100}%`,
  width: `${(BOX.width / FRAME.width) * 100}%`,
  height: `${(BOX.height / FRAME.height) * 100}%`,
};

/** An iPhone drawn from a real device frame, with `children` as its screen. */
export default function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="s-phone">
      <div className="s-phone-screen" style={screen}>
        {children}
      </div>
      <Image
        className="s-phone-frame"
        src="/work/phone/iphone-frame.png"
        alt=""
        width={FRAME.width}
        height={FRAME.height}
        sizes="(max-width: 800px) 40vw, 22vw"
      />
    </div>
  );
}

/**
 * The moving ground behind a set of phones: three soft pools of the
 * project's colours drifting over its base colour. Transforms only, so it
 * runs on the compositor and costs the page nothing.
 */
export function Fluid({ colors }: { colors: string[] }) {
  const [, a, b, c] = colors;
  return (
    <div className="s-fluid" aria-hidden="true" style={{ '--f1': a, '--f2': b, '--f3': c } as React.CSSProperties}>
      <i />
      <i />
      <i />
    </div>
  );
}
