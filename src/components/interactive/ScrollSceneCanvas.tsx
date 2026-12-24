'use client';

import { useEffect, useRef, useState } from 'react';
import { ensureGsapPlugins } from '@/lib/motion/gsap';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import { useIdleMount } from '@/lib/motion/idle';
import { getWebGLQuality } from '@/lib/webgl/quality';
import { buildStoryShapes } from '@/lib/webgl/story-shapes';
import {
  FIELD_FRAGMENT_SHADER,
  FIELD_VERTEX_SHADER,
  STORY_FRAGMENT_SHADER,
  STORY_VERTEX_SHADER,
} from '@/lib/webgl/scroll-scene-shaders';
import styles from './ScrollSceneCanvas.module.scss';

const STORY_LABELS = [
  '01 · orb',
  '02 · build',
  '03 · { }',
  '04 · helix',
  '05 · envelope',
] as const;

const SECTION_IDS = ['home', 'projects', 'about', 'journey', 'contact'] as const;

/**
 * Computes a continuous floating-point morph target [0.0 .. 4.0] mapped directly
 * to the vertical center of each section so every pixel scrolled flows seamlessly.
 */
function computeScrollMorphTarget(): number {
  const vh = Math.max(1, window.innerHeight);
  const viewCenter = window.scrollY + vh * 0.45;
  const centers: number[] = [];

  for (const id of SECTION_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    centers.push(rect.top + window.scrollY + rect.height * 0.45);
  }

  if (centers.length < 2) {
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - vh
    );
    return Math.max(0, Math.min(4, (window.scrollY / maxScroll) * 4));
  }

  if (viewCenter <= centers[0]!) return 0;
  const lastIdx = centers.length - 1;
  if (viewCenter >= centers[lastIdx]!) return lastIdx;

  for (let i = 0; i < lastIdx; i += 1) {
    const a = centers[i]!;
    const b = centers[i + 1]!;
    if (viewCenter >= a && viewCenter <= b) {
      return i + (viewCenter - a) / Math.max(1, b - a);
    }
  }
  return 0;
}

