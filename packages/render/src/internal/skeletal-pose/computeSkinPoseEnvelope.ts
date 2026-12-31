import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type * as THREE from "three";

import type { ISkinPose } from "./ISkinPose";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";
import { boundSkinRounding } from "./boundSkinRounding";
import { isDualQuaternionSkeleton } from "./isDualQuaternionSkeleton";
import { readPackedSkinAttribute } from "./readPackedSkinAttribute";

/**
 * Adapt a Three.js skinned mesh's rest buffer attribute and posed palette to
 * `@automovie/geometry` (`prepareRestSphere` and `computePoseEnvelope`),
 * writing the resulting joint-only culling sphere onto `pose.envelope`. The
 * sphere grows by the rounding of the shader for the shortest rotation that a
 * vertex can blend, and is infinite where that rounding has no bound. Returns
 * false for a skin without weighted joints.
 */
export function computeSkinPoseEnvelope(
  pose: ISkinPose,
  used: Int32Array,
  position: SkinPoseAttribute,
  version: number,
  morphMargin: number = 0,
): boolean {
  if (used.length === 0) return false;
  const workspace = pose.envelopeWorkspace;

  function ensureRestSphere(): AutoMovieGeometrySkinning.ISkinRestSphere {
    if (
      pose.restPosition?.attribute !== position ||
      pose.restPosition.version !== version
    ) {
      const packed: THREE.TypedArray | null = readPackedSkinAttribute(
        position,
        3,
      );
      const count: number = position.count;
      if (packed !== null) {
        const restSphere: AutoMovieGeometrySkinning.ISkinRestSphere =
          AutoMovieGeometrySkinning.prepareRestSphere(packed, count);
        pose.rest.center.set(
          restSphere.center.x,
          restSphere.center.y,
          restSphere.center.z,
        );
        pose.rest.radius = restSphere.radius;
      } else {
        workspace.box.makeEmpty();
        for (let v: number = 0; v < count; ++v)
          workspace.box.expandByPoint(
            workspace.point.fromBufferAttribute(position, v),
          );
        workspace.box.getCenter(pose.rest.center);
        let farthest: number = 0;
        for (let v: number = 0; v < count; ++v)
          farthest = Math.max(
            farthest,
            pose.rest.center.distanceToSquared(
              workspace.point.fromBufferAttribute(position, v),
            ),
          );
        pose.rest.radius = Math.sqrt(farthest);
      }
      pose.restPosition = { attribute: position, version };
    }
    return {
      center: {
        x: pose.rest.center.x,
        y: pose.rest.center.y,
        z: pose.rest.center.z,
      },
      radius: pose.rest.radius,
    };
  }

  const envelope: AutoMovieGeometrySkinning.ISkinEnvelopeResult | null =
    AutoMovieGeometrySkinning.computePoseEnvelope(
      {
        usedJoints: used,
        palette: pose.palette,
        paletteMethod: pose.paletteMethod ?? "linear",
        restSphere: ensureRestSphere(),
        morphMargin,
        jointStride: SKIN_JOINT_STRIDE,
        pairs: pose.skin?.pairs,
        widest: pose.skin?.widest,
      },
      workspace.geometry,
    );
  if (envelope === null) return false;
  const { center, radius, leastAlignment }: AutoMovieGeometrySkinning.ISkinEnvelopeResult = envelope;
  pose.envelope.center.set(center.x, center.y, center.z);

  // The radius holds for a blend in binary64. The shader blends in binary32 and in the world.
  const widest: number = pose.skin?.widest ?? used.length;
  const { padding, settled }: boundSkinRounding.IResult = boundSkinRounding({
    matrices: pose.matrices,
    joints: used.length,
    dual: pose.paletteMethod === "dual-quaternion",
    stated: isDualQuaternionSkeleton(pose.mesh.skeleton),
    widest,
    shortest: Math.sqrt(
      Math.max(0, leastAlignment + (1 - leastAlignment) / widest),
    ),
    rest: pose.rest.center.length() + pose.rest.radius,
    // Every target counts, so that the sphere follows the margin alone.
    morph: {
      count: morphMargin === 0 ? 0 : (pose.mesh.morphTargetInfluences?.length ?? 0),
      terms: morphMargin,
      way: morphMargin,
    },
    stored: pose.envelope.center.length() + radius,
  });
  pose.envelope.radius = settled ? radius + padding : Infinity;
  pose.envelopeMorphMargin = morphMargin;
  return true;
}
