import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type * as THREE from "three";

import type { ISkinPose } from "./ISkinPose";
import { SKIN_ENVELOPE_MINIMUM_ALIGNMENT } from "./SKIN_ENVELOPE_MINIMUM_ALIGNMENT";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { SKIN_STRETCH_STRIDE } from "./SKIN_STRETCH_STRIDE";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";
import { readPackedSkinAttribute } from "./readPackedSkinAttribute";
import { skinGpuRelativeError } from "./skinGpuRelativeError";

/**
 * Adapt a Three.js skinned mesh's rest buffer attribute and posed palette to
 * `@automovie/geometry` (`prepareRestSphere` and `computePoseEnvelope`),
 * writing the resulting joint-only culling sphere onto `pose.envelope`.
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

  // Evaluate restSphere lazily so refused opposing dual-quaternion poses skip
  // scanning rest vertices altogether.
  const envelope: AutoMovieGeometrySkinning.ISkinEnvelopeResult | null =
    AutoMovieGeometrySkinning.computePoseEnvelope(
      {
        usedJoints: used,
        palette: pose.palette,
        paletteMethod: pose.paletteMethod ?? "linear",
        stretch: pose.stretch,
        get restSphere(): AutoMovieGeometrySkinning.ISkinRestSphere {
          return ensureRestSphere();
        },
        morphMargin,
        jointStride: SKIN_JOINT_STRIDE,
        stretchStride: SKIN_STRETCH_STRIDE,
        minimumAlignment: SKIN_ENVELOPE_MINIMUM_ALIGNMENT,
        relativeError: skinGpuRelativeError(pose.skin?.widest ?? 0),
      },
      workspace.geometry,
    );
  if (envelope === null) return false;
  pose.envelope.center.set(
    envelope.center.x,
    envelope.center.y,
    envelope.center.z,
  );
  pose.envelope.radius = envelope.radius;
  pose.envelopeMorphMargin = morphMargin;
  return true;
}
