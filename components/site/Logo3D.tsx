'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MARK_PATH, WORDMARK_PATH } from '@/lib/logo';

/*
 * The app icon as an object: a double tap on the nav's logo opens it full
 * screen. A rounded square of glossy near-black (the icon's own ground, its
 * light falling from the top left), the mark raised on its face in pearl,
 * and the name on its back. It is lit like a product shot: a studio's
 * softboxes reflected in the lacquer, a key light from above, and the
 * studio orange as a rim light behind it, catching the edges.
 *
 * Drag to turn it; it keeps the spin it is given and settles on whichever
 * face is nearer. Tap it to flip it over (tap its right half and it turns
 * one way, its left half the other). It floats a little at rest, over a
 * soft shadow. Esc or Close puts it away. With reduced motion it does not
 * float, sway or bounce: it turns only while turned, and a tap flips it at once.
 */

/** The card's width and corner radius, in scene units. */
const SIZE = 2.6;
const RADIUS = 0.56;
/** The card's thickness, before its rounded edge. */
const DEPTH = 0.18;
const BEVEL = 0.05;
const FACE = DEPTH / 2 + BEVEL;

const HALF = Math.PI;

/** An SVG path drawn in the logo's 40-unit box, extruded and turned the right way up (SVG counts y downwards). */
function extrude(d: string, depth: number) {
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  const geometry = new THREE.ExtrudeGeometry(
    svg.paths.flatMap((p) => SVGLoader.createShapes(p)),
    { depth, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.35, bevelSegments: 6, curveSegments: 48 },
  );
  geometry.rotateX(HALF);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  // Centred across, with its back on z = 0.
  geometry.translate(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, -box.min.z);
  return geometry;
}

