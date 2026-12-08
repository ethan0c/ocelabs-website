'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { BUILD, mount, solid } from './lacquer';

/**
 * One comma of an opening quote mark, a "6": a round drop at the foot, and
 * a tail rising from its left side that curls over to the right and ends
 * round. Drawn with the drop's radius as 1, at BUILD scale.
 */
function comma() {
  const s = (x: number) => x * BUILD;
  const c = new THREE.Shape();
  c.moveTo(s(1), 0);
  // The drop, round its foot to its left side.
  c.absarc(0, 0, s(1), 0, Math.PI, true);
  // The tail's outer edge, up and over to the right.
  c.bezierCurveTo(s(-1), s(1.45), s(-0.35), s(2.45), s(0.78), s(2.86));
  // Its end, rounded.
  c.quadraticCurveTo(s(1.02), s(2.94), s(0.98), s(2.68));
  // The inner edge, back down to the top of the drop.
  c.bezierCurveTo(s(0.3), s(2.3), s(0.02), s(1.7), s(0.06), s(0.998));
  c.absarc(0, 0, s(1), Math.acos(0.06), 0, true);
  return c;
}

/*
 * An opening quote mark in lacquer, beside the clients' words, in the colour
 * of whoever is speaking. Built and lit like the icon card in the footer
 * (lacquer.ts): the softbox slides over it as it turns, the magenta strips
 * catch its edges. It floats and sways on its own; each time the speaker
 * changes it turns once round as its colour changes. It doesn't answer the
 * pointer: it isn't something to click. With reduced motion it stands still
 * and only its colour changes.
 */
export default function QuoteMark({ tint }: { tint: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const want = useRef(tint);
  useEffect(() => {
    want.current = tint;
  }, [tint]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;

    return mount(el, ({ scene, keep, still }) => {
      const g = keep(solid([comma()], 0.32 * BUILD, 0.22 * BUILD, Math.PI / 3));
      g.scale(1 / BUILD, 1 / BUILD, 1 / BUILD);
      g.computeBoundingBox();
      const b = g.boundingBox!;
      g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2);

      const lacquer = keep(
        new THREE.MeshPhysicalMaterial({ color: want.current, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.04 }),
      );
      const object = new THREE.Group();
      for (const x of [-1.32, 1.32]) {
        const m = new THREE.Mesh(g, lacquer);
        m.position.x = x;
        object.add(m);
      }
      scene.add(object);

      const target = new THREE.Color(want.current);
      let shown = want.current;
      let turn = 0;
      let spin = still ? 0 : -Math.PI * 2;
      let spinV = 0;
      let grow = still ? 1 : 0;

      return {
        fit(camera) {
          // The pair about three quarters of the canvas across.
          const z = Math.max(13, 12 / camera.aspect);
          camera.position.set(0, z * 0.06, z);
          camera.lookAt(0, 0, 0);
        },
        frame(dt, t) {
          if (want.current !== shown) {
            shown = want.current;
            target.set(shown);
            if (!still) turn -= Math.PI * 2;
          }
          const k = 1 - Math.exp(-dt * 2.4);
          lacquer.color.lerp(target, k);
          grow += (1 - grow) * (1 - Math.exp(-dt * 3.2));

          // A spring a little under critical, so each turn lands with one soft overshoot.
          spinV += ((turn - spin) * 18 - spinV * 6.5) * dt;
          spin += spinV * dt;

          const sway = still ? 0 : Math.sin(t * 0.45) * 0.28;
          object.rotation.set(still ? 0 : Math.sin(t * 0.33) * 0.12, spin + sway, 0);
          object.position.y = still ? 0 : Math.sin(t * 0.8) * 0.08;
          object.scale.setScalar(0.75 + 0.25 * grow);
        },
      };
    });
  }, []);

  return <canvas ref={canvas} className="s-quote3d" aria-hidden="true" />;
}
