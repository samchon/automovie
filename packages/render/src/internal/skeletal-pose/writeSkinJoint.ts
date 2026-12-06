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
): boolean {
  const bone: THREE.Bone | undefined = mesh.skeleton.bones[j];
  _matrix.multiplyMatrices(
    bone === undefined ? SKIN_IDENTITY_MATRIX : bone.matrixWorld,
    mesh.skeleton.boneInverses[j] ?? SKIN_IDENTITY_MATRIX,
  );
  _matrix.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix);
  const e: number[] = _matrix.elements;
  let changed: boolean = false;
  for (let i: number = 0; i < 16; ++i)
    if (out[offset + i] !== e[i]) {
      out[offset + i] = e[i]!;
      changed = true;
    }
  if (mesh.method !== "dual-quaternion") return changed;
  _rotation.setFromRotationMatrix(_matrix);
  const tx: number = e[12]!;
  const ty: number = e[13]!;
  const tz: number = e[14]!;
  out[offset + 16] = _rotation.x;
  out[offset + 17] = _rotation.y;
  out[offset + 18] = _rotation.z;
  out[offset + 19] = _rotation.w;
  out[offset + 20] =
    0.5 * (tx * _rotation.w + ty * _rotation.z - tz * _rotation.y);
  out[offset + 21] =
    0.5 * (-tx * _rotation.z + ty * _rotation.w + tz * _rotation.x);
  out[offset + 22] =
    0.5 * (tx * _rotation.y - ty * _rotation.x + tz * _rotation.w);
  out[offset + 23] =
    0.5 * (-tx * _rotation.x - ty * _rotation.y - tz * _rotation.z);
  return changed;
}

const _matrix: THREE.Matrix4 = new THREE.Matrix4();

const _rotation: THREE.Quaternion = new THREE.Quaternion();
