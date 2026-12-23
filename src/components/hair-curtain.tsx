"use client";

import { Scissors, Sprout } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/*
 * Lengths and depths are fractions of the scene's height, measured down from the root.
 * One mesh draws hair still attached; a second draws whatever was last cut from each strand.
 */
const vertexShader = /* glsl */ `
  attribute vec4 strand; // root x (0..1), lock centre x, random, width px
  attribute float lock;  // random per lock, so neighbours move together
  attribute float len;
  uniform float time;
  uniform vec2 size;
  uniform vec3 comb;     // pointer x, y in px, and strength
  uniform float swing;
  varying float vShade;
  varying float vShine;
  varying float vAcross;

  #ifdef FALLING
    attribute vec3 piece; // from, to, time of the cut
  #endif

  float wave(float d) {
    float loose = smoothstep(0.0, 0.7, d);
    float still = sin(d * 7.0 + lock * 6.28) * 0.030 + sin(d * 15.0 + lock * 21.0 + strand.z * 0.9) * 0.007;
    float sway = sin(time * 0.8 + lock * 3.0 + strand.x * 5.0 - d * 2.5) * 0.010;
    float swung = sin(time * 5.0 - d * 3.0 + strand.x * 2.0) * 0.05 * swing;
    return (still + sway + swung) * loose;
  }

  void main() {
    #ifdef FALLING
      float d = mix(piece.x, piece.y, uv.y);
    #else
      float d = len * uv.y;
    #endif
    float h = size.y;
    float x = strand.x * size.x + wave(d) * h;
    // Strands gather into their lock on the way down.
    x += (strand.y - strand.x) * size.x * mix(0.12, 0.62, smoothstep(0.25, 0.75, strand.z)) * smoothstep(0.0, 0.32, d);
    float y = d * h;

    float slope = (wave(d + 0.01) - wave(d - 0.01)) / 0.02;

    #ifdef FALLING
      float age = time - piece.z;
      float r = mix(lock, strand.z, 0.3);
      float along = (d - piece.x) * h;
      float turn = (r - 0.5) * 1.9 * age;
      x += sin(turn) * along + (r - 0.5) * 0.22 * h * age;
      y = piece.x * h + cos(turn) * along + (0.75 + 0.5 * r) * 1.15 * h * age * age;
      if (age < 0.0 || age > 1.8) y = -h * 9.0;
    #else
      vec2 away = vec2(x, y) - comb.xy;
      float reach = 0.13 * h;
      x += sign(away.x) * exp(-away.x * away.x / (reach * reach)) * smoothstep(-0.30 * h, 0.04 * h, away.y) * reach * 0.75 * comb.z;
    #endif

    x += (uv.x - 0.5) * strand.w;
    vAcross = uv.x;
    vShade = strand.z * 0.55 + lock * 0.45;
    // Light catches where a lock bends towards it, plus the soft ring near the crown.
    float bend = exp(-pow((slope - 0.10 - lock * 0.05) * 7.0, 2.0));
    float ring = exp(-pow((d - 0.085 - lock * 0.03) * 24.0, 2.0));
    vShine = (bend * 0.55 * smoothstep(0.12, 0.35, d) + ring * 0.75) * (0.25 + 0.75 * fract(strand.z * 17.0));
    vShade *= 0.55 + 0.45 * smoothstep(0.0, 0.06, d);
    gl_Position = vec4(x / size.x * 2.0 - 1.0, 1.0 - y / size.y * 2.0, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying float vShade;
  varying float vShine;
  varying float vAcross;
  void main() {
    vec3 deep = vec3(0.150, 0.012, 0.035);
    vec3 body = vec3(0.520, 0.045, 0.110);
    vec3 gloss = vec3(1.000, 0.560, 0.500);
    float round = 1.0 - pow(abs(vAcross * 2.0 - 1.0), 2.0) * 0.45;
    vec3 color = mix(deep, body, vShade * round);
    gl_FragColor = vec4(mix(color, gloss, vShine * round), 1.0);
  }
`;

const FULL = 1.12;
const SHORTEST = 0.035;
const PLAYED = "napeline_hair";

/** The finished cut: a short fringe over the scene, longer at both edges to frame it. */
function restLength(x: number, wide: boolean) {
  const edge = Math.min(x, 1 - x);
  return (wide ? 0.115 : 0.085) + (wide ? 0.3 : 0.16) * Math.exp(-((edge / (wide ? 0.016 : 0.03)) ** 2)) + 0.05 * Math.exp(-((edge / 0.13) ** 2));
}

/**
 * Hair hangs over its positioned parent. It drops and gets cut once per visit, parts around
 * the pointer, and can be cut by dragging across it. Decorative: the page works without it.
 */
