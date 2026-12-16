import type * as THREE from "three";

import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
import type { ISkinPoseTemplate } from "./ISkinPoseTemplate";
import { SKIN_POSE_TEMPLATE } from "./SKIN_POSE_TEMPLATE";
import { readUsedSkinJoints } from "./readUsedSkinJoints";

/**
 * The mesh's skin attributes and weighted slots, discovered again only when
 * either attribute or its version changed. A new skin drops the posed cache
 * and marks the joint table for checking; a changed slot set also forgets the
 * method the table was written for, so the table is rewritten whole.
 */
export function prepareSkinPoseSkin(pose: ISkinPose): ISkinPoseSkin {
  const geometry: THREE.BufferGeometry = pose.mesh.geometry;
  const indices: THREE.BufferAttribute = readBufferAttribute(
    geometry,
    "skinIndex",
  );
  const weights: THREE.BufferAttribute = readBufferAttribute(
    geometry,
    "skinWeight",
  );
  const indices1: THREE.BufferAttribute | null = geometry.hasAttribute(
    "skinIndex1",
  )
    ? readBufferAttribute(geometry, "skinIndex1")
    : null;
  const weights1: THREE.BufferAttribute | null = geometry.hasAttribute(
    "skinWeight1",
  )
    ? readBufferAttribute(geometry, "skinWeight1")
    : null;
  if (
    pose.skin === null ||
    !current(pose.skin, indices, weights, indices1, weights1)
  ) {
    const previous: Int32Array | undefined = pose.skin?.used;
    const template: ISkinPoseTemplate | undefined = pose.mesh[SKIN_POSE_TEMPLATE];
    const shared: ISkinPoseSkin | undefined = template?.skinSnapshot;
    if (
      shared !== undefined &&
      current(shared, indices, weights, indices1, weights1)
    )
      pose.skin = shared;
    else {
      pose.skin = {
        indices,
        weights,
        indicesVersion: indices.version,
        weightsVersion: weights.version,
        indices1,
        indices1Version: indices1?.version ?? -1,
        weights1,
        weights1Version: weights1?.version ?? -1,
        used: readUsedSkinJoints(indices, weights, indices1, weights1),
      };
      // Contact and shape updates can detach positions while keeping the skin.
      // A private weight or index replacement belongs only to its own pose.
      const source: THREE.BufferGeometry | undefined = template?.geometry;
      if (
        template !== undefined &&
        (source === geometry ||
          (source?.attributes.skinIndex === indices &&
            source.attributes.skinWeight === weights &&
            (source.attributes.skinIndex1 ?? null) === indices1 &&
            (source.attributes.skinWeight1 ?? null) === weights1))
      )
        template.skinSnapshot = pose.skin;
    }
    const used: Int32Array = pose.skin.used;
    pose.posePosition = null;
    pose.palettePending = true;
    if (
      previous === undefined ||
      previous.length !== used.length ||
      used.some((slot: number, i: number): boolean => slot !== previous[i])
    )
      pose.paletteMethod = null;
  }
  return pose.skin;
}

function current(
  skin: ISkinPoseSkin,
  indices: THREE.BufferAttribute,
  weights: THREE.BufferAttribute,
  indices1: THREE.BufferAttribute | null,
  weights1: THREE.BufferAttribute | null,
): boolean {
  return (
    skin.indices === indices &&
    skin.weights === weights &&
    skin.indicesVersion === indices.version &&
    skin.weightsVersion === weights.version &&
    skin.indices1 === indices1 &&
    skin.weights1 === weights1 &&
    skin.indices1Version === (indices1?.version ?? -1) &&
    skin.weights1Version === (weights1?.version ?? -1)
  );
}
