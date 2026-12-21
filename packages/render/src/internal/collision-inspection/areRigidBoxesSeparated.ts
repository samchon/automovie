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
export function areRigidBoxesSeparated(
  localA: THREE.Box3,
  worldA: THREE.Matrix4,
  localB: THREE.Box3,
  worldB: THREE.Matrix4,
  worldMargin: number,
): boolean {
  if (localA.isEmpty() || localB.isEmpty()) return false;
  const inv: THREE.Matrix4 = new THREE.Matrix4();
  const rel: THREE.Matrix4 = new THREE.Matrix4();

  function separatedInTargetFrame(
    sourceLocal: THREE.Box3,
    sourceWorld: THREE.Matrix4,
    targetLocal: THREE.Box3,
    targetWorld: THREE.Matrix4,
  ): boolean {
    if (Math.abs(targetWorld.determinant()) <= 1e-18) return false;
    inv.copy(targetWorld).invert();
    rel.multiplyMatrices(inv, sourceWorld);
    const e: readonly number[] = inv.elements;
    // Maximum local displacement on each axis for a world-space perturbation of
    // length `worldMargin` equals `worldMargin * ||row_r(targetWorld^-1)||_2`.
    const padX: number = worldMargin * norm3(e[0]!, e[4]!, e[8]!);
    const padY: number = worldMargin * norm3(e[1]!, e[5]!, e[9]!);
    const padZ: number = worldMargin * norm3(e[2]!, e[6]!, e[10]!);
    const re: readonly number[] = rel.elements;
    if (re[3] === 0 && re[7] === 0 && re[11] === 0 && re[15] === 1) {
      const sx0: number = sourceLocal.min.x;
      const sy0: number = sourceLocal.min.y;
      const sz0: number = sourceLocal.min.z;
      const sx1: number = sourceLocal.max.x;
      const sy1: number = sourceLocal.max.y;
      const sz1: number = sourceLocal.max.z;

      const x00: number = re[0]! * sx0;
      const x01: number = re[0]! * sx1;
      const x10: number = re[4]! * sy0;
      const x11: number = re[4]! * sy1;
      const x20: number = re[8]! * sz0;
      const x21: number = re[8]! * sz1;
      const minX: number =
        re[12]! +
        (x00 < x01 ? x00 : x01) +
        (x10 < x11 ? x10 : x11) +
        (x20 < x21 ? x20 : x21);
      const maxX: number =
        re[12]! +
        (x00 > x01 ? x00 : x01) +
        (x10 > x11 ? x10 : x11) +
        (x20 > x21 ? x20 : x21);
      if (maxX + padX < targetLocal.min.x || minX - padX > targetLocal.max.x)
        return true;

      const y00: number = re[1]! * sx0;
      const y01: number = re[1]! * sx1;
      const y10: number = re[5]! * sy0;
      const y11: number = re[5]! * sy1;
      const y20: number = re[9]! * sz0;
      const y21: number = re[9]! * sz1;
      const minY: number =
        re[13]! +
        (y00 < y01 ? y00 : y01) +
        (y10 < y11 ? y10 : y11) +
        (y20 < y21 ? y20 : y21);
      const maxY: number =
        re[13]! +
        (y00 > y01 ? y00 : y01) +
        (y10 > y11 ? y10 : y11) +
        (y20 > y21 ? y20 : y21);
      if (maxY + padY < targetLocal.min.y || minY - padY > targetLocal.max.y)
        return true;

      const z00: number = re[2]! * sx0;
      const z01: number = re[2]! * sx1;
      const z10: number = re[6]! * sy0;
      const z11: number = re[6]! * sy1;
      const z20: number = re[10]! * sz0;
      const z21: number = re[10]! * sz1;
      const minZ: number =
        re[14]! +
        (z00 < z01 ? z00 : z01) +
        (z10 < z11 ? z10 : z11) +
        (z20 < z21 ? z20 : z21);
      const maxZ: number =
        re[14]! +
        (z00 > z01 ? z00 : z01) +
        (z10 > z11 ? z10 : z11) +
        (z20 > z21 ? z20 : z21);
      return maxZ + padZ < targetLocal.min.z || minZ - padZ > targetLocal.max.z;
    }
    const projected: IAutoMovieSubjectBox = readCollisionWorldBox(
      sourceLocal,
      rel,
    );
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

function norm3(x: number, y: number, z: number): number {
  const sq: number = x * x + y * y + z * z;
  return sq >= 1e-300 && sq <= 1e300 ? Math.sqrt(sq) : Math.hypot(x, y, z);
}
