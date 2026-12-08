import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
 * Lacquered objects in the page (the quote mark beside the clients' words):
 * how they are shaped, the studio they are lit in (the same softbox and
 * magenta strips as the studio's other 3D work), and the small stage each
 * one is drawn on.
 *
 * Geometry is built at BUILD units to the scene unit, so normals smooth
 * precisely, then scaled down.
 */
export const BUILD = 100;

/** Extruded with a rounded rim of radius r that stays inside the outline, smooth-shaded, corners kept crisp. */
export function solid(shapes: THREE.Shape[], depth: number, r: number, crease: number) {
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

/**
 * The studio the objects reflect, rendered once into an environment map: a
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
  // Low in front, what a face reflects head on: a soft sheen, bright at the top, dark at the foot.
  panel(9, 3.2, '#ffffff', 3.2, [0, -0.7, 8], fall);
  panel(0.5, 7, '#d6157a', 3.6, [-5.5, 0.5, -3.5]); // magenta strips behind, left and right
  panel(0.5, 7, '#d6157a', 2.2, [5.5, 0, -3.5]);
  panel(16, 16, '#2a2a2a', 0.5, [0, -5, 0]); // the floor's bounce
  return { room, dispose: () => parts.forEach((p) => p.dispose()) };
}

export type Stage = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Keeps something to be disposed with the stage, and hands it back. */
  keep: <T extends { dispose(): void }>(x: T) => T;
  still: boolean;
};

export type Piece = {
  /** Places the camera for the canvas's shape (camera.aspect is already set). */
  fit: (camera: THREE.PerspectiveCamera) => void;
  /** One frame: dt and t in seconds. Runs only while the canvas is on screen. */
  frame: (dt: number, t: number) => void;
  dispose?: () => void;
};

/**
 * Draws a piece on a canvas that sits in the page. Nothing is built until
 * the canvas is nearly on screen (WebGL, the studio's reflections and the
 * geometry are the costly part), and it draws only while it is on screen.
 * Returns the teardown.
 */
export function mount(canvas: HTMLCanvasElement, build: (stage: Stage) => Piece) {
  let stop: (() => void) | undefined;
  let raf = 0;
  let visible = false;
  let draw: ((now: number) => void) | undefined;
  let last = 0;

  const start = () => {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      // No WebGL: the page is complete without it.
      return;
    }
    // Supersampled on a 1x screen too, for clean edges.
    renderer.setPixelRatio(2);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;

    const disposables: { dispose(): void }[] = [];
    const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);
    const scene = new THREE.Scene();
    const pmrem = keep(new THREE.PMREMGenerator(renderer));
    const set = studio();
    scene.environment = keep(pmrem.fromScene(set.room, 0.02)).texture;
    set.dispose();
    // The softbox again, as a direct light from above.
    const key = new THREE.DirectionalLight('#fff7ef', 2.4);
    key.position.set(0, 6.5, 3);
    scene.add(key);

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const piece = build({ scene, camera, keep, still });

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      piece.fit(camera);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    let t = 0;
    draw = (now: number) => {
      // A frame's timestamp can come from before it started: never step backwards.
      const dt = last ? Math.max(0, Math.min((now - last) / 1000, 0.05)) : 0;
      last = now;
      t += dt;
      piece.frame(dt, t);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(draw!);
    };

    stop = () => {
      ro.disconnect();
      piece.dispose?.();
      disposables.forEach((x) => x.dispose());
      renderer.dispose();
    };
  };

  const io = new IntersectionObserver(
    ([e]) => {
      // Built a little before it arrives; drawn only while it is in view.
      if (e.isIntersecting && !stop) start();
      const on = e.isIntersecting && e.intersectionRatio > 0 && !!draw;
      if (on === visible) return;
      visible = on;
      cancelAnimationFrame(raf);
      if (on) {
        last = 0;
        raf = requestAnimationFrame(draw!);
      }
    },
    { rootMargin: '400px 0px', threshold: [0, 0.01] },
  );
  io.observe(canvas);

  return () => {
    io.disconnect();
    cancelAnimationFrame(raf);
    stop?.();
  };
}
