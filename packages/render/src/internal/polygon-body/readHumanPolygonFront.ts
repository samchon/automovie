import type * as THREE from "three";

/**
 * Query the frontmost local triangle X for a face attachment at Y/Z. The
 * caller supplies the emitted indexed triangle geometry and its actual local
 * bounds. A +X ray starts behind those bounds, accepts either winding and
 * selects the greatest hit X. Nonfinite Y+Z or no hit returns undefined. The
 * query borrows the mesh and does not apply its posed placement again.
 *
 * Uses Sven Woop, Carsten Benthin, Ingo Wald (2013), "Watertight Ray/Triangle
 * Intersection", JCGT 2(1):65-82, specialized for ray direction `(+1, 0, 0)`,
 * matching `three.js` r187 `src/math/Ray.js:intersectTriangle` (MIT, three.js
 * authors) with zero per-call object allocations.
 */
export function readHumanPolygonFront(
  geometry: THREE.BufferGeometry,
  bounds: THREE.Box3,
  y: number,
  z: number,
): number | undefined {
  const ox: number = bounds.min.x - (bounds.max.x - bounds.min.x);
  const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const indices: THREE.BufferAttribute = geometry.getIndex()!;
  let front: number | undefined;
  for (let i: number = 0; i < indices.count; i += 3) {
    const ia: number = indices.getX(i);
    const ib: number = indices.getX(i + 1);
    const ic: number = indices.getX(i + 2);
    const aY: number = positions.getY(ia);
    const bY: number = positions.getY(ib);
    const cY: number = positions.getY(ic);
    const minY: number = aY < bY ? (aY < cY ? aY : cY) : bY < cY ? bY : cY;
    const maxY: number = aY > bY ? (aY > cY ? aY : cY) : bY > cY ? bY : cY;
    if (!(y >= minY && y <= maxY)) continue;
    const aZ: number = positions.getZ(ia);
    const bZ: number = positions.getZ(ib);
    const cZ: number = positions.getZ(ic);
    const minZ: number = aZ < bZ ? (aZ < cZ ? aZ : cZ) : bZ < cZ ? bZ : cZ;
    const maxZ: number = aZ > bZ ? (aZ > cZ ? aZ : cZ) : bZ > cZ ? bZ : cZ;
    if (!(z >= minZ && z <= maxZ)) continue;
    const ay: number = aY - y;
    const az: number = aZ - z;
    const by: number = bY - y;
    const bz: number = bZ - z;
    const cy: number = cY - y;
    const cz: number = cZ - z;
    const u: number = cy * bz - cz * by;
    const v: number = ay * cz - az * cy;
    const w: number = by * az - bz * ay;
    if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
    const det: number = u + v + w;
    if (det === 0) continue;
    const tScaled: number =
      u * (positions.getX(ia) - ox) +
      v * (positions.getX(ib) - ox) +
      w * (positions.getX(ic) - ox);
    if (det > 0 ? tScaled < 0 : tScaled > 0) continue;
    const hitX: number = ox + tScaled / det;
    front = front === undefined ? hitX : Math.max(front, hitX);
  }
  return front;
}
