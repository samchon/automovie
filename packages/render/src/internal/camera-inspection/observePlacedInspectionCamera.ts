import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";
import { observeRequirements } from "./observeRequirements";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

/**
 * Observe source camera requirements on the original placed camera.
 *
 * Viewer budgets can defer checks. Unsupported geometry remains unsupported
 * in every host. A side cut is a warning. Authored near-surface limits make
 * coverage required.
 */
export function observePlacedInspectionCamera(
  props: AutoMovieRenderInspectionCamera.IObservePlacedProps,
): AutoMovieRenderInspectionCamera.IObservePlacedResult {
  const { sample, targets } = props;
  const raster: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"] =
    sample.mode === "viewer" ? undefined : sample.auditRaster;
  if (raster === undefined || targets.length < 2)
    return observeRequirements(props);
  return withCameraOcclusionScratch(
    (
      scratch: ICameraOcclusionScratch,
    ): AutoMovieRenderInspectionCamera.IObservePlacedResult =>
      observeRequirements(props, { renderer: raster.renderer, scratch }),
  );
}
