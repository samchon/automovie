import type * as THREE from "three";

import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";
import { computeSkinPoseEnvelope } from "./computeSkinPoseEnvelope";
import { isNonzeroInfluence } from "./isNonzeroInfluence";
import { prepareSkinPoseSkin } from "./prepareSkinPoseSkin";
import { readSkinAttributeVersion } from "./readSkinAttributeVersion";
import { refreshSkinPosePalette } from "./refreshSkinPosePalette";

/**
 * Write a safe posed sphere from the joints alone, without the vertices;
 * false when no useful finite bound follows (a live morph, or weighted
 * rotations too far apart), and the caller takes the exact sphere. A mesh
 * without vertices writes an empty sphere.
 */
export function encloseSkinPose(pose: ISkinPose, sphere: THREE.Sphere): boolean {
  const mesh: ISkinPoseMesh = pose.mesh;
  const geometry: THREE.BufferGeometry = mesh.geometry;
  const position: SkinPoseAttribute = geometry.attributes.position!;
  if (position.count === 0) {
    sphere.makeEmpty();
    return true;
  }
  if (
    hasGeometryMorphTargets(geometry) &&
    mesh.morphTargetInfluences?.some(isNonzeroInfluence)
  ) {
    // A live morph needs admission before we prepare its exact pose.
    pose.palettePending = true;
    return false;
  }

  const { used }: ISkinPoseSkin = prepareSkinPoseSkin(pose);
  refreshSkinPosePalette(pose, used);
  if (pose.enclosure === false) return false;
  const version: number = readSkinAttributeVersion(position);
  if (
    pose.restPosition?.attribute !== position ||
    pose.restPosition.version !== version
  )
    pose.enclosure = undefined;
  pose.enclosure ??= computeSkinPoseEnvelope(pose, used, position, version);
  if (pose.enclosure) sphere.copy(pose.envelope);
  return pose.enclosure;
}
