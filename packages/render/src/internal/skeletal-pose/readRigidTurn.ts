import { AutoMovieGeometryMath } from "@automovie/geometry";
import type * as THREE from "three";

/**
 * Read the rotation of a rigid transform with one scale for all axes.
 *
 * A mirroring transform is minus one times a proper rotation, and that
 * rotation is read: over a joint's placement and its inverse bind the two
 * minus signs cancel.
 *
 * @param scratch A matrix this may overwrite.
 */
export function readRigidTurn(
  matrix: THREE.Matrix4,
  target: THREE.Quaternion,
  scratch: THREE.Matrix4,
): THREE.Quaternion {
  const e: number[] = matrix.elements;
  const length: number = AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!);
  scratch.copy(matrix);
  if (length > 0)
    scratch.multiplyScalar((matrix.determinant() < 0 ? -1 : 1) / length);
  return target.setFromRotationMatrix(scratch);
}
