import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { ICameraInspectionWork } from "./ICameraInspectionWork";
import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";
import { observeRequirements } from "./observeRequirements";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

/**
 * Observe source camera requirements on the original placed camera.
 *
 * A caller's time can defer checks. Unsupported geometry remains unsupported
 * in every host. A side cut is a warning. Authored near-surface limits make
 * coverage required.
 */
export function observePlacedInspectionCamera(
  props: AutoMovieRenderInspectionCamera.IObservePlacedProps,
  expired?: (next: ICameraInspectionWork) => boolean,
): AutoMovieRenderInspectionCamera.IObservePlacedResult {
  const { sample, targets } = props;
  const raster: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"] =
    sample.mode === "viewer" ? undefined : sample.auditRaster;
  if (raster === undefined || targets.length < 2)
    return observeRequirements(props, undefined, expired);
  return withCameraOcclusionScratch(
    (
      scratch: ICameraOcclusionScratch,
    ): AutoMovieRenderInspectionCamera.IObservePlacedResult =>
      observeRequirements(props, { renderer: raster.renderer, scratch }, expired),
  );
}
