'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { MARK_PATH } from '@/lib/logo';
import { SHAPES } from '@/lib/shapes';

/*
 * The mark as an object: a press and hold on the nav's logo opens it full
 * screen. It is the logo's own outline, extruded and bevelled, lit the way
 * the homepage shape is lit and in the studio shape's colours (pearl, with
 * the orange at its rim), so the two read as one family.
 *
 * Drag to turn it. It keeps the spin it is given, slows, and comes back to
 * face you. Esc or Close puts it away. With reduced motion it does not sway
 * or coast; it only turns while it is being turned.
 */

const VERT = /* glsl */ `
varying vec3 vN; varying vec3 vV;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;

// ShapeCanvas's lighting, without the noise and stripes the mark has no use for.
const FRAG = /* glsl */ `
uniform vec3 uA, uB, uC; uniform float uGloss, uRim; varying vec3 vN; varying vec3 vV;
void main(){ vec3 N = normalize(vN), V = normalize(vV); float fres = pow(1. - max(dot(N, V), 0.), 2.6);
  vec3 col = mix(uA, uB, smoothstep(.15, .85, N.y * .5 + .5));
  vec3 L = normalize(vec3(.5, .8, .65)); float diff = max(dot(N, L), 0.); float back = max(dot(N, normalize(vec3(-.7, -.3, .4))), 0.);
  col *= .5 + .62 * diff + .16 * back; col = mix(col, uC, fres * uRim);
  vec3 R = reflect(-V, N); float env = smoothstep(-.25, 1., R.y); col += (env * env * .16 + pow(max(R.y, 0.), 14.) * .3 + pow(max(dot(R, normalize(vec3(-.8, .1, .5))), 0.), 22.) * .22) * uGloss;
  vec3 Hh = normalize(L + V); col += pow(max(dot(N, Hh), 0.), 60.) * .55 * uGloss + pow(max(dot(N, Hh), 0.), 8.) * .08 * uGloss;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

const TURN = Math.PI * 2;

export default function Logo3D({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = dialog.current;
    const el = canvas.current;
    if (!box || !el) return;
    if (!box.open) box.showModal();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true });
    } catch {
      // No WebGL: nothing to show, so it closes again.
      box.close();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // The outline, as the site draws it, pushed out into a slab with rounded edges.
    const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="${MARK_PATH}"/></svg>`);
    const shapes = svg.paths.flatMap((p) => SVGLoader.createShapes(p));
    const geometry = new THREE.ExtrudeGeometry(shapes, {
      depth: 6,
      bevelEnabled: true,
      bevelThickness: 1.3,
      bevelSize: 0.9,
      bevelSegments: 10,
      curveSegments: 72,
    });
    // Centred, the right way up (SVG counts y downwards), 2.5 units across.
    geometry.translate(-20, -20, -3);
    geometry.rotateX(Math.PI);
    geometry.scale(1 / 16, 1 / 16, 1 / 16);

    const studio = SHAPES[0];
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uA: { value: new THREE.Color(studio.a) },
        uB: { value: new THREE.Color(studio.b) },
        uC: { value: new THREE.Color(studio.c) },
        uGloss: { value: studio.gloss },
        uRim: { value: 0.5 },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    const mark = new THREE.Mesh(geometry, material);
    const scene = new THREE.Scene();
    scene.add(mark);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.z = 7;

    const resize = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Never wider than about two thirds of a narrow screen.
      camera.position.z = Math.max(7, 4.4 / camera.aspect);
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    // Turned by hand, coasting after, and pulled gently back to face front.
    const rot = { x: still ? 0 : -0.5, y: still ? 0 : -1.1 };
    const vel = { x: 0, y: 0 };
    let drag: { id: number; x: number; y: number } | null = null;
    let grow = still ? 1 : 0;

    const down = (e: PointerEvent) => {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      vel.y = (e.clientX - drag.x) * 0.008;
      vel.x = (e.clientY - drag.y) * 0.008;
      rot.y += vel.y;
      rot.x = Math.max(-1.3, Math.min(1.3, rot.x + vel.x));
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (drag && e.pointerId === drag.id) drag = null;
      if (still) vel.x = vel.y = 0;
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      grow += (1 - grow) * (1 - Math.exp(-dt * 5));
      if (!drag) {
        // Coasts, then settles facing front: the nearest whole turn, so a long spin isn't unwound.
        rot.y += vel.y;
        rot.x += vel.x;
        vel.y *= Math.exp(-dt * 2.2);
        vel.x *= Math.exp(-dt * 3);
        const sway = still ? 0 : Math.sin(t * 0.6) * 0.18;
        const home = Math.round(rot.y / TURN) * TURN + sway;
        const pull = 1 - Math.exp(-dt * 1.6);
        rot.y += (home - rot.y) * pull;
        rot.x += ((still ? 0 : Math.sin(t * 0.45) * 0.08) - rot.x) * pull;
      }
      mark.rotation.set(rot.x, rot.y, 0);
      mark.scale.setScalar(0.7 + 0.3 * grow);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <dialog ref={dialog} className="s-logo3d" aria-label="The OCE Labs mark, in 3D" data-lenis-prevent onClose={onClose}>
      <canvas ref={canvas} />
      <p className="s-mono s-logo3d-hint">OCE Labs · drag to turn it</p>
      <button type="button" className="s-logo3d-close" onClick={() => dialog.current?.close()}>
        Close
      </button>
    </dialog>
  );
}
