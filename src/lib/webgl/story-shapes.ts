'use client';

function sampleLine(
  out: Float32Array,
  idx: number,
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  t: number,
  jitter = 0.04
): void {
  const i3 = idx * 3;
  out[i3] = x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter;
  out[i3 + 1] = y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter;
  out[i3 + 2] = z1 + (z2 - z1) * t + (Math.random() - 0.5) * jitter;
}

function pickWeighted<T extends readonly number[]>(
  edges: readonly T[],
  weightIdx: number,
  u: number
): T {
  let total = 0;
  for (const e of edges) total += e[weightIdx] ?? 1;
  let acc = 0;
  const target = u * total;
  for (const e of edges) {
    acc += e[weightIdx] ?? 1;
    if (target <= acc) return e;
  }
  return edges[edges.length - 1]!;
}

/**
 * Generates 5 crisp 3D point-cloud silhouettes for the continuous fluid One Particle Story:
 * 0: Orb (Fibonacci sphere matching Hero)
 * 1: Build Stack (3 isometric layered modules + corner nodes — universal for Projects/Work)
 * 2: { } Curly Braces (About / Code)
 * 3: Double Helix (Journey)
 * 4: Envelope (Contact)
 */
export function buildStoryShapes(count: number): {
  orb: Float32Array;
  projects: Float32Array;
  braces: Float32Array;
  helix: Float32Array;
  envelope: Float32Array;
} {
  const orb = new Float32Array(count * 3);
  const projects = new Float32Array(count * 3);
  const braces = new Float32Array(count * 3);
  const helix = new Float32Array(count * 3);
  const envelope = new Float32Array(count * 3);

  // ── 0. ORB (Fibonacci sphere matching Hero orb silhouette) ──
  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    const t = i / count;
    const y = 1 - 2 * t;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = i * 2.39996;
    orb[i3] = 1.65 * r * Math.cos(phi);
    orb[i3 + 1] = 1.65 * y;
    orb[i3 + 2] = 1.65 * r * Math.sin(phi);
  }

  // ── 1. PROJECTS: 3D Isometric Stacked Layers / Build Modules ──
  // 3 floating square module plates stacked along Y with crisp edges, inner grid ribs, and vertical corner pillars
  const layerEdges: [number, number, number, number, number, number, number][] = [];
  const half = 1.38;
  const levels = [-0.95, 0.0, 0.95];

  for (let li = 0; li < levels.length; li += 1) {
    const y = levels[li]!;
    // Outer square frame of each module layer
    layerEdges.push([-half, y, -half, half, y, -half, 1.0]);
    layerEdges.push([half, y, -half, half, y, half, 1.0]);
    layerEdges.push([half, y, half, -half, y, half, 1.0]);
    layerEdges.push([-half, y, half, -half, y, -half, 1.0]);
    // Subtle inner cross-hair / module subdivision lines
    layerEdges.push([-half, y, 0, half, y, 0, 0.55]);
    layerEdges.push([0, y, -half, 0, y, half, 0.55]);
    // Diagonal drafting tick on top layer for crisp "build/blueprint" read
    if (li === 2) {
      layerEdges.push([-half * 0.55, y, -half * 0.55, half * 0.55, y, -half * 0.55, 0.45]);
      layerEdges.push([-half * 0.55, y, half * 0.55, half * 0.55, y, half * 0.55, 0.45]);
    }
  }
  // Vertical corner anchor columns connecting the 3 layers
  const corners: [number, number][] = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  for (const [cx, cz] of corners) {
    layerEdges.push([cx, -0.95, cz, cx, 0.95, cz, 0.72]);
  }
  // Central floating core diamond above top plane (represents shipping/output)
  const coreY = 1.48;
  const cr = 0.28;
  layerEdges.push([0, coreY + cr, 0, cr, coreY, 0, 0.28]);
  layerEdges.push([cr, coreY, 0, 0, coreY - cr, 0, 0.28]);
  layerEdges.push([0, coreY - cr, 0, -cr, coreY, 0, 0.28]);
  layerEdges.push([-cr, coreY, 0, 0, coreY + cr, 0, 0.28]);

  for (let i = 0; i < count; i += 1) {
    const u = i / count;
    const e = pickWeighted(layerEdges, 6, u);
    const localT = (i * 0.6180339887) % 1;
    sampleLine(projects, i, e[0], e[1], e[2], e[3], e[4], e[5], localT, 0.045);
  }

  // ── 2. { } CURLY BRACES (Code / About) ──
  const bracePoint = (side: -1 | 1, s: number): [number, number, number] => {
    const y = (0.5 - s) * 3.1;
    let x = 0;
    if (s < 0.22) {
      const k = s / 0.22;
      x = 0.46 - 0.33 * Math.sin(k * Math.PI * 0.5);
    } else if (s < 0.44) {
      const k = (s - 0.22) / 0.22;
      x = 0.13 + Math.pow(k, 2) * 0.02;
    } else if (s < 0.5) {
      const k = (s - 0.44) / 0.06;
      x = 0.15 - 0.46 * k;
    } else if (s < 0.56) {
      const k = (s - 0.5) / 0.06;
      x = -0.31 + 0.46 * k;
    } else if (s < 0.78) {
      x = 0.13;
    } else {
      const k = (s - 0.78) / 0.22;
      x = 0.13 + 0.33 * (1 - Math.cos(k * Math.PI * 0.5));
    }
    const worldX = side === -1 ? -1.18 + x : 1.18 - x;
    return [worldX, y, 0];
  };

  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    const isLeft = i % 2 === 0;
    const s = ((i / 2) % (count / 2)) / (count / 2);
    const [bx, by] = bracePoint(isLeft ? -1 : 1, s);
    const ang = (i * 2.39996) % (Math.PI * 2);
    const thick = (i % 7 === 0 ? 0.11 : 0.07) * (0.4 + Math.random() * 0.6);
    braces[i3] = bx + Math.cos(ang) * thick;
    braces[i3 + 1] = by + Math.sin(ang) * thick * 0.45;
    braces[i3 + 2] = Math.sin(ang) * 0.28 + (Math.random() - 0.5) * 0.06;
  }

  // ── 3. DOUBLE HELIX (Journey) ──
  const rungCount = 16;
  const strandShare = Math.floor(count * 0.72);
  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    if (i < strandShare) {
      const t = i / strandShare;
      const side = i % 2 === 0 ? 0 : Math.PI;
      const angle = t * Math.PI * 2 * 2.4 + side;
      const r = 1.05;
      helix[i3] = Math.cos(angle) * r + (Math.random() - 0.5) * 0.05;
      helix[i3 + 1] = (0.5 - t) * 3.4 + (Math.random() - 0.5) * 0.05;
      helix[i3 + 2] = Math.sin(angle) * r + (Math.random() - 0.5) * 0.05;
    } else {
      const rIdx = (i - strandShare) % rungCount;
      const t = rIdx / (rungCount - 1);
      const angle = t * Math.PI * 2 * 2.4;
      const y = (0.5 - t) * 3.4;
      const u = ((i * 0.6180339887) % 1) * 2 - 1;
      helix[i3] = Math.cos(angle) * 1.05 * u;
      helix[i3 + 1] = y;
      helix[i3 + 2] = Math.sin(angle) * 1.05 * u;
    }
  }

  // ── 4. ENVELOPE (Contact) ──
  const envEdges: [number, number, number, number, number, number, number][] = [
    [-1.85, -1.15, 0.12, 1.85, -1.15, 0.12, 1.5],
    [-1.85, 1.15, 0.12, 1.85, 1.15, 0.12, 1.5],
    [-1.85, -1.15, 0.12, -1.85, 1.15, 0.12, 1.1],
    [1.85, -1.15, 0.12, 1.85, 1.15, 0.12, 1.1],
    [-1.85, -1.15, -0.18, 1.85, -1.15, -0.18, 0.8],
    [-1.85, 1.15, -0.18, 1.85, 1.15, -0.18, 0.8],
    [-1.85, -1.15, -0.18, -1.85, 1.15, -0.18, 0.6],
    [1.85, -1.15, -0.18, 1.85, 1.15, -0.18, 0.6],
    [-1.85, 1.15, 0.14, 0.0, -0.18, 0.36, 1.5],
    [1.85, 1.15, 0.14, 0.0, -0.18, 0.36, 1.5],
    [-1.85, -1.15, 0.12, -0.45, -0.02, 0.18, 0.7],
    [1.85, -1.15, 0.12, 0.45, -0.02, 0.18, 0.7],
  ];

  for (let i = 0; i < count; i += 1) {
    const u = i / count;
    const e = pickWeighted(envEdges, 6, u);
    const localT = (i * 0.6180339887) % 1;
    sampleLine(envelope, i, e[0], e[1], e[2], e[3], e[4], e[5], localT, 0.045);
  }

  return { orb, projects, braces, helix, envelope };
}
