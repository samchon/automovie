import * as THREE from "three";

import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import { SKIN_IDENTITY_MATRIX } from "./SKIN_IDENTITY_MATRIX";

/**
 * Write joint `j`'s `K_j`, the bone transform conjugated by the bind matrices,
 * into `out` at `offset`, and for dual-quaternion skinning its rotation and
 * dual part after it. Returns whether the matrix changed.
 *
 * A missing bone or bone inverse reads as identity.
 */
export function writeSkinJoint(
  mesh: ISkinPoseMesh,
  j: number,
  out: Float64Array,
  offset: number,
  matrix: THREE.Matrix4 = new THREE.Matrix4(),
  rotation: THREE.Quaternion = new THREE.Quaternion(),
): boolean {
  const bone: THREE.Bone | undefined = mesh.skeleton.bones[j];
  matrix.multiplyMatrices(
    bone === undefined ? SKIN_IDENTITY_MATRIX : bone.matrixWorld,
    mesh.skeleton.boneInverses[j] ?? SKIN_IDENTITY_MATRIX,
  );
  matrix.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix);
  const e: number[] = matrix.elements;
  let changed: boolean = false;
  for (let i: number = 0; i < 16; ++i)
    if (out[offset + i] !== e[i]) {
      out[offset + i] = e[i]!;
      changed = true;
    }
  if (mesh.method !== "dual-quaternion") return changed;
  if (
    !changed &&
    (out[offset + 16] !== 0 ||
      out[offset + 17] !== 0 ||
      out[offset + 18] !== 0 ||
      out[offset + 19] !== 0)
  )
    return false;
  rotation.setFromRotationMatrix(matrix);
  // A plain skeleton stores no signs. Take the representative nearest the bind.
  if (rotation.w < 0)
    rotation.set(-rotation.x, -rotation.y, -rotation.z, -rotation.w);
  const tx: number = e[12]!;
  const ty: number = e[13]!;
  const tz: number = e[14]!;
  out[offset + 16] = rotation.x;
  out[offset + 17] = rotation.y;
  out[offset + 18] = rotation.z;
  out[offset + 19] = rotation.w;
  out[offset + 20] =
    0.5 * (tx * rotation.w + ty * rotation.z - tz * rotation.y);
  out[offset + 21] =
    0.5 * (-tx * rotation.z + ty * rotation.w + tz * rotation.x);
  out[offset + 22] =
    0.5 * (tx * rotation.y - ty * rotation.x + tz * rotation.w);
  out[offset + 23] =
    0.5 * (-tx * rotation.x - ty * rotation.y - tz * rotation.z);
  return changed;
}
