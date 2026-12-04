import { measureCameraFrameEdgeSurface } from "./measureCameraFrameEdgeSurface";
import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";

/**
 * Check a required subject's drawn surface against the sides of the delivered
 * frame, under the caller's triangle budget.
 *
 * @param props Admitted meshes, the delivery frustum planes and projection,
 *   and the triangle budget.
 * @returns The cut, clear, over-budget or unmeasured outcome.
 */
export function measureInspectionFrameEdgeSurface(
  props: AutoMovieRenderInspectionCamera.IFrameEdgeSurfaceProps,
): AutoMovieRenderInspectionCamera.IFrameEdgeSurfaceResult {
  return measureCameraFrameEdgeSurface(props);
}
