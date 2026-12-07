'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { gsap } from 'gsap';
import { BLANK, SHAPES, getShape, onShape, setShape } from '@/lib/shapes';

/*
 * One sphere, pushed around by noise in the vertex shader. Each project sets
 * how deep, how busy, how twisted and what colour; moving between two
 * projects just eases the numbers, so the form morphs rather than swaps.
 * Pointing at it presses it in a little; pressing on it (a click held, a
 * finger) dents it properly, and it wobbles back like jelly when let go.
 */
const NOISE = /* glsl */ `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);} vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){ const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx); vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + C.yyy; vec3 x3 = x0 - D.yyy; i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0; vec3 ns = n_ * D.wyz - D.xzx; vec4 j = p - 49.0 * floor(p * ns.z * ns.z); vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y); vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0; vec4 s1 = floor(b1)*2.0 + 1.0; vec4 sh = -step(h, vec4(0.0)); vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3))); p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3))); }`;

const VERT = /* glsl */ `
uniform float uTime, uFreq, uAmp, uTwist, uSteps, uTerrace; varying vec3 vN; varying vec3 vV; varying float vD; varying vec3 vO;
// Where a finger or the pointer is pressing (a point on the unit sphere) and how hard: a dent there, the jelly bulging a little around it.
uniform vec3 uTouch; uniform float uPress;
float dent(vec3 p){ float d = distance(p, uTouch); return uPress * (exp(-d * d * 7.) * .42 - exp(-pow(d - .75, 2.) * 14.) * .1); }
float disp(vec3 p){ float n = snoise(p * uFreq + vec3(0., uTime * .13, uTime * .07)); n += .22 * snoise(p * uFreq * 2.1 - vec3(uTime * .09)); n /= 1.22;
  float q = floor(n * uSteps + .5) / max(uSteps, 1.); n = mix(n, q, uTerrace); return n * uAmp; }
vec3 bend(vec3 p, float d){ d -= dent(p); float a = p.y * uTwist; float c = cos(a), s = sin(a); vec3 r = p * (1. + d); r.xz = mat2(c, -s, s, c) * r.xz; return r; }
vec3 warp(vec3 p){ return bend(p, disp(p)); }
void main(){ vec3 n = normalize(position); vec3 t = normalize(cross(n, vec3(.0, 1., .0) + vec3(.013, 0., .007))); vec3 b = cross(n, t); float e = .012;
  // The surface moves, so its normals are measured from two neighbours.
  float d0 = disp(n); vec3 p0 = bend(n, d0), p1 = warp(normalize(n + t * e)), p2 = warp(normalize(n + b * e)); vec3 nn = normalize(cross(p1 - p0, p2 - p0)); if (dot(nn, p0) < 0.) nn = -nn;
  vD = d0 / max(uAmp, .001); vO = p0; vec4 mv = modelViewMatrix * vec4(p0, 1.); vN = normalize(normalMatrix * nn); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;

const FRAG = /* glsl */ `
uniform vec3 uA, uB, uC; uniform float uStripe, uSN, uSW, uGloss, uRim; varying vec3 vN; varying vec3 vV; varying float vD; varying vec3 vO;
void main(){ vec3 N = normalize(vN), V = normalize(vV); float fres = pow(1. - max(dot(N, V), 0.), 2.6);
  float g = clamp(N.y * .5 + .5 + vD * .45, 0., 1.); vec3 col = mix(uA, uB, smoothstep(.15, .85, g));
  float st = 1. - smoothstep(uSW * .5, uSW * .5 + .03, abs(fract(vO.y * uSN * .5 + vD * .25) - .5)); col = mix(col, uC, st * uStripe);
  vec3 L = normalize(vec3(.5, .8, .65)); float diff = max(dot(N, L), 0.); float back = max(dot(N, normalize(vec3(-.7, -.3, .4))), 0.);
  col *= .5 + .62 * diff + .16 * back; col = mix(col, uC, fres * uRim);
  vec3 R = reflect(-V, N); float env = smoothstep(-.25, 1., R.y); col += (env * env * .16 + pow(max(R.y, 0.), 14.) * .3 + pow(max(dot(R, normalize(vec3(-.8, .1, .5))), 0.), 22.) * .22) * uGloss;
  vec3 Hh = normalize(L + V); col += pow(max(dot(N, Hh), 0.), 60.) * .55 * uGloss + pow(max(dot(N, Hh), 0.), 8.) * .08 * uGloss;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

const EASED = [
  ['freq', 'uFreq'],
  ['amp', 'uAmp'],
  ['twist', 'uTwist'],
  ['stripe', 'uStripe'],
  ['sN', 'uSN'],
  ['sW', 'uSW'],
  ['gloss', 'uGloss'],
  ['rim', 'uRim'],
] as const;

/**
 * A single fixed canvas for the whole public site. It draws the shape into
 * whichever `[data-shape-slot]` is on screen, so the hero and the footer
 * share one WebGL context and the shape appears to travel between them.
 * A slot marked `data-shape-slot="over"` sits on an opaque section, so the
 * canvas lifts above the page for it. A slot marked `data-shape-blank` shows
 * the unpainted shape (BLANK) whatever project is current, and morphs back
 * when it leaves the screen.
 */
declare global {
  interface Window {
    /** Set by the intro script in app/layout.tsx: tells the intro it may lift. */
    __oceIntroReady?: () => void;
  }
}

/** Under the first visit's intro, which waits for the shape before it lifts. */
const holding = () => document.documentElement.dataset.intro === 'hold';
const introReady = () => window.__oceIntroReady?.();

export default function ShapeCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();

  // Each page starts on the studio's own shape.
  useEffect(() => {
    setShape(0);
  }, [pathname]);

  useEffect(() => {
    // Builds the scene and returns its teardown. Kept out of the page's first
    // moments (see the scheduling below it): making the mesh and compiling
    // the shader are the two things here heavy enough to drop frames.
    const start = () => {
    const canvas = ref.current;
    if (!canvas) return;

    const small = window.matchMedia('(max-width: 800px)').matches;
    let renderer: THREE.WebGLRenderer;
    try {
      // On a phone's dense screen the edge is fine without multisampling, which costs a lot there.
      renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: true });
    } catch {
      // No WebGL: the page is complete without the shape.
      return;
    }
    // Drawn at the screen's own density, up to 2x; if a device can't keep up,
    // it steps down (see the measuring at the end of a frame).
    let ratio = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(ratio);

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const first = SHAPES[getShape()];
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uFreq: { value: first.freq },
        uAmp: { value: first.amp },
        uTwist: { value: first.twist },
        uSteps: { value: first.steps },
        // How far the surface is terraced, 0 to 1, so steps fade in and out rather than snapping.
        uTerrace: { value: first.steps > 0 ? 1 : 0 },
        uStripe: { value: first.stripe },
        uSN: { value: first.sN },
        uSW: { value: first.sW },
        uGloss: { value: first.gloss },
        uRim: { value: first.rim },
        uA: { value: new THREE.Color(first.a) },
        uB: { value: new THREE.Color(first.b) },
        uC: { value: new THREE.Color(first.c) },
        uTouch: { value: new THREE.Vector3(0, 0, 1) },
        uPress: { value: 0 },
      },
      vertexShader: NOISE + VERT,
      fragmentShader: FRAG,
    });
    const U = material.uniforms;
    // Indexed, so each point of the sphere is shaded once rather than once for
    // every triangle that shares it (about six): the noise runs per point.
    const sphere = new THREE.IcosahedronGeometry(1, small ? 32 : 64);
    sphere.deleteAttribute('normal');
    sphere.deleteAttribute('uv');
    const geometry = mergeVertices(sphere);
    sphere.dispose();
    const blob = new THREE.Mesh(geometry, material);
    const scene = new THREE.Scene();
    // The blob sits in a body that carries its place on screen and the stretch
    // scrolling gives it, so the stretch stays upright while the blob turns.
    const body = new THREE.Group();
    body.add(blob);
    scene.add(body);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.z = 6;

    // Compile off the frame loop where the browser can; nothing is drawn, and
    // the canvas stays hidden, until the program is ready.
    let compiled = false;
    const done = () => {
      compiled = true;
    };
    // Safari and Firefox can't compile in the background (and three.js warns
    // about it), so there it compiles straight away: before the first frame,
    // under the intro or while the browser is idle, as it is scheduled below.
    if (renderer.extensions.has('KHR_parallel_shader_compile')) renderer.compileAsync(scene, camera).then(done, done);
    else {
      renderer.compile(scene, camera);
      done();
    }

    let target = first;
    const to = { a: new THREE.Color(first.a), b: new THREE.Color(first.b), c: new THREE.Color(first.c) };
    const plain = { a: new THREE.Color(BLANK.a), b: new THREE.Color(BLANK.b), c: new THREE.Color(BLANK.c) };
    let spin = 0;
    let rot = 0;
    // Scrolling: the blob rolls with the page like a ball under a hand, and
    // stretches along the way it is going, the faster the more, on a spring,
    // so it wobbles back into shape once the page stops.
    let lastY = window.scrollY;
    let vel = 0;
    let roll = 0;
    let stretch = 0;
    let stretchV = 0;
    let auto = true;
    // 0 to 1 over the first second or so: the shape grows in rather than popping.
    let intro = still ? 1 : 0;

    const offShape = onShape((i, byHand) => {
      target = SHAPES[i];
      to.a.set(target.a);
      to.b.set(target.b);
      to.c.set(target.c);
      // The terrace count can't ease, so a new count is set at once and the
      // terracing fades in; leaving, the old count stays while it fades out.
      if (target.steps > 0) U.uSteps.value = target.steps;
      // A small turn with each change, not a spin.
      spin += 0.5;
      if (byHand) auto = false;
    });

    // Until someone picks a project, the hero walks through them all. On a
    // phone there is no list to pick from, so it keeps walking.
    const phone = window.matchMedia('(max-width: 800px)');
    const cycle = still
      ? 0
      : window.setInterval(() => {
          if ((auto || phone.matches) && !document.hidden && window.scrollY < window.innerHeight * 0.5 && document.querySelector('[data-shape-slot="hero"]')) {
            setShape(getShape() + 1);
          }
        }, 5000);

    let mx = 0;
    let my = 0;
    let px = 0;
    let py = 0;
    // The pointer's last place on screen (-1: none), and whether it is pressed.
    let cx = -1;
    let cy = -1;
    let down = false;
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
      cx = e.clientX;
      cy = e.clientY;
    };
    const onDown = (e: PointerEvent) => {
      onMove(e);
      down = true;
    };
    const onUp = (e: PointerEvent) => {
      down = false;
      // A finger that has lifted is not hovering anywhere.
      if (e.pointerType !== 'mouse') cx = cy = -1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });

    // Touching it: the point under the pointer, found on the blob's sphere,
    // and a springy press that dents it there and wobbles back when let go.
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const ball = new THREE.Sphere();
    const hit = new THREE.Vector3();
    const touch = new THREE.Vector3(0, 0, 1);
    let press = 0;
    let pressV = 0;

    // The camera sees the whole screen (W x H, CSS pixels), but the canvas is
    // only a box around the shape, which it follows: the camera renders just
    // that window of its view (setViewOffset), so the shape looks exactly as
    // it would on a full-screen canvas while a fraction of the pixels are
    // drawn and blended over the page. The box sits on whole pixels.
    let W = 0;
    let H = 0;
    let side = 0;
    let bx = NaN;
    let by = NaN;
    const resize = () => {
      // The page's width, not the window's: a scrollbar would otherwise squeeze the drawing.
      W = document.documentElement.clientWidth;
      H = window.innerHeight;
      camera.aspect = W / H;
      bx = NaN;
    };
    window.addEventListener('resize', resize);
    resize();
    const size = (s: number) => {
      side = s;
      renderer.setSize(s, s);
      bx = NaN;
    };
    let shown = false;
    let wasOver = false;

    // Stepped from GSAP's ticker, like Lenis, so the site keeps one frame loop.
    const frame = (_time: number, deltaMs: number) => {
      if (!compiled) return;
      const dt = Math.min(deltaMs / 1000, 0.05);
      const k = 1 - Math.exp(-dt * 3.2);
      // Slow for one project turning into the next: most of it over about
      // two seconds, the rest settling, so it reads as a calm morph.
      const km = 1 - Math.exp(-dt * 1.1);

      let rect: DOMRect | null = null;
      let over = false;
      let blank = false;
      for (const el of document.querySelectorAll<HTMLElement>('[data-shape-slot]')) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.bottom > 0 && r.top < window.innerHeight) {
          rect = r;
          over = el.dataset.shapeSlot === 'over';
          blank = 'shapeBlank' in el.dataset;
          break;
        }
      }

      if (shown !== !!rect) {
        shown = !!rect;
        canvas.style.visibility = shown ? 'visible' : 'hidden';
      }
      if (over !== wasOver) {
        wasOver = over;
        canvas.dataset.over = String(over);
      }
      if (!rect) return;

      // World units per CSS pixel at the shape's depth.
      const u = (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / H;
      px += (mx - px) * k;
      py += (my - py) * k;
      body.position.set(
        (rect.left + rect.width / 2 - W / 2) * u + px * 0.12,
        -(rect.top + rect.height / 2 - H / 2) * u - py * 0.08,
        0,
      );
      // Under the intro's ink it waits, so it grows in as the ink lifts.
      if (!holding()) intro += (1 - intro) * (1 - Math.exp(-dt * 2.4));
      const radius = rect.height * 0.5 * 0.72;
      blob.scale.setScalar(radius * u * (0.82 + 0.18 * intro));

      // A jump (a page change, a link to a section) is not a scroll.
      const sy = window.scrollY;
      const moved = Math.abs(sy - lastY) < H ? sy - lastY : 0;
      lastY = sy;
      if (!still) {
        vel += (Math.max(-6000, Math.min(6000, moved / Math.max(dt, 1 / 240))) - vel) * (1 - Math.exp(-dt * 10));
        roll += (moved / radius) * 0.35;
        stretchV += (Math.min(Math.abs(vel) / 5000, 1) * 0.1 - stretch) * 120 * dt;
        stretchV *= Math.exp(-dt * 9);
        stretch += stretchV * dt;
        body.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
      }

      // The box: room for the deepest bulge (about 1.5 radii) and some more,
      // in steps of 16px so it is resized only when the slot really changes.
      const need = Math.ceil((radius * 2 * 1.7) / 16) * 16;
      if (need !== side) size(need);
      const x = Math.round(rect.left + rect.width / 2 + (px * 0.12) / u - side / 2);
      const y = Math.round(rect.top + rect.height / 2 + (py * 0.08) / u - side / 2);
      if (x !== bx || y !== by) {
        bx = x;
        by = y;
        canvas.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        camera.setViewOffset(W, H, x, y, side, side);
      }

      const goal = blank ? BLANK : target;
      const ink = blank ? plain : to;
      for (const [key, uniform] of EASED) U[uniform].value += (goal[key] - U[uniform].value) * km;
      U.uTerrace.value += ((goal.steps > 0 ? 1 : 0) - U.uTerrace.value) * km;
      U.uA.value.lerp(ink.a, km);
      U.uB.value.lerp(ink.b, km);
      U.uC.value.lerp(ink.c, km);

      if (!still) U.uTime.value += dt;
      rot += (spin - rot) * k * 0.6;
      blob.rotation.set(py * 0.35 + 0.15 + roll, rot + U.uTime.value * 0.12 + px * 0.5 - (1 - intro) * 1.4, 0);

      let onIt = false;
      if (!still && cx >= 0) {
        body.updateMatrixWorld();
        ndc.set(((cx - bx) / side) * 2 - 1, -(((cy - by) / side) * 2 - 1));
        ray.setFromCamera(ndc, camera);
        ball.set(body.position, blob.scale.x);
        if (ray.ray.intersectSphere(ball, hit)) {
          onIt = true;
          blob.worldToLocal(hit).normalize();
          touch.lerp(hit, 1 - Math.exp(-dt * 14)).normalize();
        }
      }
      pressV += ((onIt ? (down ? 1 : 0.3) : 0) - press) * 120 * dt;
      pressV *= Math.exp(-dt * 10);
      press += pressV * dt;
      U.uTouch.value.copy(touch);
      U.uPress.value = press;
      renderer.render(scene, camera);
      if (!canvas.dataset.ready) {
        // Under the intro's ink there is no need to fade up: it is simply
        // there, whole, the moment the ink starts to lift.
        if (holding()) canvas.style.transition = 'none';
        introReady();
      }
      canvas.dataset.ready = 'true';

      // If a device can't keep up (an older phone), it draws half a step less
      // sharp, and measures again. Measured only once the page has settled
      // (the intro gone, a second of drawing done), by the median frame, so
      // the page's busy first moments and a single hitch never count.
      if (ratio > 1 && !slow.done && !holding()) {
        if (slow.skip > 0) slow.skip--;
        else {
          slow.times.push(deltaMs);
          if (slow.times.length === 90) {
            const median = slow.times.sort((a, b) => a - b)[45];
            slow.times = [];
            if (median > 24) {
              ratio = Math.max(1, ratio - 0.5);
              renderer.setPixelRatio(ratio);
              size(side);
              slow.skip = 30;
            } else slow.done = true;
          }
        }
      }
    };
    const slow = { skip: 60, times: [] as number[], done: false };
    gsap.ticker.add(frame);

    return () => {
      gsap.ticker.remove(frame);
      window.clearInterval(cycle);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('resize', resize);
      offShape();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
    };

    // Started only once the page has loaded, the browser has a spare moment
    // and a slot is on screen or about to be. So the headline's entrance never
    // competes with it, and a page whose only slot is the footer pays nothing
    // until the visitor is nearly there.
    let stop: (() => void) | undefined;
    let cancelled = false;
    let watch = 0;

    const near = () => {
      for (const el of document.querySelectorAll('[data-shape-slot]')) {
        const r = el.getBoundingClientRect();
        if (r.bottom > -200 && r.top < window.innerHeight + 900) return true;
      }
      return false;
    };
    const run = () => {
      if (cancelled || stop) return;
      stop = start();
      // No WebGL: nothing to wait for.
      if (!stop) introReady();
    };
    const begin = () => {
      watch = window.setInterval(() => {
        if (!near()) return;
        window.clearInterval(watch);
        if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 1200 });
        else window.setTimeout(run, 200);
      }, 250);
    };
    // Under the intro the ink already hides the work, so a shape on the
    // first screen is built straight away and the intro lifts once it has
    // drawn. Without one on screen, the intro has nothing to wait for.
    const onFirstScreen = [...document.querySelectorAll('[data-shape-slot]')].some((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
    });
    if (holding() && onFirstScreen) requestAnimationFrame(run);
    else {
      introReady();
      if (document.readyState === 'complete') begin();
      else window.addEventListener('load', begin, { once: true });
    }

    return () => {
      cancelled = true;
      window.clearInterval(watch);
      window.removeEventListener('load', begin);
      stop?.();
    };
  }, []);

  return <canvas ref={ref} className="s-gl" aria-hidden="true" />;
}
