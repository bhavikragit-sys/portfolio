'use client';

import { useEffect, useRef } from 'react';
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
  onWebGLFail: () => void;
  className?: string;
}

const HELIX_HEIGHT = 11.4;
const HELIX_RADIUS = 1.95;
const TURNS = 2.6;

export function HelixCanvas({
  weeks,
  filter,
  progressRef,
  onHoverRung,
  onWebGLFail,
  className,
}: HelixCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const filterRef = useRef<HelixFilter>(filter);

  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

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
        renderer.setPixelRatio(Math.min(quality.dpr, 2));

        const scene = new THREE.Scene();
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
        });
        group.add(new THREE.Line(axisGeo, axisMat));

        const count = weeks.length;
        const maxGh = Math.max(1, ...weeks.map((w) => w.github ?? 0));
        const maxLc = Math.max(1, ...weeks.map((w) => w.leetcode ?? 0));

        const sphereGeo = new THREE.SphereGeometry(1, 10, 10);
        const ghMat = new THREE.MeshBasicMaterial({
          color: 0x35f26a,
          transparent: true,
          opacity: 0.95,
        });
        const lcMat = new THREE.MeshBasicMaterial({
          color: 0xff2b24,
          transparent: true,
          opacity: 0.95,
        });

        const ghMesh = new THREE.InstancedMesh(sphereGeo, ghMat, count);
        const lcMesh = new THREE.InstancedMesh(sphereGeo, lcMat, count);
        group.add(ghMesh, lcMesh);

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

          const ghScale =
            w.github === null
              ? 0.055
              : w.github === 0
              ? 0.075
              : 0.095 + Math.sqrt(w.github / maxGh) * 0.22;
          dummy.position.set(gx, y, gz);
          dummy.scale.setScalar(ghScale);
          dummy.updateMatrix();
          ghMesh.setMatrixAt(i, dummy.matrix);

          const lcScale =
            w.leetcode === null
              ? 0.055
              : w.leetcode === 0
              ? 0.075
              : 0.095 + Math.sqrt(w.leetcode / maxLc) * 0.22;
          dummy.position.set(lx, y, lz);
          dummy.scale.setScalar(lcScale);
          dummy.updateMatrix();
          lcMesh.setMatrixAt(i, dummy.matrix);

          rungPositions[i * 6] = gx;
          rungPositions[i * 6 + 1] = y;
          rungPositions[i * 6 + 2] = gz;
          rungPositions[i * 6 + 3] = lx;
          rungPositions[i * 6 + 4] = y;
          rungPositions[i * 6 + 5] = lz;
        }
        ghMesh.instanceMatrix.needsUpdate = true;
        lcMesh.instanceMatrix.needsUpdate = true;

        const rungGeo = new THREE.BufferGeometry();
        rungGeo.setAttribute('position', new THREE.BufferAttribute(rungPositions, 3));
        const rungMat = new THREE.LineBasicMaterial({
          color: 0xece9e1,
          transparent: true,
          opacity: 0.14,
        });
        group.add(new THREE.LineSegments(rungGeo, rungMat));

        // Glowing active-time ring travelling down the vertical axis
        const ringGeo = new THREE.TorusGeometry(HELIX_RADIUS + 0.32, 0.02, 8, 64);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xece9e1,
          transparent: true,
          opacity: 0.25,
        });
        const scannerRing = new THREE.Mesh(ringGeo, ringMat);
        scannerRing.rotation.x = Math.PI / 2;
        group.add(scannerRing);

        // Raycaster for hover / tap tooltip inspection
        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        let visible = true;
        let smoothProgress = 0;
        let velocity = 0;

        const pickRung = (clientX: number, clientY: number) => {
          const rect = canvas.getBoundingClientRect();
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
              onHoverRung({
                week: wk,
                x: clientX - rect.left,
                y: clientY - rect.top,
              });
              return;
            }
          }
          onHoverRung(null);
        };

        const onPointerMove = (e: PointerEvent) => pickRung(e.clientX, e.clientY);
        const onPointerDown = (e: PointerEvent) => pickRung(e.clientX, e.clientY);
        const onPointerLeave = () => onHoverRung(null);

        const resize = () => {
          const w = Math.max(1, canvas.clientWidth);
          const h = Math.max(1, canvas.clientHeight);
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        resize();

        canvas.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('pointerdown', onPointerDown);
        canvas.addEventListener('pointerleave', onPointerLeave);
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
          const p = progressRef.current ?? 0;
          // Weighted spring-damped inertia so the helix coasts smoothly to rest
          const force = (p - smoothProgress) * 0.045;
          velocity = (velocity + force) * 0.82;
          smoothProgress += velocity;

          // Smoothly rotate helix & glide camera vertically through time
          group.rotation.y = smoothProgress * Math.PI * 2.4 + timeSec * 0.085;
          const scanY = HELIX_HEIGHT / 2 - smoothProgress * HELIX_HEIGHT;
          scannerRing.position.y = scanY;

          // Gentle focus tracking keeps the active band centred
          camera.position.y = scanY * 0.28;

          // Filter strand emphasis
          const f = filterRef.current;
          ghMat.opacity = f === 'leetcode' ? 0.12 : 0.96;
          lcMat.opacity = f === 'github' ? 0.12 : 0.96;
          rungMat.opacity = f === 'both' ? 0.15 : 0.05;

          renderer.render(scene, camera);
        });

        cleanup = () => {
          unsubscribe();
          io.disconnect();
          window.removeEventListener('resize', resize);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointerleave', onPointerLeave);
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
  }, [weeks, progressRef, onHoverRung, onWebGLFail]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
    />
  );
}
