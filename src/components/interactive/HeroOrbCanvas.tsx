'use client';

import { useEffect, useRef, useState } from 'react';
import type { BufferAttribute } from 'three';
import { SITE } from '@/data/site';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import { getWebGLQuality } from '@/lib/webgl/quality';
import { ORB_FRAGMENT_SHADER, ORB_VERTEX_SHADER } from '@/lib/webgl/orb-shaders';
import { ensureGsapPlugins, gsap } from '@/lib/motion/gsap';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion/tokens';

const TWO_PI = Math.PI * 2;

function buildShapes(count: number): [Float32Array, Float32Array, Float32Array] {
  const sphere = new Float32Array(count * 3);
  const torus = new Float32Array(count * 3);
  const helix = new Float32Array(count * 3);

  const rings = 30;
  const segs = Math.max(1, Math.ceil(count / rings));

  for (let i = 0; i < count; i += 1) {
    const t = i / count;
    const i3 = i * 3;

    // 1. Fibonacci Sphere
    const y = 1 - 2 * t;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = i * 2.39996;
    sphere[i3] = 2 * r * Math.cos(phi);
    sphere[i3 + 1] = 2 * y;
    sphere[i3 + 2] = 2 * r * Math.sin(phi);

    // 2. Torus
    const u = ((i % segs) / segs) * TWO_PI;
    const v = (Math.floor(i / segs) / rings) * TWO_PI;
    const tr = 1.55 + 0.6 * Math.cos(v);
    torus[i3] = tr * Math.cos(u);
    torus[i3 + 1] = tr * Math.sin(u);
    torus[i3 + 2] = 0.6 * Math.sin(v);

    // 3. Double Helix
    const ha = t * TWO_PI * 4 + (i % 2) * Math.PI;
    const hj = (i % 5) * 0.05;
    helix[i3] = (1 + hj) * Math.cos(ha);
    helix[i3 + 1] = (t - 0.5) * 4;
    helix[i3 + 2] = (1 + hj) * Math.sin(ha);
  }

  return [sphere, torus, helix];
}

function StaticOrbFallback() {
  return (
    <svg
      viewBox="0 0 320 320"
      width="320"
      height="320"
      role="img"
      aria-label={SITE.hero.orbAriaLabel}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        opacity: 0.78,
      }}
    >
      <circle
        cx="160"
        cy="160"
        r="112"
        fill="none"
        stroke="#ece9e1"
        strokeWidth="1"
        strokeDasharray="2 7"
      />
      <ellipse
        cx="160"
        cy="160"
        rx="112"
        ry="46"
        fill="none"
        stroke="#ece9e1"
        strokeWidth="1"
        strokeDasharray="2 6"
      />
      <ellipse
        cx="160"
        cy="160"
        rx="46"
        ry="112"
        fill="none"
        stroke="#ff2b24"
        strokeWidth="1"
        strokeDasharray="2 8"
      />
      <circle cx="160" cy="48" r="3" fill="#ff2b24" />
      <circle cx="272" cy="160" r="2.5" fill="#ece9e1" />
      <circle cx="160" cy="272" r="2.5" fill="#ece9e1" />
    </svg>
  );
}

