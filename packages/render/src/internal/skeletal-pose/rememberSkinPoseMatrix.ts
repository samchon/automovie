import type * as THREE from "three";

import type { ISkinPose } from "./ISkinPose";

/**
 * Store a matrix's elements in the pose's matrix record at `at`, returning
 * whether any element differed from the one stored.
 */
export function rememberSkinPoseMatrix(
  pose: Pick<ISkinPose, "matrices">,
  matrix: THREE.Matrix4,
  at: number,
): boolean {
  const elements: number[] = matrix.elements;
  let changed: boolean = false;
  for (let i: number = 0; i < 16; ++i)
    if (pose.matrices[at + i] !== elements[i]) {
      pose.matrices[at + i] = elements[i]!;
      changed = true;
    }
  return changed;
}
