import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IViewCameras } from "./IViewCameras";
import { resolveInspectionCameraView } from "./resolveInspectionCameraView";
import { resolveInspectionView } from "./resolveInspectionView";

/**
 * Resolve successive pictures of one subject with stable camera identities.
 *
 * Give each drawing purpose its own resolver and consume the returned camera
 * before resolving another picture with it. The resolver updates at most one
 * camera of each projection type in place, so Three.js can reuse transmission
 * targets keyed by camera ID in the renderer's scene state. The film view uses
 * the subject's own camera, and each record describes its resolution alone.
 */
export function prepareInspectionCameraViewResolver(): typeof resolveInspectionCameraView {
  const cameras: IViewCameras = {};
  return (
    props: AutoMovieRenderInspectionCamera.IResolveViewProps,
  ): AutoMovieRenderInspectionCamera.IResolveViewResult =>
    resolveInspectionView(props, cameras);
}
