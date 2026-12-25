import type { IAutoMovieDepthRange } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { readCameraLens } from "../camera-inspection/readCameraLens";

/**
 * Give each end that a depth range leaves at 0 the camera's own clip plane.
 *
 * A linear range may begin at the camera, so its near end 0 stays. No surface
 * is drawn beyond the clip planes, so the range holds every drawn surface.
 */
export function fitDepthRange(
  range: IAutoMovieDepthRange,
  camera: THREE.Camera,
): IAutoMovieDepthRange {
  const { law, near, far }: IAutoMovieDepthRange = range;
  const open: boolean = law === "inverse" && near === 0;
  if (far !== 0 && !open) return range;
  const lens: AutoMovieRenderInspectionCamera.ILens = readCameraLens(camera);
  // A camera without a far plane has none to give, and a line needs an end.
  const end: number =
    far !== 0 ? far : Math.min(lens.far, Number.MAX_VALUE);
  // A parallel camera may begin at or behind its own place, where the
  // reciprocal has no value.
  const start: number = !open
    ? near
    : lens.near > 0
      ? lens.near
      : end * Number.EPSILON;
  return { law, near: Math.min(start, end), far: end };
}
