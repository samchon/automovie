import * as THREE from "three";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import { skinGpuRelativeError } from "../skeletal-pose/skinGpuRelativeError";

/**
 * Enclose every phase of a baked clip on the tier's own geometry, once.
 *
 * Each row carries just the vertices that give it a positive weight. The
 * shader blends adjacent affine images, then adds the four weighted images.
 * Their normalized sum is inside the union's box. Scale that box by the
 * range of the stored weight sums, which can round away from one.
 *
 * Cost is linear in vertex influences and baked matrices. The display
 * rounding allowance uses absolute products before cancellation.
 */
export function boundFormationCycle(
  geometry: THREE.BufferGeometry,
  cycle: IAutoMovieRenderFormationClip,
): void {
  const positions = geometry.getAttribute("position");
  const rows = geometry.getAttribute("automovieRows");
  const shares = geometry.getAttribute("automovieShares");
  const points: Map<number, THREE.Box3> = new Map();
  const point: THREE.Vector3 = new THREE.Vector3();
  let least: number = 1;
  let most: number = 1;
  for (let i: number = 0; i < positions.count; ++i) {
    point.fromBufferAttribute(positions, i);
    let total: number = 0;
    for (let j: number = 0; j < shares.itemSize; ++j) {
      const share: number = shares.getComponent(i, j);
      if (share <= 0) continue;
      total += share;
      const row: number = rows.getComponent(i, j);
      let box: THREE.Box3 | undefined = points.get(row);
      if (box === undefined) {
        box = new THREE.Box3();
        points.set(row, box);
      }
      box.expandByPoint(point);
    }
    least = Math.min(least, total);
    most = Math.max(most, total);
  }
  geometry.computeBoundingBox();
  const box: THREE.Box3 = geometry.boundingBox!;
  let magnitude: number = 0;
  for (const { matrices, samples } of cycle.takes.values())
    for (const [row, { min, max }] of points)
      for (let axis: number = 0; axis < 3; ++axis) {
        let lo: number = box.min.getComponent(axis);
        let hi: number = box.max.getComponent(axis);
        let start: number = (row * 3 + axis) * samples * 4;
        const end: number = start + samples * 4;
        for (; start < end; start += 4) {
          let lower: number = matrices[start + 3]!;
          let upper: number = lower;
          let size: number = Math.abs(lower);
          for (let j: number = 0; j < 3; ++j) {
            const a: number = matrices[start + j]! * min.getComponent(j);
            const b: number = matrices[start + j]! * max.getComponent(j);
            lower += Math.min(a, b);
            upper += Math.max(a, b);
            size += Math.max(Math.abs(a), Math.abs(b));
          }
          magnitude = Math.max(magnitude, size);
          lo = Math.min(lo, lower * least, lower * most);
          hi = Math.max(hi, upper * least, upper * most);
        }
        box.min.setComponent(axis, lo);
        box.max.setComponent(axis, hi);
      }
  box.expandByScalar(magnitude * most * skinGpuRelativeError(shares.itemSize));
  geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
}
