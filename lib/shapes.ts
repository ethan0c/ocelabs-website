/*
 * The shape is the studio's mark in motion: one form that takes on each
 * project's colours and character. A project is tied to its shape by name, so
 * a card, the hero list and the canvas all agree without passing props around.
 */
export type Shape = {
  name: string;
  /** Base, second and accent colour. */
  a: string;
  b: string;
  c: string;
  /** Noise frequency and depth: low and deep is soft, high and shallow is busy. */
  freq: number;
  amp: number;
  twist: number;
  /** Terraces the surface into this many levels. 0 leaves it smooth. */
  steps: number;
  /** Stripe strength, count and width. */
  stripe: number;
  sN: number;
  sW: number;
  gloss: number;
  rim: number;
};

export const SHAPES: Shape[] = [
  { name: 'OCE Labs', a: '#c9c4ba', b: '#fbf9f5', c: '#ff4a1c', freq: 0.8, amp: 0.3, twist: 1.0, steps: 0, stripe: 0, sN: 0, sW: 0.1, gloss: 0.9, rim: 0.22 },
  { name: 'AxDflicks', a: '#c3271b', b: '#18110f', c: '#ffffff', freq: 1.7, amp: 0.15, twist: 2.4, steps: 0, stripe: 0.95, sN: 7, sW: 0.16, gloss: 0.55, rim: 0.1 },
  { name: 'Ada Palm', a: '#0c0b0b', b: '#6ebc1a', c: '#dff5b8', freq: 0.7, amp: 0.36, twist: 1.3, steps: 0, stripe: 0, sN: 0, sW: 0.1, gloss: 1.6, rim: 0.85 },
  { name: 'Semli', a: '#5a6da0', b: '#f0ab8c', c: '#f8dcea', freq: 0.62, amp: 0.4, twist: -0.9, steps: 0, stripe: 0, sN: 0, sW: 0.1, gloss: 0.35, rim: 0.6 },
  { name: 'Helthy', a: '#0b0b0b', b: '#c6f24e', c: '#e9ffa6', freq: 2.9, amp: 0.24, twist: 0, steps: 0, stripe: 0, sN: 0, sW: 0.1, gloss: 1.2, rim: 0.9 },
  { name: 'Temegs Engineering', a: '#16264a', b: '#9fb0c8', c: '#c8202f', freq: 1.25, amp: 0.34, twist: 0, steps: 4, stripe: 0, sN: 0, sW: 0.1, gloss: 0.7, rim: 0.35 },
];

/** Index of a project's shape, or 0 (the studio's own) when it has none. */
export function shapeOf(name: string) {
  const i = SHAPES.findIndex((s) => s.name === name);
  return i < 0 ? 0 : i;
}

/* A store small enough to not need a library: one number and who is watching. */
type Listener = (index: number, byHand: boolean) => void;
const listeners = new Set<Listener>();
let current = 0;

export function getShape() {
  return current;
}

/** `byHand` marks a visitor's choice, which stops the hero cycling on its own. */
export function setShape(index: number, byHand = false) {
  current = ((index % SHAPES.length) + SHAPES.length) % SHAPES.length;
  listeners.forEach((fn) => fn(current, byHand));
}

export function onShape(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
