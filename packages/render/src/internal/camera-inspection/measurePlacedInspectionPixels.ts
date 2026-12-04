import { Object3D } from "three";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { measureCameraOcclusionPixels } from "./measureCameraOcclusionPixels";
import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";

/**
 * Count a source-resolved object's isolated and visible delivery pixels at
 * this exact settled sample. Capture or delivery must supply its native
 * renderer and a unique semantic root. Supported opaque surfaces preserve
 * native binary-mask depth, with an explicit refusal when overlapping depth
 * ranges cannot prove image order.
 *
 * This sharp placed-sample observation assigns no legibility grade. To assess
 * a chosen maximum occlusion ratio, use the authored requirement in
 * {@link observePlaced}.
 *
 * @param sample Original placed scene, projection, raster and host mode.
 * @param target The semantic root of the required drawable.
 * @returns Measured native pixels or the reason the host could not establish
 *   them.
 */
export function measurePlacedInspectionPixels(
  sample: IAutoMovieRenderDrawScene.IPlacedSample,
  target: Object3D | undefined,
): AutoMovieRenderInspectionCamera.PlacedPixelMeasurement {
  if (sample.mode === "viewer" || sample.auditRaster === undefined)
    return {
      success: false,
      reason:
        "Native placed pixels require a capture or delivery renderer audit.",
    };
  if (target === undefined)
    return {
      success: false,
      reason: "The source supplied no placed target root.",
    };
  return measureCameraOcclusionPixels({
    ...sample.auditRaster,
    scene: sample.scene,
    camera: sample.camera,
    target,
    width: sample.width,
    height: sample.height,
  });
}
