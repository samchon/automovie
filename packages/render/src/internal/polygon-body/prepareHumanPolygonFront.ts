import type * as THREE from "three";

/**
 * Prepare a fast, zero-allocation frontmost `+Z` surface query over a static
 * indexed triangle mesh and its local bounds.
 *
 * Pre-packs each triangle's 2D `(x, y)` bounding box and origin-shifted
 * coordinates once so repeated queries avoid per-call vector/ray allocations
 * and skip triangles whose `(x, y)` projection excludes `(x, y)`.
 *
 * Uses Sven Woop, Carsten Benthin, Ingo Wald (2013), "Watertight Ray/Triangle
 * Intersection", JCGT 2(1):65-82, specialized for ray direction `(0, 0, +1)`,
 * matching `three.js` r187 `src/math/Ray.js:intersectTriangle` (MIT, three.js
 * authors) bit-for-bit.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the test of a ray against
 * a triangle
 */
export function prepareHumanPolygonFront(
  geometry: THREE.BufferGeometry,
  bounds: THREE.Box3,
): (x: number, y: number) => number | undefined {
  const oz: number = bounds.min.z - (bounds.max.z - bounds.min.z);
  const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const indices: THREE.BufferAttribute = geometry.getIndex()!;
  const triangleCount: number = (indices.count / 3) | 0;
  // Stride 13: minX, maxX, minY, maxY, akz, ax, ay, bkz, bx, by, ckz, cx, cy.
  const packed: Float64Array = new Float64Array(triangleCount * 13);
  for (let i: number = 0, o: number = 0; i < indices.count; i += 3, o += 13) {
    const ia: number = indices.getX(i);
    const ib: number = indices.getX(i + 1);
    const ic: number = indices.getX(i + 2);
    const az: number = positions.getZ(ia);
    const ax: number = positions.getX(ia);
    const ay: number = positions.getY(ia);
    const bz: number = positions.getZ(ib);
    const bx: number = positions.getX(ib);
    const by: number = positions.getY(ib);
    const cz: number = positions.getZ(ic);
    const cx: number = positions.getX(ic);
    const cy: number = positions.getY(ic);
    const minX: number = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx;
    const maxX: number = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
    const minY: number = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
    const maxY: number = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
    packed[o] = minX;
    packed[o + 1] = maxX;
    packed[o + 2] = minY;
    packed[o + 3] = maxY;
    packed[o + 4] = az - oz;
    packed[o + 5] = ax;
    packed[o + 6] = ay;
    packed[o + 7] = bz - oz;
    packed[o + 8] = bx;
    packed[o + 9] = by;
    packed[o + 10] = cz - oz;
    packed[o + 11] = cx;
    packed[o + 12] = cy;
  }
  const length: number = packed.length;
  return (x: number, y: number): number | undefined => {
    let front: number | undefined;
    for (let o: number = 0; o < length; o += 13) {
      if (
        x < packed[o]! ||
        x > packed[o + 1]! ||
        y < packed[o + 2]! ||
        y > packed[o + 3]!
      )
        continue;
      const ax: number = packed[o + 5]! - x;
      const ay: number = packed[o + 6]! - y;
      const bx: number = packed[o + 8]! - x;
      const by: number = packed[o + 9]! - y;
      const cx: number = packed[o + 11]! - x;
      const cy: number = packed[o + 12]! - y;
      const u: number = cx * by - cy * bx;
      const v: number = ax * cy - ay * cx;
      const w: number = bx * ay - by * ax;
      if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
      const det: number = u + v + w;
      if (det === 0) continue;
      const tScaled: number =
        u * packed[o + 4]! + v * packed[o + 7]! + w * packed[o + 10]!;
      if (det > 0 ? tScaled < 0 : tScaled > 0) continue;
      const hitZ: number = oz + tScaled / det;
      front = front === undefined ? hitZ : Math.max(front, hitZ);
    }
    return front;
  };
}