export function ScrollSceneCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ready = useIdleMount(900);
  const [labelIdx, setLabelIdx] = useState(0);

  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Turn off background particle story and dust lines completely on phones (< 768px)
    if (window.innerWidth < 768) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const quality = await getWebGLQuality();
        if (cancelled || !quality.enableWebGL) return;

        const THREE = await import('three');
        if (cancelled) return;

        ensureGsapPlugins();

        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: quality.tier >= 2,
          powerPreference: 'default',
        });
        const dpr = Math.min(quality.dpr, 1.75);
        renderer.setPixelRatio(dpr);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 80);
        camera.position.z = 10.5;

        // 1. Ambient depth dust field
        const fieldCount = quality.tier >= 2 ? 220 : 110;
        const fieldPos = new Float32Array(fieldCount * 3);
        const fieldSeed = new Float32Array(fieldCount);
        const fieldRed = new Float32Array(fieldCount);

        for (let i = 0; i < fieldCount; i += 1) {
          fieldPos[i * 3] = (Math.random() - 0.5) * 24;
          fieldPos[i * 3 + 1] = (Math.random() - 0.5) * 22;
          fieldPos[i * 3 + 2] = -2 - Math.random() * 14;
          fieldSeed[i] = Math.random();
          fieldRed[i] = i % 10 === 0 ? 1 : 0;
        }

        const fieldGeo = new THREE.BufferGeometry();
        fieldGeo.setAttribute('position', new THREE.BufferAttribute(fieldPos, 3));
        fieldGeo.setAttribute('aSeed', new THREE.BufferAttribute(fieldSeed, 1));
        fieldGeo.setAttribute('aIsRed', new THREE.BufferAttribute(fieldRed, 1));

        const fieldUniforms = {
          uTime: { value: 0 },
          uScroll: { value: 0 },
          uPixelRatio: { value: dpr },
          uPointer: { value: new THREE.Vector2(0, 0) },
        };

        const fieldMat = new THREE.ShaderMaterial({
          vertexShader: FIELD_VERTEX_SHADER,
          fragmentShader: FIELD_FRAGMENT_SHADER,
          uniforms: fieldUniforms,
          transparent: true,
          depthWrite: false,
        });

        scene.add(new THREE.Points(fieldGeo, fieldMat));

        // 2. CONTINUOUS 5-SHAPE SCROLL-SCRUBBED PARTICLE CLOUD
        const storyCount = quality.tier >= 2 ? 1650 : 900;
        const shapes = buildStoryShapes(storyCount);

        const storySeeds = new Float32Array(storyCount);
        const storyReds = new Float32Array(storyCount);
        for (let i = 0; i < storyCount; i += 1) {
          storySeeds[i] = Math.random();
          storyReds[i] = i % 19 === 0 ? 1 : 0;
        }

        const storyGeo = new THREE.BufferGeometry();
        storyGeo.setAttribute('position', new THREE.BufferAttribute(shapes.orb, 3));
        storyGeo.setAttribute('aS0', new THREE.BufferAttribute(shapes.orb, 3));
        storyGeo.setAttribute('aS1', new THREE.BufferAttribute(shapes.projects, 3));
        storyGeo.setAttribute('aS2', new THREE.BufferAttribute(shapes.braces, 3));
        storyGeo.setAttribute('aS3', new THREE.BufferAttribute(shapes.helix, 3));
        storyGeo.setAttribute('aS4', new THREE.BufferAttribute(shapes.envelope, 3));
        storyGeo.setAttribute('aSeed', new THREE.BufferAttribute(storySeeds, 1));
        storyGeo.setAttribute('aIsRed', new THREE.BufferAttribute(storyReds, 1));

        const storyUniforms = {
          uMorph: { value: 0 },
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uPixelRatio: { value: dpr },
          uPointer: { value: new THREE.Vector2(99, 99) },
        };

        const storyMat = new THREE.ShaderMaterial({
          vertexShader: STORY_VERTEX_SHADER,
          fragmentShader: STORY_FRAGMENT_SHADER,
          uniforms: storyUniforms,
          transparent: true,
          depthWrite: false,
        });

        const storyPoints = new THREE.Points(storyGeo, storyMat);
        scene.add(storyPoints);

        let targetMorph = computeScrollMorphTarget();
        let currentMorph = targetMorph;
        let lastRoundedIdx = Math.round(targetMorph);
        let pointerX = 0;
        let pointerY = 0;
        let smoothPx = 0;
        let smoothPy = 0;

        const onScroll = () => {
          targetMorph = computeScrollMorphTarget();
        };

        const onPointerMove = (e: PointerEvent) => {
          pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
          pointerY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
          storyUniforms.uPointer.value.set(pointerX, pointerY);
        };
        const onPointerLeave = () => {
          storyUniforms.uPointer.value.set(99, 99);
        };

        const resize = () => {
          const w = Math.max(1, window.innerWidth);
          const h = Math.max(1, window.innerHeight);
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();

          const isMobile = w <= 860;
          storyPoints.position.set(isMobile ? 0 : 4.2, isMobile ? 0.35 : 0.05, -0.5);
          storyPoints.scale.setScalar(isMobile ? 0.65 : 1.04);
          onScroll();
        };
        resize();

        window.addEventListener('resize', resize);
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        document.addEventListener('pointerleave', onPointerLeave);

        const unsubscribe = subscribeToMasterTicker((timeSec) => {
          // Silky damped fluid scrub directly tied to scroll position
          currentMorph += (targetMorph - currentMorph) * 0.068;
          smoothPx += (pointerX - smoothPx) * 0.055;
          smoothPy += (pointerY - smoothPy) * 0.055;

          const rounded = Math.max(0, Math.min(4, Math.round(currentMorph)));
          if (rounded !== lastRoundedIdx) {
            lastRoundedIdx = rounded;
            setLabelIdx(rounded);
          }

          fieldUniforms.uTime.value = timeSec;
          fieldUniforms.uScroll.value = currentMorph / 4;
          fieldUniforms.uPointer.value.set(smoothPx, smoothPy);

          storyUniforms.uMorph.value = currentMorph;
          storyUniforms.uTime.value = timeSec;

          // Smooth seamless handoff:
          // - Stay hidden at top of Hero across ALL viewports (scrollY < 80) so no ghost orb sits behind Hero buttons
          // - Fades in as Hero orb disperses (uMorph 0.14 -> 0.56)
          // - Fades cleanly out in #about (1.55 -> 2.45) so { } NEVER sits behind the code editor text
          // - Fades cleanly out in #contact (> 3.25) so envelope particles NEVER sit behind the contact form
          const scrollGate = Math.max(0, Math.min(1, (window.scrollY - 80) / 180));
          const handoff =
            scrollGate * Math.max(0, Math.min(1, (currentMorph - 0.14) / 0.42));
          const aboutDist = Math.abs(currentMorph - 2.0);
          const aboutHide = Math.max(0, Math.min(1, (aboutDist - 0.35) / 0.32));
          const contactHide = Math.max(0, Math.min(1, (3.42 - currentMorph) / 0.3));
          const targetOpacity = handoff * aboutHide * contactHide * 0.88;
          storyUniforms.uOpacity.value +=
            (targetOpacity - storyUniforms.uOpacity.value) * 0.12;

          // Smooth continuous 3D pose interpolation across every shape!
          const m = currentMorph;
          const isBuild = Math.max(0, 1 - Math.abs(m - 1));
          const isCam = Math.max(0, 1 - Math.abs(m - 3));
          const isMobile = window.innerWidth <= 860;

          const targetRotX = 0.06 + isBuild * 0.44 + isCam * 0.1;
          const targetRotY =
            Math.sin(timeSec * 0.38) * 0.22 +
            isBuild * 0.72 +
            isCam * -0.34 +
            m * 0.14;

          storyPoints.rotation.x = targetRotX - smoothPy * 0.2;
          storyPoints.rotation.y = targetRotY + smoothPx * 0.32;

          // Gentle fluid vertical glide while travelling between sections
          storyPoints.position.y =
            (isMobile ? 0.35 : 0.05) + Math.sin(m * Math.PI * 0.85) * 0.28;

          renderer.render(scene, camera);
        });

        cleanup = () => {
          unsubscribe();
          window.removeEventListener('resize', resize);
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('pointermove', onPointerMove);
          document.removeEventListener('pointerleave', onPointerLeave);
          fieldGeo.dispose();
          fieldMat.dispose();
          storyGeo.dispose();
          storyMat.dispose();
          renderer.dispose();
        };
      } catch {
        // Non-critical ambient layer fails gracefully
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [ready]);

  return (
    <>
      <div className={styles.layer} aria-hidden="true">
        <canvas ref={canvasRef} className={styles.canvas} />
      </div>
      <div
        className={styles.storyTag}
        style={{ opacity: labelIdx === 4 ? 0 : undefined }}
        aria-hidden="true"
      >
        <i />
        <span>{STORY_LABELS[labelIdx]}</span>
      </div>
    </>
  );
}