/** A square texture painted by a 2D canvas. */
function paint(size: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const disposables: { dispose(): void }[] = [];
    const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

    // Studio lighting: a room of softboxes for the reflections, a key light, and an orange rim from behind.
    const pmrem = keep(new THREE.PMREMGenerator(renderer));
    const room = keep(new RoomEnvironment());
    scene.environment = keep(pmrem.fromScene(room, 0.04)).texture;
    scene.environmentIntensity = 0.6;
    const key = new THREE.DirectionalLight('#ffffff', 1.3);
    key.position.set(2.5, 4, 5);
    const rim = new THREE.DirectionalLight('#ff4a1c', 1.8);
    rim.position.set(-4, 1.2, -3.5);
    const rim2 = new THREE.DirectionalLight('#ff4a1c', 0.9);
    rim2.position.set(4, -1, -3.5);
    scene.add(key, rim, rim2);

    // The card: a rounded square, extruded, with the icon's gradient on its faces.
    const outline = new THREE.Shape();
    const h = SIZE / 2;
    const r = RADIUS;
    outline.moveTo(-h + r, -h);
    outline.lineTo(h - r, -h);
    outline.quadraticCurveTo(h, -h, h, -h + r);
    outline.lineTo(h, h - r);
    outline.quadraticCurveTo(h, h, h - r, h);
    outline.lineTo(-h + r, h);
    outline.quadraticCurveTo(-h, h, -h, h - r);
    outline.lineTo(-h, -h + r);
    outline.quadraticCurveTo(-h, -h, -h + r, -h);
    const slab = keep(
      new THREE.ExtrudeGeometry(outline, {
        depth: DEPTH,
        bevelEnabled: true,
        bevelThickness: BEVEL,
        bevelSize: BEVEL,
        bevelSegments: 8,
        curveSegments: 32,
      }),
    );
    slab.translate(0, 0, -DEPTH / 2);

    // The same ground as the browser icon (scripts/brand): lit from the top left.
    const ground = keep(
      paint(512, (g) => {
        const grad = g.createRadialGradient(0.293 * 512, 0.225 * 512, 0, 0.293 * 512, 0.225 * 512, 0.9 * 512);
        grad.addColorStop(0, '#202020');
        grad.addColorStop(1, '#070707');
        g.fillStyle = grad;
        g.fillRect(0, 0, 512, 512);
      }),
    );
    // The faces' UVs are their x and y in scene units; this maps the card's square onto the texture.
    ground.repeat.set(1 / SIZE, 1 / SIZE);
    ground.offset.set(0.5, 0.5);
    const lacquer = { roughness: 0.24, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 };
    const faces = keep(new THREE.MeshPhysicalMaterial({ ...lacquer, map: ground }));
    const edges = keep(new THREE.MeshPhysicalMaterial({ ...lacquer, color: '#121212', roughness: 0.3 }));
    const card = new THREE.Mesh(slab, [faces, edges]);

    // The mark on the front in pearl, about two thirds of the card across, as on the icon.
    const pearl = keep(
      new THREE.MeshPhysicalMaterial({
        color: '#efede8',
        roughness: 0.3,
        clearcoat: 0.7,
        clearcoatRoughness: 0.15,
        sheen: 0.6,
        sheenColor: new THREE.Color('#ffffff'),
        iridescence: 0.35,
        iridescenceIOR: 1.4,
      }),
    );
    const markScale = (SIZE * 0.66) / 40;
    const mark = new THREE.Mesh(keep(extrude(MARK_PATH, 1.4)), pearl);
    mark.scale.setScalar(markScale);
    mark.position.z = FACE - 0.012;

    // The name on the back, the same pearl, reading the right way round from behind.
    const word = new THREE.Mesh(keep(extrude(WORDMARK_PATH, 1.4)), pearl);
    word.scale.setScalar((SIZE * 0.68) / 184);
    word.rotation.y = HALF;
    word.position.z = -FACE + 0.012;

    const object = new THREE.Group();
    object.add(card, mark, word);
    scene.add(object);

    // A soft shadow on the floor under it.
    const blur = keep(
      paint(256, (g) => {
        const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        grad.addColorStop(0, 'rgba(0,0,0,.75)');
        grad.addColorStop(0.5, 'rgba(0,0,0,.3)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 256);
      }),
    );
    const shadowMat = keep(new THREE.MeshBasicMaterial({ map: blur, transparent: true, depthWrite: false }));
    const shadow = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), shadowMat);
    shadow.rotation.x = -HALF / 2;
    shadow.position.y = -h - 0.55;
    scene.add(shadow);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
    const resize = () => {
      const w = box.clientWidth;
      const ht = box.clientHeight;
      renderer.setSize(w, ht, false);
      camera.aspect = w / ht;
      // About half the screen's height; never more than about two thirds of a narrow screen's width.
      const z = Math.max(9.5, 7.6 / camera.aspect);
      camera.position.set(0, z * 0.09, z);
      camera.lookAt(0, -0.2, 0);
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    // Turned by hand on springs: rot is where it is, vel how fast it turns (radians a second).
    const rot = { x: 0, y: still ? 0 : -2.6 };
    const vel = { x: 0, y: 0 };
    // The face it is headed for, a whole number of half turns: set by a tap, by
    // where a fling would carry it, and at the opening (the front, after a spin in).
    let aim = 0;
    let drag: { id: number; x: number; y: number; sx: number; sy: number; t: number; at: number; moved: boolean } | null =
      null;
    let grow = still ? 1 : 0;
    let press = 0;
    let pressV = 0;

    const down = (e: PointerEvent) => {
      if (drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: e.timeStamp, at: e.timeStamp, moved: false };
      vel.x = vel.y = 0;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
      const dx = (e.clientX - drag.x) * 0.009;
      const dy = (e.clientY - drag.y) * 0.009;
      const span = Math.max((e.timeStamp - drag.at) / 1000, 0.008);
      rot.y += dx;
      rot.x = Math.max(-1.2, Math.min(1.2, rot.x + dy));
      vel.y = vel.y * 0.4 + (dx / span) * 0.6;
      vel.x = vel.x * 0.4 + (dy / span) * 0.6;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.at = e.timeStamp;
    };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && e.timeStamp - drag.t < 400) {
        // A tap: over to the other face, turning away from the side it was tapped on.
        const side = e.clientX >= el.getBoundingClientRect().left + el.clientWidth / 2 ? 1 : -1;
        aim = Math.round(rot.y / HALF) * HALF + side * HALF;
        vel.x = 0;
        if (still) rot.y = aim;
        else vel.y += side * 4;
      } else {
        // Held still before letting go: no fling.
        if (still || e.timeStamp - drag.at > 80) vel.x = vel.y = 0;
        // The nearer face to where the fling would carry it.
        aim = Math.round((rot.y + vel.y * 0.22) / HALF) * HALF;
      }
      drag = null;
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    // Springs: stiffness, and damping a little under critical so it overshoots and settles; critical with reduced motion.
    const K = 34;
    const C = still ? 2 * Math.sqrt(K) : 7.5;

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const frame = (now: number) => {
      // A frame's timestamp can come from before the effect started: never step backwards.
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
      last = now;
      t += dt;
      grow += (1 - grow) * (1 - Math.exp(-dt * 4));

      if (!drag) {
        const sway = still ? 0 : Math.sin(t * 0.55) * 0.2;
        vel.y += ((aim + sway - rot.y) * K - vel.y * C) * dt;
        vel.x += (((still ? 0 : Math.sin(t * 0.4) * 0.1) - rot.x) * K - vel.x * C) * dt;
        rot.y += vel.y * dt;
        rot.x += vel.x * dt;
      }

      // Pressed, it gives a little; let go, it springs back past where it was.
      pressV += ((drag && !drag.moved ? 1 : 0) - press) * 260 * dt;
      pressV *= Math.exp(-dt * (still ? 30 : 12));
      press += pressV * dt;

      const float = still ? 0 : Math.sin(t * 0.9) * 0.07;
      object.rotation.set(rot.x, rot.y, 0);
      object.position.y = float;
      object.scale.setScalar((0.6 + 0.4 * grow) * (1 - 0.05 * press));

      // The shadow narrows as the card turns edge on, and fades a little as it rises.
      const across = Math.abs(Math.cos(rot.y)) * SIZE + Math.abs(Math.sin(rot.y)) * FACE * 2;
      shadow.scale.set(across * 1.15 + 0.4, 1.1, 1);
      shadowMat.opacity = (0.75 - float * 2) * grow;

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
