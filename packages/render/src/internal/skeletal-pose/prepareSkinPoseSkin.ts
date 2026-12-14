import type * as THREE from "three";

import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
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
  const indices1Version: number = indices1?.version ?? -1;
  const weights1Version: number = weights1?.version ?? -1;
  if (
    pose.skin?.indices !== indices ||
    pose.skin.weights !== weights ||
    pose.skin.indicesVersion !== indices.version ||
    pose.skin.weightsVersion !== weights.version ||
    pose.skin.indices1 !== indices1 ||
    pose.skin.weights1 !== weights1 ||
    pose.skin.indices1Version !== indices1Version ||
    pose.skin.weights1Version !== weights1Version
  ) {
    const previous: Int32Array | undefined = pose.skin?.used;
    const used: Int32Array = readUsedSkinJoints(
      indices,
      weights,
      indices1,
      weights1,
    );
    pose.skin = {
      indices,
      weights,
      indicesVersion: indices.version,
      weightsVersion: weights.version,
      indices1,
      indices1Version,
      weights1,
      weights1Version,
      used,
    };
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
