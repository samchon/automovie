import { Object3D } from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import { measureCameraOcclusionPixels } from "./measureCameraOcclusionPixels";

/**
 * Measure native isolated and visible pixels for a unique semantic root.
 *
 * Refuse opaque surfaces whose overlapping depth ranges leave draw order unknown.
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