export function HeroOrbCanvas({
  className,
  onReady,
}: {
  className?: string;
  onReady?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const quality = await getWebGLQuality();
        if (cancelled) return;
        if (!quality.enableWebGL || quality.orbParticles === 0) {
          setFallback(true);
          onReady?.();
          return;
        }

        const THREE = await import('three');
        if (cancelled) return;

        ensureGsapPlugins();
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: false,
          powerPreference: 'default',
        });
        renderer.setPixelRatio(quality.dpr);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
        camera.position.z = 6.6;

        const count = quality.orbParticles;
        const shapes = buildShapes(count);
        const colors = new Float32Array(count * 3);
        const seeds = new Float32Array(count);

        for (let i = 0; i < count; i += 1) {
          const isAccent = i % 23 === 0;
          colors[i * 3] = isAccent ? 1.0 : 0.925;
          colors[i * 3 + 1] = isAccent ? 0.169 : 0.914;
          colors[i * 3 + 2] = isAccent ? 0.141 : 0.882;
          seeds[i] = Math.random();
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(shapes[0].slice(), 3));
        geometry.setAttribute('aFrom', new THREE.BufferAttribute(shapes[0].slice(), 3));
        geometry.setAttribute('aTo', new THREE.BufferAttribute(shapes[0].slice(), 3));
        geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

        const uniforms = {
          uProgress: { value: 0 },
          uTime: { value: 0 },
          uCalm: { value: calm ? 1 : 0 },
          uScroll: { value: 0 },
          uPixelRatio: { value: quality.dpr },
          uPointer: { value: new THREE.Vector2(99, 99) },
        };

        const material = new THREE.ShaderMaterial({
          vertexShader: ORB_VERTEX_SHADER,
          fragmentShader: ORB_FRAGMENT_SHADER,
          uniforms,
          transparent: true,
          depthWrite: false,
        });

        const points = new THREE.Points(geometry, material);
        scene.add(points);

        let shapeIdx = 0;
        let drag: [number, number] | null = null;
        let moved = 0;
        let ry = 0;
        let rx = 0.3;
        let vy = calm ? 0 : 0.003;
        let visible = true;
        let morphTween: gsap.core.Tween | null = null;

        const triggerMorph = () => {
          const fromIdx = shapeIdx;
          const nextIdx = (shapeIdx + 1) % shapes.length;
          shapeIdx = nextIdx;

          const fromAttr = geometry.getAttribute('aFrom') as BufferAttribute;
          const toAttr = geometry.getAttribute('aTo') as BufferAttribute;
          (fromAttr.array as Float32Array).set(shapes[fromIdx]!);
          (toAttr.array as Float32Array).set(shapes[nextIdx]!);
          fromAttr.needsUpdate = true;
          toAttr.needsUpdate = true;

          morphTween?.kill();
          uniforms.uProgress.value = 0;
          morphTween = gsap.to(uniforms.uProgress, {
            value: 1,
            duration: calm ? 0.01 : MOTION_DURATION.morph,
            ease: MOTION_EASE.inOut,
          });
        };

        const resize = () => {
          const w = Math.max(1, canvas.clientWidth);
          const h = Math.max(1, canvas.clientHeight);
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        resize();

        const onPointerDown = (e: PointerEvent) => {
          drag = [e.clientX, e.clientY];
          moved = 0;
          canvas.setPointerCapture(e.pointerId);
        };
        const onPointerMove = (e: PointerEvent) => {
          const rect = canvas.getBoundingClientRect();
          const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
          uniforms.uPointer.value.set(ndcX, ndcY);

          if (!drag) return;
          const dx = e.clientX - drag[0];
          const dy = e.clientY - drag[1];
          moved += Math.abs(dx) + Math.abs(dy);
          vy = dx * 0.006;
          rx += dy * 0.004;
          drag = [e.clientX, e.clientY];
        };
        const onPointerUp = () => {
          if (drag && moved < 6) triggerMorph();
          drag = null;
        };
        const onPointerLeave = () => {
          uniforms.uPointer.value.set(99, 99);
          drag = null;
        };
        const onKeyDown = (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerMorph();
          }
        };

        canvas.addEventListener('pointerdown', onPointerDown);
        canvas.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('pointercancel', onPointerUp);
        canvas.addEventListener('pointerleave', onPointerLeave);
        canvas.addEventListener('keydown', onKeyDown);
        window.addEventListener('resize', resize);

        const io = new IntersectionObserver(
          (entries) => {
            visible = entries[0]?.isIntersecting ?? true;
          },
          { threshold: 0.01 }
        );
        io.observe(canvas);

        const unsubscribe = subscribeToMasterTicker((timeSec) => {
          if (!visible) return;
          uniforms.uTime.value = timeSec;
          const scrollNorm = calm
            ? 0
            : Math.max(0, Math.min(1, window.scrollY / Math.max(1, window.innerHeight * 0.85)));
          uniforms.uScroll.value += (scrollNorm - uniforms.uScroll.value) * 0.1;
          const spinBoost = scrollNorm * 0.015;
          ry += vy + spinBoost;
          vy += ((calm ? 0 : 0.003) - vy) * 0.04;
          points.rotation.set(rx + uniforms.uScroll.value * 0.45, ry, uniforms.uScroll.value * 0.18);
          renderer.render(scene, camera);
        });

        onReady?.();

        cleanup = () => {
          morphTween?.kill();
          unsubscribe();
          io.disconnect();
          window.removeEventListener('resize', resize);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          canvas.removeEventListener('pointerleave', onPointerLeave);
          canvas.removeEventListener('keydown', onKeyDown);
          geometry.dispose();
          material.dispose();
          renderer.dispose();
        };
      } catch {
        if (!cancelled) {
          setFallback(true);
          onReady?.();
        }
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [onReady]);

  if (fallback) {
    return <StaticOrbFallback />;
  }

  return (
    <canvas
      ref={canvasRef}
      className={className}
      tabIndex={0}
      role="img"
      aria-label={SITE.hero.orbAriaLabel}
    />
  );
}
