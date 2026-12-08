import type * as THREE from "three";

import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import { SKIN_IDENTITY_MATRIX } from "./SKIN_IDENTITY_MATRIX";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { rememberSkinPoseMatrix } from "./rememberSkinPoseMatrix";
import { writeSkinJoint } from "./writeSkinJoint";

/**
 * Bring the joint table of the weighted slots up to the mesh's current bind
 * and bone matrices, comparing the actual matrices rather than trusting a
 * revision. Three's stored bind inverse serves both methods, since skin and
 * skeleton may move in different frames. A changed joint drops the posed
 * cache and the joint-only sphere.
 */
export function refreshSkinPosePalette(pose: ISkinPose, used: Int32Array): void {
  const mesh: ISkinPoseMesh = pose.mesh;
  const skeleton: THREE.Skeleton = mesh.skeleton;
  const size: number = skeleton.bones.length * SKIN_JOINT_STRIDE;
  const reset: boolean =
    pose.paletteMethod !== mesh.method ||
    pose.paletteSkeleton !== skeleton ||
    pose.palette.length !== size;
  if (pose.palette.length !== size) pose.palette = new Float64Array(size);
  const matricesSize: number = (2 + 2 * used.length) * 16;
  if (pose.matrices.length !== matricesSize)
    pose.matrices = new Float64Array(matricesSize);
  const bind: boolean = rememberSkinPoseMatrix(pose, mesh.bindMatrix, 0);
  const inverse: boolean = rememberSkinPoseMatrix(
    pose,
    mesh.bindMatrixInverse,
    16,
  );
  let changed: boolean = reset;
  for (const [i, slot] of used.entries()) {
    const at: number = 32 + i * 32;
    const world: boolean = rememberSkinPoseMatrix(
      pose,
      skeleton.bones[slot]?.matrixWorld ?? SKIN_IDENTITY_MATRIX,
      at,
    );
    const rest: boolean = rememberSkinPoseMatrix(
      pose,
      skeleton.boneInverses[slot] ?? SKIN_IDENTITY_MATRIX,
      at + 16,
    );
    if (reset || bind || inverse || world || rest)
      changed =
        writeSkinJoint(mesh, slot, pose.palette, slot * SKIN_JOINT_STRIDE) ||
        changed;
  }
  if (changed) {
    pose.posePosition = null;
    pose.enclosure = undefined;
  }
  pose.paletteMethod = mesh.method;
  pose.paletteSkeleton = skeleton;
  pose.palettePending = false;
}
