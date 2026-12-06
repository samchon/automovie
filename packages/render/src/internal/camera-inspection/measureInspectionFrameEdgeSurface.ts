import { measureCameraFrameEdgeSurface } from "./measureCameraFrameEdgeSurface";
import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";

/** Check drawn surfaces against frustum sides under the triangle budget. */
export function measureInspectionFrameEdgeSurface(
  props: AutoMovieRenderInspectionCamera.IFrameEdgeSurfaceProps,
): AutoMovieRenderInspectionCamera.IFrameEdgeSurfaceResult {
  return measureCameraFrameEdgeSurface(props);
}
