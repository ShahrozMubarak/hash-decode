export function clamp(x: number, min: number, max: number): number {
  return x < min ? min : x > max ? max : x;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function srgbChannelToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function hexToLinearRgb(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    srgbChannelToLinear(r),
    srgbChannelToLinear(g),
    srgbChannelToLinear(b),
  ];
}

/**
 * Piecewise Cubic Hermite Interpolating Polynomial (PCHIP) — monotone-preserving,
 * overshoot-free smooth spline matching scipy.interpolate.PchipInterpolator.
 */
export class PchipSpline {
  private readonly xs: number[];
  private readonly ys: number[];
  private readonly ms: number[];

  constructor(xs: number[], ys: number[]) {
    if (xs.length !== ys.length || xs.length < 2) {
      throw new Error('PchipSpline requires at least 2 matching x/y points');
    }
    this.xs = xs.slice();
    this.ys = ys.slice();
    const n = xs.length;
    const h: number[] = new Array(n - 1);
    const delta: number[] = new Array(n - 1);
    for (let i = 0; i < n - 1; i++) {
      h[i] = xs[i + 1] - xs[i];
      delta[i] = (ys[i + 1] - ys[i]) / h[i];
    }

    const m: number[] = new Array(n).fill(0);
    if (n === 2) {
      m[0] = delta[0];
      m[1] = delta[0];
    } else {
      for (let i = 1; i < n - 1; i++) {
        if (delta[i - 1] * delta[i] <= 0) {
          m[i] = 0;
        } else {
          const w1 = 2 * h[i] + h[i - 1];
          const w2 = h[i] + 2 * h[i - 1];
          m[i] = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i]);
        }
      }
      // Endpoint slopes (non-centered three-point shape-preserving formula)
      m[0] = PchipSpline.endpointSlope(h[0], h[1], delta[0], delta[1]);
      m[n - 1] = PchipSpline.endpointSlope(
        h[n - 2],
        h[n - 3],
        delta[n - 2],
        delta[n - 3],
      );
    }
    this.ms = m;
  }

  private static endpointSlope(
    h0: number,
    h1: number,
    d0: number,
    d1: number,
  ): number {
    let d = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
    if (Math.sign(d) !== Math.sign(d0)) {
      d = 0;
    } else if (
      Math.sign(d0) !== Math.sign(d1) &&
      Math.abs(d) > Math.abs(3 * d0)
    ) {
      d = 3 * d0;
    }
    return d;
  }

  eval(x: number): number {
    const xs = this.xs;
    const ys = this.ys;
    const ms = this.ms;
    const n = xs.length;
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];

    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xs[mid] <= x) lo = mid;
      else hi = mid;
    }

    const h = xs[lo + 1] - xs[lo];
    const t = (x - xs[lo]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    return (
      h00 * ys[lo] + h10 * h * ms[lo] + h01 * ys[lo + 1] + h11 * h * ms[lo + 1]
    );
  }
}

export interface ManifoldReport {
  vertexCount: number;
  triangleCount: number;
  connectedComponents: number;
  boundaryEdges: number;
  nonManifoldEdges: number;
  degenerateTriangles: number;
  signedVolume: number;
  isWatertight: boolean;
}

/**
 * Verifies closed 2-manifold watertightness, single connected component,
 * non-degenerate faces, and outward orientation (positive signed volume).
 */
export function validateWatertightManifold(
  positions: Float32Array,
  indices: Uint16Array | Uint32Array,
): ManifoldReport {
  const vertexCount = positions.length / 3;
  const triangleCount = indices.length / 3;

  // Count undirected edges and verify each appears exactly twice
  const edgeCounts = new Map<number, number>();
  // Union-Find for connected components
  const parent = new Int32Array(vertexCount);
  for (let i = 0; i < vertexCount; i++) parent[i] = i;

  const find = (x: number): number => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    let cur = x;
    while (parent[cur] !== r) {
      const next = parent[cur];
      parent[cur] = r;
      cur = next;
    }
    return r;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  let degenerateTriangles = 0;
  let signedVolume6 = 0;

  for (let t = 0; t < triangleCount; t++) {
    const i0 = indices[t * 3];
    const i1 = indices[t * 3 + 1];
    const i2 = indices[t * 3 + 2];

    if (i0 === i1 || i1 === i2 || i2 === i0) {
      degenerateTriangles++;
      continue;
    }

    union(i0, i1);
    union(i1, i2);

    const edges: [number, number][] = [
      [i0, i1],
      [i1, i2],
      [i2, i0],
    ];
    for (const [a, b] of edges) {
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const key = lo * vertexCount + hi;
      edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
    }

    const ax = positions[i0 * 3];
    const ay = positions[i0 * 3 + 1];
    const az = positions[i0 * 3 + 2];
    const bx = positions[i1 * 3];
    const by = positions[i1 * 3 + 1];
    const bz = positions[i1 * 3 + 2];
    const cx = positions[i2 * 3];
    const cy = positions[i2 * 3 + 1];
    const cz = positions[i2 * 3 + 2];

    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const acx = cx - ax;
    const acy = cy - ay;
    const acz = cz - az;
    const crx = aby * acz - abz * acy;
    const cry = abz * acx - abx * acz;
    const crz = abx * acy - aby * acx;
    const area2 = Math.hypot(crx, cry, crz);
    if (area2 < 1e-12) degenerateTriangles++;

    // Signed volume contribution: dot(a, cross(b, c)) / 6
    const bcx = by * cz - bz * cy;
    const bcy = bz * cx - bx * cz;
    const bcz = bx * cy - by * cx;
    signedVolume6 += ax * bcx + ay * bcy + az * bcz;
  }

  let boundaryEdges = 0;
  let nonManifoldEdges = 0;
  for (const count of edgeCounts.values()) {
    if (count === 1) boundaryEdges++;
    else if (count !== 2) nonManifoldEdges++;
  }

  const roots = new Set<number>();
  for (let i = 0; i < vertexCount; i++) {
    roots.add(find(i));
  }

  const signedVolume = signedVolume6 / 6;
  const isWatertight =
    roots.size === 1 &&
    boundaryEdges === 0 &&
    nonManifoldEdges === 0 &&
    degenerateTriangles === 0 &&
    signedVolume > 0;

  return {
    vertexCount,
    triangleCount,
    connectedComponents: roots.size,
    boundaryEdges,
    nonManifoldEdges,
    degenerateTriangles,
    signedVolume,
    isWatertight,
  };
}
