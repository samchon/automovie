import type * as THREE from "three";

/**
 * Query the frontmost local triangle Z for a face attachment at X/Y. The
 * caller supplies the emitted indexed triangle geometry and its actual local
 * bounds. A +Z ray starts behind those bounds, accepts either winding and
 * selects the greatest hit Z. No hit returns undefined. The
 * query borrows the mesh and does not apply its posed placement again.
 *
 * Uses Sven Woop, Carsten Benthin, Ingo Wald (2013), "Watertight Ray/Triangle
 * Intersection", JCGT 2(1):65-82, specialized for ray direction `(0, 0, +1)`,
 * matching `three.js` r187 `src/math/Ray.js:intersectTriangle` (MIT, three.js
 * authors) with zero per-call object allocations.
 */
export function readHumanPolygonFront(
  geometry: THREE.BufferGeometry,
  bounds: THREE.Box3,
  x: number,
  y: number,
): number | undefined {
  const oz: number = bounds.min.z - (bounds.max.z - bounds.min.z);
  const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const indices: THREE.BufferAttribute = geometry.getIndex()!;
  let front: number | undefined;
  for (let i: number = 0; i < indices.count; i += 3) {
    const ia: number = indices.getX(i);
    const ib: number = indices.getX(i + 1);
    const ic: number = indices.getX(i + 2);
    const aX: number = positions.getX(ia);
    const bX: number = positions.getX(ib);
    const cX: number = positions.getX(ic);
    const minX: number = aX < bX ? (aX < cX ? aX : cX) : bX < cX ? bX : cX;
    const maxX: number = aX > bX ? (aX > cX ? aX : cX) : bX > cX ? bX : cX;
    if (x < minX || x > maxX) continue;
    const aY: number = positions.getY(ia);
    const bY: number = positions.getY(ib);
    const cY: number = positions.getY(ic);
    const minY: number = aY < bY ? (aY < cY ? aY : cY) : bY < cY ? bY : cY;
    const maxY: number = aY > bY ? (aY > cY ? aY : cY) : bY > cY ? bY : cY;
    if (y < minY || y > maxY) continue;
    const ax: number = aX - x;
    const ay: number = aY - y;
    const bx: number = bX - x;
    const by: number = bY - y;
    const cx: number = cX - x;
    const cy: number = cY - y;
    const u: number = cx * by - cy * bx;
    const v: number = ax * cy - ay * cx;
    const w: number = bx * ay - by * ax;
    if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
    const det: number = u + v + w;
    if (det === 0) continue;
    const tScaled: number =
      u * (positions.getZ(ia) - oz) +
      v * (positions.getZ(ib) - oz) +
      w * (positions.getZ(ic) - oz);
    if (det > 0 ? tScaled < 0 : tScaled > 0) continue;
    const hitZ: number = oz + tScaled / det;
    front = front === undefined ? hitZ : Math.max(front, hitZ);
  }
  return front;
}
