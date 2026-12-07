'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARK_PATH, WORDMARK_PATH } from '@/lib/logo';

/*
 * The app icon as an object: a double tap on the nav's logo opens it full
 * screen. A squircle of black lacquer with a fully rounded edge, the mark
 * raised on its face in pearl, and the name on its back.
 *
 * It is lit like a product shot, from one clear source: a large softbox
 * overhead. Its reflection is the band of light that slides over the
 * lacquer as the card tips back, and it lights the tops of the mark's bands
 * and leaves their undersides in shade. A graded sweep in front gives the
 * face a soft sheen, brightest at its top, two thin magenta strips behind catch the edge as it
 * turns, and the card floats over its own soft shadow on the floor below.
 *
 * Every surface is shaded smoothly across its curves and crisply at its
 * corners, and it renders at twice the screen's resolution, so the edges
 * stay clean however it is turned.
 *
 * Drag to turn it (the card follows the finger through a short smoothing,
 * so it never jitters); it keeps the spin it is given and settles on the
 * nearer face. Tap it to flip it over: tap its right half and it turns one
 * way, its left half the other. At rest it floats and leans a little toward
 * the pointer. Esc or Close puts it away. With reduced motion it does not
 * float, sway or bounce, and a tap flips it at once.
 */

/** Geometry is built at 100 units to the scene unit, so normals smooth precisely, then scaled down. */
const BUILD = 100;
/** The card's width, thickness and how round its rim is, in scene units. */
const SIZE = 2.6;
const THICK = 0.2;
const RIM = 0.09;
/** Front and back face, from the centre. */
const FACE = THICK / 2;
/** How square the corners are: 2 is a circle, higher is squarer; ~5 is an app icon's continuous corner. */
const SQUIRCLE = 5;

const HALF = Math.PI;

/** A squircle, half-width a, as points (counter-clockwise). */
function squircle(a: number, n = 256) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    pts.push(new THREE.Vector2(a * Math.sign(c) * Math.abs(c) ** (2 / SQUIRCLE), a * Math.sign(s) * Math.abs(s) ** (2 / SQUIRCLE)));
  }
  return pts;
}

/** Extruded with a rounded rim of radius r that stays inside the outline, smooth-shaded, corners kept crisp. */
function solid(shapes: THREE.Shape[], depth: number, r: number, crease: number) {
  const g = new THREE.ExtrudeGeometry(shapes, {
    depth,
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelOffset: -r,
    bevelSegments: 14,
    curveSegments: 64,
  });
  return toCreasedNormals(g, crease);
}

/** An SVG path drawn in the logo's 40-unit box, as a raised solid the right way up (SVG counts y downwards), its back on z = 0. */
function emboss(d: string) {
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  const g = solid(svg.paths.flatMap((p) => p.toShapes()), 0.6, 0.55, Math.PI / 4);
  g.rotateX(HALF);
  g.computeBoundingBox();
  const box = g.boundingBox!;
  g.translate(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, -box.min.z);
  return g;
}

/**
 * The studio the card reflects, rendered once into an environment map: a
 * dark room with one big softbox overhead, a dim graded sweep in front, two
 * magenta strips behind and a faint bounce off the floor.
 */