export function HairCurtain({ controlClassName }: { controlClassName?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const grow = useRef<() => void>(undefined);
  const [state, setState] = useState<"off" | "cut" | "long">("off");

  useEffect(() => {
    const el = host.current!;
    const scene = el.parentElement!;
    let disposed = false;
    let cleanup = () => {};

    void import("three").then((THREE) => {
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        return; // No WebGL: the scene is complete without hair.
      }
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
      el.append(renderer.domElement);

      const wide = el.clientWidth >= 560;
      const count = Math.round(Math.min(9000, Math.max(2600, el.clientWidth * 7)));
      // Fixed sequence, so the hair looks the same every time.
      let seed = 7;
      const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
      const lockCount = wide ? 84 : 34;
      const locks = Array.from({ length: lockCount }, (_, i) => ({ x: (i + 0.5 + (random() - 0.5) * 0.9) / lockCount, r: random() }));

      const roots = new Float32Array(count);
      const rest = new Float32Array(count);
      const strand = new Float32Array(count * 4);
      const lockId = new Float32Array(count);
      const len = new Float32Array(count);
      const piece = new Float32Array(count * 3).fill(-9);
      for (let i = 0; i < count; i++) {
        const x = random() * 1.06 - 0.03;
        const lock = locks[Math.min(lockCount - 1, Math.max(0, Math.floor(x * lockCount + (random() - 0.5) * 1.2)))];
        const r = random();
        roots[i] = x;
        // Each lock tapers to a point, so the cut looks textured instead of ruled.
        const fromCentre = Math.min(1, Math.abs(x - lock.x) * lockCount * 1.3);
        rest[i] = restLength(x, wide) * (1.06 + (lock.r - 0.5) * 0.2 - 0.2 * fromCentre ** 1.5) + (r - 0.5) * 0.022;
        strand.set([x, lock.x, r, 1.1 + random() * 1.7], i * 4);
        lockId[i] = lock.r;
        len[i] = rest[i];
      }

      const plane = new THREE.PlaneGeometry(1, 1, 1, 44);
      const dynamic = (array: Float32Array, itemSize: number) => new THREE.InstancedBufferAttribute(array, itemSize).setUsage(THREE.DynamicDrawUsage);
      const lenAttribute = dynamic(len, 1);
      const pieceAttribute = dynamic(piece, 3);
      const geometry = new THREE.InstancedBufferGeometry();
      geometry.instanceCount = count;
      geometry.index = plane.index;
      geometry.setAttribute("position", plane.attributes.position);
      geometry.setAttribute("uv", plane.attributes.uv);
      geometry.setAttribute("strand", new THREE.InstancedBufferAttribute(strand, 4));
      geometry.setAttribute("lock", new THREE.InstancedBufferAttribute(lockId, 1));
      geometry.setAttribute("len", lenAttribute);
      geometry.setAttribute("piece", pieceAttribute);

      const uniforms = { time: { value: 0 }, size: { value: new THREE.Vector2(1, 1) }, comb: { value: new THREE.Vector3(0, 0, 0) }, swing: { value: 0 } };
      const make = (falling: boolean) => {
        const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, side: THREE.DoubleSide, depthTest: false, defines: falling ? { FALLING: "" } : {} });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.frustumCulled = false;
        return mesh;
      };
      const attached = make(false);
      const falling = make(true);
      falling.visible = false;
      const world = new THREE.Scene().add(attached, falling);
      const camera = new THREE.Camera();
      const draw = () => renderer.render(world, camera);

      let lastCut = -9;
      const cut = (i: number, at: number) => {
        if (len[i] <= at + 0.004) return;
        piece.set([at, len[i], uniforms.time.value], i * 3);
        len[i] = at;
        lastCut = uniforms.time.value;
        lenAttribute.needsUpdate = true;
        pieceAttribute.needsUpdate = true;
      };

      // Growing out, waiting to be cut, or being cut from left to right.
      let phase: { name: "rest" } | { name: "grow"; at: number; from: Float32Array; wait: number } | { name: "wait"; until: number } | { name: "cut"; at: number } = { name: "rest" };
      const start = (wait: number) => {
        phase = { name: "grow", at: uniforms.time.value, from: len.slice(), wait };
        setState("long");
      };
      const finish = () => {
        phase = { name: "rest" };
        setState("cut");
      };
      const advance = () => {
        const now = uniforms.time.value;
        if (phase.name === "grow") {
          const t = now - phase.at;
          let growing = false;
          for (let i = 0; i < count; i++) {
            const own = Math.max(0, t - lockId[i] * 0.22 - strand[i * 4 + 2] * 0.06);
            len[i] = Math.min(FULL, phase.from[i] + 1.9 * own * own);
            growing ||= len[i] < FULL;
          }
          lenAttribute.needsUpdate = true;
          uniforms.swing.value = Math.min(1, t * 1.2);
          if (!growing) phase = { name: "wait", until: now + phase.wait };
        } else if (phase.name === "wait" && now > phase.until) {
          phase = { name: "cut", at: now };
        } else if (phase.name === "cut") {
          const t = Math.min(1, (now - phase.at) / 0.85);
          const front = -0.05 + 1.15 * (t * t * (3 - 2 * t));
          for (let i = 0; i < count; i++) if (roots[i] < front) cut(i, rest[i]);
          if (t === 1) finish();
        }
      };

      const pointer = { x: 0, y: 0, power: 0 };
      let blade: { x: number; y: number } | null = null;
      const place = (e: PointerEvent) => {
        const box = el.getBoundingClientRect();
        return { x: e.clientX - box.left, y: e.clientY - box.top };
      };
      const slice = (from: { x: number; y: number }, to: { x: number; y: number }) => {
        const { x: w, y: h } = uniforms.size.value;
        const [a, b] = from.x < to.x ? [from, to] : [to, from];
        for (let i = 0; i < count; i++) {
          const x = roots[i] * w;
          if (x < a.x - 1.5 || x > b.x + 1.5) continue;
          const k = b.x - a.x < 1 ? 0 : Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x)));
          const y = (a.y + (b.y - a.y) * k) / h;
          if (y > 0) cut(i, Math.max(SHORTEST, y + (strand[i * 4 + 2] - 0.5) * 0.012));
        }
      };
      const move = (e: PointerEvent) => {
        const at = place(e);
        const inside = at.x >= 0 && at.y >= 0 && at.x <= el.clientWidth && at.y <= el.clientHeight;
        pointer.power = inside && !blade ? 1 : 0;
        Object.assign(pointer, at);
        if (!blade) return;
        slice(blade, at);
        blade = at;
      };
      const down = (e: PointerEvent) => {
        if (e.button !== 0 || (e.target as Element).closest("a, button, input, select, label")) return;
        // Otherwise the drag selects the headline.
        if (e.pointerType === "mouse") e.preventDefault();
        if (phase.name === "wait" || phase.name === "grow") phase = { name: "rest" };
        blade = place(e);
      };
      const up = () => {
        if (!blade) return;
        blade = null;
        // Finish the trim for them, so hair never stays over the headline and booking form.
        if (len.some((l, i) => l > rest[i] + 0.004)) phase = { name: "wait", until: uniforms.time.value + 2.5 };
      };
      const leave = () => { pointer.power = 0; };

      const resize = new ResizeObserver(() => {
        renderer.setSize(el.clientWidth, el.clientHeight, false);
        uniforms.size.value.set(el.clientWidth, Math.max(1, el.clientHeight));
        draw();
      });
      resize.observe(el);

      let last = 0;
      const frame = (now: number) => {
        const dt = Math.min(0.04, (now - last) / 1000);
        last = now;
        uniforms.time.value += dt;
        const ease = 1 - Math.exp(-dt * 9);
        const c = uniforms.comb.value;
        c.x += (pointer.x - c.x) * ease;
        c.y += (pointer.y - c.y) * ease;
        c.z += (pointer.power - c.z) * ease * 0.5;
        uniforms.swing.value *= Math.exp(-dt * 1.4);
        advance();
        falling.visible = uniforms.time.value - lastCut < 2;
        draw();
      };
      const visible = new IntersectionObserver(([entry]) => {
        last = performance.now();
        renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
      });

      if (!calm) {
        visible.observe(el);
        scene.addEventListener("pointerdown", down);
        addEventListener("pointermove", move, { passive: true });
        addEventListener("pointerup", up);
        addEventListener("pointercancel", up);
        document.documentElement.addEventListener("pointerleave", leave);
        grow.current = () => start(6);
        setState("cut");
        if (!sessionStorage.getItem(PLAYED) && scrollY < 80) {
          sessionStorage.setItem(PLAYED, "1");
          start(0.15);
        }
      }

      cleanup = () => {
        renderer.setAnimationLoop(null);
        scene.removeEventListener("pointerdown", down);
        removeEventListener("pointermove", move);
        removeEventListener("pointerup", up);
        removeEventListener("pointercancel", up);
        document.documentElement.removeEventListener("pointerleave", leave);
        resize.disconnect();
        visible.disconnect();
        plane.dispose();
        geometry.dispose();
        attached.material.dispose();
        falling.material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <>
      <div ref={host} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20" />
      {state !== "off" && (
        <button type="button" disabled={state === "long"} onClick={() => grow.current?.()} className={`btn z-30 bg-white text-oxblood hover:bg-porcelain disabled:opacity-100 ${controlClassName}`}>
          {state === "long" ? <><Scissors aria-hidden="true" className="size-5" />Drag across to cut</> : <><Sprout aria-hidden="true" className="size-5" />Grow it back</>}
        </button>
      )}
    </>
  );
}
