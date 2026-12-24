import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import { isSingularTransform } from "../displayed-geometry/isSingularTransform";
import { readCollisionWorldBox } from "./readCollisionWorldBox";

/**
 * Prove that two rigidly placed local boxes are farther than `worldMargin`
 * apart along a face axis of either box, and return how far.
 *
 * Uses the relative-frame AABB transform from JoltPhysics `AABox::Transformed`
 * (`7f019b7`, `Jolt/Geometry/AABox.h:193-213`, MIT) and FCL `OBB::overlap`
 * (`ae86ecd`, BSD-3-Clause): box A is enclosed in B's local frame through
 * `B⁻¹ · A`, and vice versa. A local gap `g` on axis `r` lies between two
 * parallel world planes `g / ||row_r(B⁻¹)||` apart, and the gap along any one
 * axis is a lower bound of the distance, so the largest of the six is proven.
 *
 * @returns The proven distance in metres, above `worldMargin`, or `null` when
 *   no face axis proves it.
 */
export function areRigidBoxesSeparated(
  localA: THREE.Box3,
  worldA: THREE.Matrix4,
  localB: THREE.Box3,
  worldB: THREE.Matrix4,
  worldMargin: number,
): number | null {
  if (localA.isEmpty() || localB.isEmpty()) return null;
  const inv: THREE.Matrix4 = new THREE.Matrix4();
  const rel: THREE.Matrix4 = new THREE.Matrix4();
  let proven: number = worldMargin;

  function measureInTargetFrame(
    sourceLocal: THREE.Box3,
    sourceWorld: THREE.Matrix4,
    targetLocal: THREE.Box3,
    targetWorld: THREE.Matrix4,
  ): void {
    if (isSingularTransform(targetWorld)) return;
    inv.copy(targetWorld).invert();
    rel.multiplyMatrices(inv, sourceWorld);
    const e: readonly number[] = inv.elements;
    const projected: IAutoMovieSubjectBox = readCollisionWorldBox(
      sourceLocal,
      rel,
    );
    proven = Math.max(
      proven,
      Math.max(
        targetLocal.min.x - projected.max.x,
        projected.min.x - targetLocal.max.x,
      ) / norm3(e[0]!, e[4]!, e[8]!),
      Math.max(
        targetLocal.min.y - projected.max.y,
        projected.min.y - targetLocal.max.y,
      ) / norm3(e[1]!, e[5]!, e[9]!),
      Math.max(
        targetLocal.min.z - projected.max.z,
        projected.min.z - targetLocal.max.z,
      ) / norm3(e[2]!, e[6]!, e[10]!),
    );
  }

  measureInTargetFrame(localA, worldA, localB, worldB);
  measureInTargetFrame(localB, worldB, localA, worldA);
  return proven > worldMargin ? proven : null;
}

function norm3(x: number, y: number, z: number): number {
  const sq: number = x * x + y * y + z * z;
  return sq >= 1e-300 && sq <= 1e300 ? Math.sqrt(sq) : Math.hypot(x, y, z);
}
