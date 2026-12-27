import type * as THREE from "three";

import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";
import { computeMorphDisplacementBound } from "./computeMorphDisplacementBound";
import { computeSkinPoseEnvelope } from "./computeSkinPoseEnvelope";
import { prepareSkinPoseSkin } from "./prepareSkinPoseSkin";
import { readSkinAttributeVersion } from "./readSkinAttributeVersion";
import { refreshSkinPosePalette } from "./refreshSkinPosePalette";

/**
 * Write a safe posed sphere from the joints and cached per-target morph
 * displacement bounds, without skinning vertices on the CPU; returns false
 * when no bound follows (active absolute stock morphs, or no weighted joint),
 * and the caller takes the exact sphere. The sphere is infinite where rotations
 * that one vertex blends can cancel, so the mesh counts as in view.
 * A mesh without vertices writes an empty sphere.
 */
export function encloseSkinPose(
  pose: ISkinPose,
  sphere: THREE.Sphere,
): boolean {
  const mesh: ISkinPoseMesh = pose.mesh;
  const geometry: THREE.BufferGeometry = mesh.geometry;
  const position: SkinPoseAttribute = geometry.attributes.position!;
  if (position.count === 0) {
    sphere.makeEmpty();
    return true;
  }
  const morphMargin: number | null = computeMorphDisplacementBound(
    geometry,
    mesh.morphTargetInfluences,
    pose,
  );
  if (morphMargin === null) {
    // Active absolute stock morphs, or a bound that overflows, need exact CPU evaluation.
    pose.palettePending = true;
    return false;
  }

  const { used }: ISkinPoseSkin = prepareSkinPoseSkin(pose);
  refreshSkinPosePalette(pose, used);
  if (pose.enclosure === false) return false;
  const version: number = readSkinAttributeVersion(position);
  if (
    pose.restPosition?.attribute !== position ||
    pose.restPosition.version !== version ||
    pose.envelopeMorphMargin !== morphMargin
  )
    pose.enclosure = undefined;
  pose.enclosure ??= computeSkinPoseEnvelope(
    pose,
    used,
    position,
    version,
    morphMargin,
  );
  if (pose.enclosure) sphere.copy(pose.envelope);
  return pose.enclosure;
}
