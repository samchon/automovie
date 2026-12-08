import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import { readCollisionWorldBox } from "./readCollisionWorldBox";

/**
 * Test whether two rigidly placed local boxes are strictly separated beyond
 * `worldMargin` in either box's local coordinate frame (OBB face-axis SAT).
 *
 * Uses the relative-frame AABB transform from JoltPhysics `AABox::Transformed`
 * (`7f019b7`, `Jolt/Geometry/AABox.h:193-213`, MIT) and FCL `OBB::overlap`
 * (`ae86ecd`, BSD-3-Clause): transforms box A into B's local frame via
 * `B⁻¹ · A` (and vice-versa) and converts `worldMargin` to a conservative
 * local-axis bound using the row Euclidean norms of the inverse transform.
 */
const SCRATCH_INV: THREE.Matrix4 = new THREE.Matrix4();
const SCRATCH_REL: THREE.Matrix4 = new THREE.Matrix4();

export function areRigidBoxesSeparated(
  localA: THREE.Box3,
  worldA: THREE.Matrix4,
  localB: THREE.Box3,
  worldB: THREE.Matrix4,
  worldMargin: number,
): boolean {
  if (localA.isEmpty() || localB.isEmpty()) return false;
  const inv: THREE.Matrix4 = SCRATCH_INV;
  const rel: THREE.Matrix4 = SCRATCH_REL;

  function separatedInTargetFrame(
    sourceLocal: THREE.Box3,
    sourceWorld: THREE.Matrix4,
    targetLocal: THREE.Box3,
    targetWorld: THREE.Matrix4,
  ): boolean {
    if (Math.abs(targetWorld.determinant()) <= 1e-18) return false;
    inv.copy(targetWorld).invert();
    rel.multiplyMatrices(inv, sourceWorld);
    const projected: IAutoMovieSubjectBox = readCollisionWorldBox(
      sourceLocal,
      rel,
    );
    const e: readonly number[] = inv.elements;
    // Maximum local displacement on each axis for a world-space perturbation of
    // length `worldMargin` equals `worldMargin * ||row_r(targetWorld^-1)||_2`.
    const padX: number =
      worldMargin * Math.hypot(e[0]!, e[4]!, e[8]!);
    const padY: number =
      worldMargin * Math.hypot(e[1]!, e[5]!, e[9]!);
    const padZ: number =
      worldMargin * Math.hypot(e[2]!, e[6]!, e[10]!);
    return (
      projected.max.x + padX < targetLocal.min.x ||
      projected.min.x - padX > targetLocal.max.x ||
      projected.max.y + padY < targetLocal.min.y ||
      projected.min.y - padY > targetLocal.max.y ||
      projected.max.z + padZ < targetLocal.min.z ||
      projected.min.z - padZ > targetLocal.max.z
    );
  }

  return (
    separatedInTargetFrame(localA, worldA, localB, worldB) ||
    separatedInTargetFrame(localB, worldB, localA, worldA)
  );
}
