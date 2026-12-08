import type * as THREE from "three";

/**
 * Prepare a fast, zero-allocation frontmost `+X` surface query over a static
 * indexed triangle mesh and its local bounds.
 *
 * Pre-packs each triangle's 2D `(y, z)` bounding box and origin-shifted
 * coordinates once so repeated queries avoid per-call vector/ray allocations
 * and skip triangles whose `(y, z)` projection excludes `(y, z)`.
 *
 * Uses Sven Woop, Carsten Benthin, Ingo Wald (2013), "Watertight Ray/Triangle
 * Intersection", JCGT 2(1):65-82, specialized for ray direction `(+1, 0, 0)`,
 * matching `three.js` r187 `src/math/Ray.js:intersectTriangle` (MIT, three.js
 * authors) bit-for-bit.
 */
export function prepareHumanPolygonFront(
  geometry: THREE.BufferGeometry,
  bounds: THREE.Box3,
): (y: number, z: number) => number | undefined {
  const ox: number = bounds.min.x - (bounds.max.x - bounds.min.x);
  const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const indices: THREE.BufferAttribute = geometry.getIndex()!;
  const triangleCount: number = (indices.count / 3) | 0;
  // Stride 13: minY, maxY, minZ, maxZ, akz, ay, az, bkz, by, bz, ckz, cy, cz.
  const packed: Float64Array = new Float64Array(triangleCount * 13);
  for (let i: number = 0, o: number = 0; i < indices.count; i += 3, o += 13) {
    const ia: number = indices.getX(i);
    const ib: number = indices.getX(i + 1);
    const ic: number = indices.getX(i + 2);
    const ax: number = positions.getX(ia);
    const ay: number = positions.getY(ia);
    const az: number = positions.getZ(ia);
    const bx: number = positions.getX(ib);
    const by: number = positions.getY(ib);
    const bz: number = positions.getZ(ib);
    const cx: number = positions.getX(ic);
    const cy: number = positions.getY(ic);
    const cz: number = positions.getZ(ic);
    const minY: number = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
    const maxY: number = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
    const minZ: number = az < bz ? (az < cz ? az : cz) : bz < cz ? bz : cz;
    const maxZ: number = az > bz ? (az > cz ? az : cz) : bz > cz ? bz : cz;
    packed[o] = minY;
    packed[o + 1] = maxY;
    packed[o + 2] = minZ;
    packed[o + 3] = maxZ;
    packed[o + 4] = ax - ox;
    packed[o + 5] = ay;
    packed[o + 6] = az;
    packed[o + 7] = bx - ox;
    packed[o + 8] = by;
    packed[o + 9] = bz;
    packed[o + 10] = cx - ox;
    packed[o + 11] = cy;
    packed[o + 12] = cz;
  }
  const length: number = packed.length;
  return (y: number, z: number): number | undefined => {
    let front: number | undefined;
    for (let o: number = 0; o < length; o += 13) {
      if (
        !(
          y >= packed[o]! &&
          y <= packed[o + 1]! &&
          z >= packed[o + 2]! &&
          z <= packed[o + 3]!
        )
      )
        continue;
      const ay: number = packed[o + 5]! - y;
      const az: number = packed[o + 6]! - z;
      const by: number = packed[o + 8]! - y;
      const bz: number = packed[o + 9]! - z;
      const cy: number = packed[o + 11]! - y;
      const cz: number = packed[o + 12]! - z;
      const u: number = cy * bz - cz * by;
      const v: number = ay * cz - az * cy;
      const w: number = by * az - bz * ay;
      if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
      const det: number = u + v + w;
      if (det === 0) continue;
      const tScaled: number =
        u * packed[o + 4]! + v * packed[o + 7]! + w * packed[o + 10]!;
      if (det > 0 ? tScaled < 0 : tScaled > 0) continue;
      const hitX: number = ox + tScaled / det;
      front = front === undefined ? hitX : Math.max(front, hitX);
    }
    return front;
  };
}
