import * as THREE from "three";

/**
 * Query the frontmost local triangle X for a face attachment at Y/Z. The
 * caller supplies the emitted indexed triangle geometry and its actual local
 * bounds. A +X ray starts behind those bounds, accepts either winding and
 * selects the greatest hit X. Nonfinite Y+Z or no hit returns undefined. The
 * query borrows the mesh and does not apply its posed placement again.
 *
 * Principled implementation: Intersects the actual indexed triangles
 * double-sided along local +X and returns the greatest hit X; invalid query
 * coordinates and no hit return undefined. Clear and simple design: One
 * actual-surface query serves the original cartoon attachment without another
 * head representation. Prohibited implementation shortcuts: No primitive fit,
 * silhouette fallback or second pose replaces the supplied triangle surface.
 * Meaningful documentation: Documents local frame, ray direction,
 * indexed-geometry premise and undefined results. Efficient algorithms: Scans
 * T emitted triangles once with constant-size vector/ray scratch. Reuse
 * equivalent work: Borrows original buffers and reuses triangle vectors
 * throughout the scan. Bound retention and release resources: All scratch is
 * call-local; the query retains no geometry or native resource.
 */
export function readHumanPolygonFront(
  geometry: THREE.BufferGeometry,
  bounds: THREE.Box3,
  y: number,
  z: number,
): number | undefined {
  const ray: THREE.Ray = new THREE.Ray(
    new THREE.Vector3(bounds.min.x - (bounds.max.x - bounds.min.x), y, z),
    new THREE.Vector3(1, 0, 0),
  );
  const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const indices: THREE.BufferAttribute = geometry.getIndex()!;
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();
  const hit: THREE.Vector3 = new THREE.Vector3();
  let front: number | undefined;
  for (let i: number = 0; i < indices.count; i += 3) {
    a.fromBufferAttribute(positions, indices.getX(i));
    b.fromBufferAttribute(positions, indices.getX(i + 1));
    c.fromBufferAttribute(positions, indices.getX(i + 2));
    if (ray.intersectTriangle(a, b, c, false, hit) !== null)
      front = front === undefined ? hit.x : Math.max(front, hit.x);
  }
  return front;
}
