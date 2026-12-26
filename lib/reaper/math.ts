import * as THREE from 'three';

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

/**
 * Computes welded/averaged vertex normals across coincident vertex positions.
 * Essential for crisp inverted-hull toon outlines on faceted/hard-edged meshes
 * so adjacent faces extrude seamlessly without cracking open at sharp edges.
 */
export function attachSmoothOutlineNormals(
  geometry: THREE.BufferGeometry,
): THREE.BufferGeometry {
  if (!geometry.attributes.normal) {
    geometry.computeVertexNormals();
  }
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const count = pos.count;

  const accum = new Map<string, [number, number, number]>();
  const keys: string[] = new Array(count);

  const quant = (v: number) => Math.round(v * 1000);
  for (let i = 0; i < count; i++) {
    const key = `${quant(pos.getX(i))},${quant(pos.getY(i))},${quant(pos.getZ(i))}`;
    keys[i] = key;
    const entry = accum.get(key);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);
    if (entry) {
      entry[0] += nx;
      entry[1] += ny;
      entry[2] += nz;
    } else {
      accum.set(key, [nx, ny, nz]);
    }
  }

  const outNormals = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const entry = accum.get(keys[i])!;
    const len = Math.hypot(entry[0], entry[1], entry[2]) || 1;
    outNormals[i * 3] = entry[0] / len;
    outNormals[i * 3 + 1] = entry[1] / len;
    outNormals[i * 3 + 2] = entry[2] / len;
  }

  geometry.setAttribute(
    'aOutlineNormal',
    new THREE.BufferAttribute(outNormals, 3),
  );
  return geometry;
}