function studio() {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#030303');
  const parts: { dispose(): void }[] = [];
  const panel = (w: number, h: number, color: THREE.ColorRepresentation, power: number, at: [number, number, number], map?: THREE.Texture) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), map, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    room.add(m);
    parts.push(geo, mat);
  };
  // A vertical falloff, bright at the top, for the front sweep.
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.45, '#3a3a3a');
  grad.addColorStop(1, '#000000');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const fall = new THREE.CanvasTexture(c);
  fall.colorSpace = THREE.SRGBColorSpace;
  parts.push(fall);

  panel(9, 5, '#fff7ef', 8, [0, 6.5, 3]); // the key: a softbox overhead, a little in front
  panel(14, 7, '#ffffff', 1.5, [0, 1.6, 8], fall); // a graded sweep in front
  // Low in front, what the face itself reflects head on: a soft sheen, bright at the top of the card, dark at its foot.
  panel(9, 3.2, '#ffffff', 3.2, [0, -0.7, 8], fall);
  panel(0.5, 7, '#d6157a', 3.6, [-5.5, 0.5, -3.5]); // magenta strips behind, left and right
  panel(0.5, 7, '#d6157a', 2.2, [5.5, 0, -3.5]);
  panel(16, 16, '#2a2a2a', 0.5, [0, -5, 0]); // the floor's bounce
  return { room, dispose: () => parts.forEach((p) => p.dispose()) };
}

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
    // Supersampled: twice the resolution even on a 1x screen, for clean edges.
    renderer.setPixelRatio(2);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const disposables: { dispose(): void }[] = [];
    const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

    // The studio, for reflections, and the softbox again as a direct light from above.
    const pmrem = keep(new THREE.PMREMGenerator(renderer));
    const set = studio();
    scene.environment = keep(pmrem.fromScene(set.room, 0.02)).texture;
    set.dispose();
    const key = new THREE.DirectionalLight('#fff7ef', 2.4);
    key.position.set(0, 6.5, 3);
    scene.add(key);

    // The card.
    const slab = keep(solid([new THREE.Shape(squircle((SIZE / 2) * BUILD))], (THICK - 2 * RIM) * BUILD, RIM * BUILD, Math.PI / 3));
    slab.translate(0, 0, (-THICK / 2 + RIM) * BUILD);
    slab.scale(1 / BUILD, 1 / BUILD, 1 / BUILD);
    const lacquer = keep(
      new THREE.MeshPhysicalMaterial({ color: '#111111', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.035 }),
    );
    const card = new THREE.Mesh(slab, lacquer);

    // The mark on the front in pearl, about two thirds of the card across, as on the icon.
    const pearl = keep(
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.3,
        clearcoat: 0.6,
        clearcoatRoughness: 0.1,
        sheen: 0.4,
        sheenColor: new THREE.Color('#ffffff'),
        iridescence: 0.2,
        iridescenceIOR: 1.35,
      }),
    );
    const mark = new THREE.Mesh(keep(emboss(MARK_PATH)), pearl);
    mark.scale.setScalar((SIZE * 0.64) / 40);
    mark.position.z = FACE - 0.004;

    // The name on the back, reading the right way round from behind.
    const word = new THREE.Mesh(keep(emboss(WORDMARK_PATH)), pearl);
    word.scale.setScalar((SIZE * 0.66) / 184);
    word.rotation.y = HALF;
    word.position.z = -FACE + 0.004;

    const object = new THREE.Group();
    object.add(card, mark, word);
    scene.add(object);

    // Its soft shadow on the floor, straight below it, as the light is straight above.
    const sc = document.createElement('canvas');
    sc.width = sc.height = 256;
    const sg = sc.getContext('2d')!;
    const sgrad = sg.createRadialGradient(128, 128, 0, 128, 128, 128);
    sgrad.addColorStop(0, 'rgba(0,0,0,.8)');
    sgrad.addColorStop(0.35, 'rgba(0,0,0,.45)');
    sgrad.addColorStop(1, 'rgba(0,0,0,0)');
    sg.fillStyle = sgrad;
    sg.fillRect(0, 0, 256, 256);
    const blur = keep(new THREE.CanvasTexture(sc));
    const shadowMat = keep(new THREE.MeshBasicMaterial({ map: blur, transparent: true, depthWrite: false, toneMapped: false }));
    const shadow = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), shadowMat);
    shadow.rotation.x = -HALF / 2;
    shadow.position.y = -SIZE / 2 - 0.6;
    scene.add(shadow);

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
    const resize = () => {
      const w = box.clientWidth;
      const ht = box.clientHeight;
      renderer.setSize(w, ht, false);
      camera.aspect = w / ht;
      // About half the screen's height; never more than about two thirds of a narrow screen's width.
      const z = Math.max(10, 8.2 / camera.aspect);
      camera.position.set(0, z * 0.1, z);
      camera.lookAt(0, -0.25, 0);
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    // rot is where it is, vel how fast it turns (radians a second). While
    // dragged it chases want, where the finger has put it.
    const rot = { x: 0, y: still ? 0 : -2.6 };
    const vel = { x: 0, y: 0 };
    const want = { x: 0, y: 0 };
    // Leaning toward the pointer, -1 to 1 across the screen.
    const lean = { x: 0, y: 0, tx: 0, ty: 0 };
    // The face it is headed for, a whole number of half turns: set by a tap,
    // by where a fling would carry it, and at the opening (the front, after a spin in).
    let aim = 0;
    let drag: { id: number; x: number; y: number; sx: number; sy: number; t: number; moved: boolean } | null = null;
    let grow = still ? 1 : 0;
    let press = 0;
    let pressV = 0;

    const down = (e: PointerEvent) => {
      if (drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: e.timeStamp, moved: false };
      want.x = rot.x;
      want.y = rot.y;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        lean.tx = (e.clientX / window.innerWidth) * 2 - 1;
        lean.ty = (e.clientY / window.innerHeight) * 2 - 1;
      }
      if (!drag || e.pointerId !== drag.id) return;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
      want.y += (e.clientX - drag.x) * 0.0085;
      want.x = Math.max(-1, Math.min(1, want.x + (e.clientY - drag.y) * 0.0085));
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && e.timeStamp - drag.t < 400) {
        // A tap: over to the other face, turning away from the side it was tapped on.
        const side = e.clientX >= el.getBoundingClientRect().left + el.clientWidth / 2 ? 1 : -1;
        aim = Math.round(rot.y / HALF) * HALF + side * HALF;
        vel.x = 0;
        if (still) rot.y = aim;
        else vel.y += side * 3;
      } else {
        if (still) vel.x = vel.y = 0;
        // The nearer face to where the fling would carry it.
        aim = Math.round((rot.y + vel.y * 0.25) / HALF) * HALF;
      }
      drag = null;
    };
    const leave = () => {
      lean.tx = lean.ty = 0;
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', leave);

    // A spring a little under critical: one soft overshoot, then still. Critical with reduced motion.
    const K = 24;
    const C = still ? 2 * Math.sqrt(K) : 7.2;
    const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const frame = (now: number) => {
      // A frame's timestamp can come from before the effect started: never step backwards.
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
      last = now;
      t += dt;
      grow += (1 - grow) * ease(3.2, dt);
      if (!still) {
        lean.x += (lean.tx - lean.x) * ease(3, dt);
        lean.y += (lean.ty - lean.y) * ease(3, dt);
      }

      if (drag) {
        // Follows the finger closely but smoothly; its speed is kept for the fling.
        const px = rot.x;
        const py = rot.y;
        rot.x += (want.x - rot.x) * ease(22, dt);
        rot.y += (want.y - rot.y) * ease(22, dt);
        if (dt > 0) {
          vel.x += ((rot.x - px) / dt - vel.x) * ease(18, dt);
          vel.y += ((rot.y - py) / dt - vel.y) * ease(18, dt);
        }
      } else {
        const sway = still ? 0 : Math.sin(t * 0.5) * 0.16 + lean.x * 0.22;
        const nod = still ? 0 : Math.sin(t * 0.37) * 0.07 + lean.y * 0.14;
        vel.y += ((aim + sway - rot.y) * K - vel.y * C) * dt;
        vel.x += ((nod - rot.x) * K - vel.x * C) * dt;
        rot.y += vel.y * dt;
        rot.x += vel.x * dt;
      }

      // Pressed, it gives a little; let go, it springs back.
      pressV += ((drag && !drag.moved ? 1 : 0) - press) * 220 * dt;
      pressV *= Math.exp(-dt * (still ? 30 : 14));
      press += pressV * dt;

      const float = still ? 0 : Math.sin(t * 0.8) * 0.06;
      object.rotation.set(rot.x, rot.y, 0);
      object.position.y = float;
      object.scale.setScalar((0.7 + 0.3 * grow) * (1 - 0.04 * press));

      // The shadow narrows as the card turns edge on, and softens as it rises.
      const across = Math.abs(Math.cos(rot.y)) * SIZE + Math.abs(Math.sin(rot.y)) * THICK;
      const deep = Math.abs(Math.sin(rot.x)) * SIZE + Math.abs(Math.cos(rot.x)) * THICK;
      shadow.scale.set(across * 1.2 + 0.5 + float, deep * 0.5 + 0.9 + float, 1);
      shadowMat.opacity = (0.8 - float * 2.5) * grow;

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
      el.removeEventListener('pointerleave', leave);
      disposables.forEach((x) => x.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <dialog ref={dialog} className="s-logo3d" aria-label="The OCE Labs icon, in 3D" data-lenis-prevent onClose={onClose}>
      <canvas ref={canvas} />
      <p className="s-mono s-logo3d-hint">OCE Labs · drag to turn it, tap to flip it</p>
      <button type="button" className="s-logo3d-close" onClick={() => dialog.current?.close()}>
        Close
      </button>
    </dialog>
  );
}
