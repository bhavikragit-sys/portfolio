'use client';

import { useEffect, useRef, useState } from 'react';
import type { WeeklyRung } from '@/lib/journey/types';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import { getWebGLQuality } from '@/lib/webgl/quality';

export type HelixFilter = 'both' | 'github' | 'leetcode';

export interface SelectedRungInfo {
  week: WeeklyRung;
  x: number;
  y: number;
}

interface HelixCanvasProps {
  weeks: readonly WeeklyRung[];
  filter: HelixFilter;
  progressRef: React.RefObject<number>;
  onHoverRung: (info: SelectedRungInfo | null) => void;
  onPinRung?: (info: SelectedRungInfo | null) => void;
  onReady?: () => void;
  onWebGLFail: () => void;
  className?: string;
}

const HELIX_HEIGHT = 11.4;
const HELIX_RADIUS = 1.95;
const TURNS = 2.6;

function computeLogScale(val: number | null, logMax: number): number {
  if (val === null) return 0.058;
  if (val <= 0) return 0.072;
  const ratio = Math.min(1, Math.log1p(val) / Math.max(0.001, logMax));
  return 0.095 + ratio * 0.175;
}

export function HelixCanvas({
  weeks,
  filter,
  progressRef,
  onHoverRung,
  onPinRung,
  onReady,
  onWebGLFail,
  className,
}: HelixCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const filterRef = useRef<HelixFilter>(filter);
  const onHoverRef = useRef(onHoverRung);
  const onPinRef = useRef(onPinRung);
  const onReadyRef = useRef(onReady);
  const [sceneEpoch, setSceneEpoch] = useState(0);

  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  useEffect(() => {
    onHoverRef.current = onHoverRung;
  }, [onHoverRung]);

  useEffect(() => {
    onPinRef.current = onPinRung;
  }, [onPinRung]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !Array.isArray(weeks) || weeks.length === 0) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const quality = await getWebGLQuality();
        if (cancelled) return;
        if (!quality.enableWebGL) {
          onWebGLFail();
          return;
        }

        const THREE = await import('three');
        if (cancelled) return;

        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: quality.tier >= 2,
          powerPreference: 'default',
        });

        const getSafeDpr = () =>
          Math.min(window.devicePixelRatio || quality.dpr || 1, 2);
        let currentDpr = getSafeDpr();
        renderer.setPixelRatio(currentDpr);

        const scene = new THREE.Scene();
        // Subtle depth fog matching #080808 makes front-facing dots pop cleanly
        scene.fog = new THREE.Fog(0x080808, 10.2, 18.5);

        const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 60);
        camera.position.set(0, 0, 12.2);

        const group = new THREE.Group();
        scene.add(group);

        // Central vertical axis line
        const axisGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, HELIX_HEIGHT / 2 + 0.5, 0),
          new THREE.Vector3(0, -HELIX_HEIGHT / 2 - 0.5, 0),
        ]);
        const axisMat = new THREE.LineBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.14,
          fog: true,
        });
        group.add(new THREE.Line(axisGeo, axisMat));

        const count = weeks.length;
        const maxGh = Math.max(1, ...weeks.map((w) => w.github ?? 0));
        const maxLc = Math.max(1, ...weeks.map((w) => w.leetcode ?? 0));
        const logMaxGh = Math.log1p(maxGh);
        const logMaxLc = Math.log1p(maxLc);

        const sphereGeo = new THREE.SphereGeometry(1, 10, 10);
        // Base white material lets per-instance colors differentiate null vs active dots
        const ghMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.96,
          fog: true,
        });
        const lcMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.96,
          fog: true,
        });

        const ghMesh = new THREE.InstancedMesh(sphereGeo, ghMat, count);
        const lcMesh = new THREE.InstancedMesh(sphereGeo, lcMat, count);
        group.add(ghMesh, lcMesh);

        const ghColor = new THREE.Color(0x35f26a);
        const lcColor = new THREE.Color(0xff2b24);
        const ghZeroColor = new THREE.Color(0x1f6e38);
        const lcZeroColor = new THREE.Color(0x7a1f1c);
        const mutedNullColor = new THREE.Color(0x52504c);

        const rungPositions = new Float32Array(count * 6);
        const dummy = new THREE.Object3D();

        for (let i = 0; i < count; i += 1) {
          const w = weeks[i]!;
          const frac = count > 1 ? i / (count - 1) : 0;
          // Oldest at top (+height/2) -> newest at bottom (-height/2)
          const y = HELIX_HEIGHT / 2 - frac * HELIX_HEIGHT;
          const angle = frac * Math.PI * 2 * TURNS;

          const gx = Math.cos(angle) * HELIX_RADIUS;
          const gz = Math.sin(angle) * HELIX_RADIUS;
          const lx = Math.cos(angle + Math.PI) * HELIX_RADIUS;
          const lz = Math.sin(angle + Math.PI) * HELIX_RADIUS;

          dummy.position.set(gx, y, gz);
          dummy.scale.setScalar(computeLogScale(w.github, logMaxGh));
          dummy.updateMatrix();
          ghMesh.setMatrixAt(i, dummy.matrix);
          ghMesh.setColorAt(
            i,
            w.github === null
              ? mutedNullColor
              : w.github === 0
              ? ghZeroColor
              : ghColor
          );

          dummy.position.set(lx, y, lz);
          dummy.scale.setScalar(computeLogScale(w.leetcode, logMaxLc));
          dummy.updateMatrix();
          lcMesh.setMatrixAt(i, dummy.matrix);
          lcMesh.setColorAt(
            i,
            w.leetcode === null
              ? mutedNullColor
              : w.leetcode === 0
              ? lcZeroColor
              : lcColor
          );

          rungPositions[i * 6] = gx;
          rungPositions[i * 6 + 1] = y;
          rungPositions[i * 6 + 2] = gz;
          rungPositions[i * 6 + 3] = lx;
          rungPositions[i * 6 + 4] = y;
          rungPositions[i * 6 + 5] = lz;
        }
        ghMesh.instanceMatrix.needsUpdate = true;
        lcMesh.instanceMatrix.needsUpdate = true;
        if (ghMesh.instanceColor) ghMesh.instanceColor.needsUpdate = true;
        if (lcMesh.instanceColor) lcMesh.instanceColor.needsUpdate = true;

        const rungGeo = new THREE.BufferGeometry();
        rungGeo.setAttribute('position', new THREE.BufferAttribute(rungPositions, 3));
        const rungMat = new THREE.LineBasicMaterial({
          color: 0xece9e1,
          transparent: true,
          opacity: 0.16,
          fog: true,
        });
        group.add(new THREE.LineSegments(rungGeo, rungMat));

        // Glowing active-time ring travelling down the vertical axis
        const ringGeo = new THREE.TorusGeometry(HELIX_RADIUS + 0.32, 0.022, 8, 64);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xece9e1,
          transparent: true,
          opacity: 0.28,
          fog: true,
        });
        const scannerRing = new THREE.Mesh(ringGeo, ringMat);
        scannerRing.rotation.x = Math.PI / 2;
        group.add(scannerRing);

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const container = canvas.parentElement ?? canvas;

        let visible = true;
        let hasSize = false;
        let contextLost = false;
        let lastWidth = 0;
        let lastHeight = 0;
        let lastTimeSec = 0;
        let smoothProgress = progressRef.current ?? 0;
        let velocity = 0;
        let ghOpacity = 0.96;
        let lcOpacity = 0.96;
        let rungOpacity = 0.16;
        let unsubscribe: (() => void) | null = null;
        let readyFired = false;

        const renderFrame = (timeSec: number) => {
          if (cancelled || contextLost || !hasSize) return;
          lastTimeSec = timeSec;

          const p = progressRef.current ?? 0;
          // Weighted spring-damped inertia so the helix coasts smoothly to rest
          const force = (p - smoothProgress) * 0.045;
          velocity = (velocity + force) * 0.82;
          smoothProgress += velocity;

          group.rotation.y = smoothProgress * Math.PI * 2.4 + timeSec * 0.085;
          const scanY = HELIX_HEIGHT / 2 - smoothProgress * HELIX_HEIGHT;
          scannerRing.position.y = scanY;
          camera.position.y = scanY * 0.28;

          // Smooth opacity lerp on filter transitions
          const f = filterRef.current;
          const targetGh = f === 'leetcode' ? 0.12 : 0.96;
          const targetLc = f === 'github' ? 0.12 : 0.96;
          const targetRung = f === 'both' ? 0.16 : 0.05;
          ghOpacity += (targetGh - ghOpacity) * 0.14;
          lcOpacity += (targetLc - lcOpacity) * 0.14;
          rungOpacity += (targetRung - rungOpacity) * 0.14;
          ghMat.opacity = ghOpacity;
          lcMat.opacity = lcOpacity;
          rungMat.opacity = rungOpacity;

          renderer.render(scene, camera);
        };

        const startTicker = () => {
          if (unsubscribe || cancelled || contextLost || document.hidden) return;
          unsubscribe = subscribeToMasterTicker((timeSec) => {
            if (!visible || !hasSize || contextLost) return;
            renderFrame(timeSec);
          });
        };

        const stopTicker = () => {
          if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
          }
        };

        const resize = (forceRender = true) => {
          if (cancelled || contextLost) return;
          const rect = container.getBoundingClientRect();
          const w = Math.round(canvas.clientWidth || rect.width);
          const h = Math.round(canvas.clientHeight || rect.height);

          // Ignore zero-dimension updates so toggling DevTools / mobile hide
          // never resets the renderer to 1x1 or wipes the canvas.
          if (w <= 0 || h <= 0) {
            hasSize = false;
            return;
          }

          const dpr = getSafeDpr();
          const sizeChanged = w !== lastWidth || h !== lastHeight || dpr !== currentDpr;

          hasSize = true;
          if (sizeChanged) {
            lastWidth = w;
            lastHeight = h;
            currentDpr = dpr;
            renderer.setPixelRatio(currentDpr);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            if (readyFired) onReadyRef.current?.();
          }

          if (forceRender) {
            renderFrame(lastTimeSec);
          }

          if (!readyFired) {
            readyFired = true;
            onReadyRef.current?.();
          }
        };

        const hitTest = (
          clientX: number,
          clientY: number
        ): SelectedRungInfo | null => {
          if (!hasSize || contextLost) return null;
          const rect = canvas.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return null;

          pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
          raycaster.setFromCamera(pointer, camera);

          const targets =
            filterRef.current === 'github'
              ? [ghMesh]
              : filterRef.current === 'leetcode'
              ? [lcMesh]
              : [ghMesh, lcMesh];
          const hits = raycaster.intersectObjects(targets, false);
          const first = hits[0];
          if (first && typeof first.instanceId === 'number') {
            const wk = weeks[first.instanceId];
            if (wk) {
              return {
                week: wk,
                x: clientX - rect.left,
                y: clientY - rect.top,
              };
            }
          }
          return null;
        };

        const onPointerMove = (e: PointerEvent) => {
          onHoverRef.current(hitTest(e.clientX, e.clientY));
        };

        const onPointerDown = (e: PointerEvent) => {
          const hit = hitTest(e.clientX, e.clientY);
          if (onPinRef.current) {
            onPinRef.current(hit);
          } else {
            onHoverRef.current(hit);
          }
        };

        const onPointerLeave = () => onHoverRef.current(null);
        const onWindowResize = () => resize(true);

        const onVisibilityChange = () => {
          if (document.hidden) {
            stopTicker();
            return;
          }
          if (contextLost) return;
          const rect = container.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            visible = rect.bottom > 0 && rect.top < window.innerHeight;
          }
          resize(true);
          startTicker();
        };

        const onContextLost = (e: Event) => {
          e.preventDefault();
          contextLost = true;
          stopTicker();
        };

        const onContextRestored = () => {
          contextLost = false;
          setSceneEpoch((prev) => prev + 1);
        };

        const ro = new ResizeObserver(() => resize(true));
        ro.observe(container);

        const io = new IntersectionObserver(
          (entries) => {
            const nowVisible = entries[0]?.isIntersecting ?? false;
            visible = nowVisible;
            if (nowVisible && !document.hidden && !contextLost) {
              resize(true);
              startTicker();
            }
          },
          { threshold: 0.01 }
        );
        io.observe(container);

        resize(true);
        startTicker();

        canvas.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('pointerdown', onPointerDown);
        canvas.addEventListener('pointerleave', onPointerLeave);
        canvas.addEventListener('webglcontextlost', onContextLost, false);
        canvas.addEventListener('webglcontextrestored', onContextRestored, false);
        window.addEventListener('resize', onWindowResize);
        document.addEventListener('visibilitychange', onVisibilityChange);

        cleanup = () => {
          stopTicker();
          ro.disconnect();
          io.disconnect();
          window.removeEventListener('resize', onWindowResize);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointerleave', onPointerLeave);
          canvas.removeEventListener('webglcontextlost', onContextLost, false);
          canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
          axisGeo.dispose();
          axisMat.dispose();
          sphereGeo.dispose();
          ghMat.dispose();
          lcMat.dispose();
          rungGeo.dispose();
          rungMat.dispose();
          ringGeo.dispose();
          ringMat.dispose();
          renderer.dispose();
        };
      } catch {
        if (!cancelled) onWebGLFail();
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [weeks, progressRef, onWebGLFail, sceneEpoch]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      data-no-cursor-trail="true"
      aria-hidden="true"
    />
  );
}
