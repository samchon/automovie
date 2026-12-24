import type * as THREE from "three";

import type { ISkinRest } from "../scene-assembly/ISkinRest";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import { readSkinRest } from "../scene-assembly/readSkinRest";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
import type { ISkinPoseTemplate } from "./ISkinPoseTemplate";
import { SKIN_POSE_TEMPLATE } from "./SKIN_POSE_TEMPLATE";
import { listSkinInfluences } from "./listSkinInfluences";
import { prepareSkinInfluenceVisit } from "./prepareSkinInfluenceVisit";

/**
 * The mesh's influences and weighted joints, listed again only when a source
 * of them or its version changed. A new skin drops the posed cache and marks
 * the joint table for checking; a changed joint set also forgets the method
 * the table was written for, so the table is rewritten whole.
 */
export function prepareSkinPoseSkin(pose: ISkinPose): ISkinPoseSkin {
  const geometry: THREE.BufferGeometry = pose.mesh.geometry;
  const skinIndex: THREE.BufferAttribute = readBufferAttribute(
    geometry,
    "skinIndex",
  );
  const skinWeight: THREE.BufferAttribute = readBufferAttribute(
    geometry,
    "skinWeight",
  );
  const rest: ISkinRest | undefined = readSkinRest(geometry);
  const source: SkinSource = {
    skinIndex,
    skinIndexVersion: skinIndex.version,
    skinWeight,
    skinWeightVersion: skinWeight.version,
    rest,
    restVersion: rest?.texture.version ?? -1,
  };
  if (pose.skin !== null && current(pose.skin, source)) return pose.skin;

  const previous: Int32Array | undefined = pose.skin?.used;
  const template: ISkinPoseTemplate | undefined = pose.mesh[SKIN_POSE_TEMPLATE];
  const shared: ISkinPoseSkin | undefined = template?.skinSnapshot;
  let skin: ISkinPoseSkin;
  if (shared !== undefined && current(shared, source)) skin = shared;
  else {
    skin = {
      ...source,
      ...listSkinInfluences(prepareSkinInfluenceVisit(geometry)!, skinIndex.count),
    };
    // Contact and shape updates can detach positions while keeping the skin.
    // A private weight or index replacement belongs only to its own pose.
    const owner: THREE.BufferGeometry | undefined = template?.geometry;
    if (
      template !== undefined &&
      (owner === geometry ||
        (owner?.attributes.skinIndex === skinIndex &&
          owner.attributes.skinWeight === skinWeight &&
          readSkinRest(owner) === rest))
    )
      template.skinSnapshot = skin;
  }
  pose.skin = skin;
  pose.posePosition = null;
  pose.palettePending = true;
  if (
    previous === undefined ||
    previous.length !== skin.used.length ||
    skin.used.some((slot: number, i: number): boolean => slot !== previous[i])
  )
    pose.paletteMethod = null;
  return skin;
}

/** Where a list was read. */
type SkinSource = Pick<
  ISkinPoseSkin,
  | "skinIndex"
  | "skinIndexVersion"
  | "skinWeight"
  | "skinWeightVersion"
  | "rest"
  | "restVersion"
>;

function current(skin: SkinSource, source: SkinSource): boolean {
  return (
    skin.skinIndex === source.skinIndex &&
    skin.skinIndexVersion === source.skinIndexVersion &&
    skin.skinWeight === source.skinWeight &&
    skin.skinWeightVersion === source.skinWeightVersion &&
    skin.rest === source.rest &&
    skin.restVersion === source.restVersion
  );
}
