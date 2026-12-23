import * as THREE from "three";

import type { IAutoMovieRenderViewerSubjectLens } from "../../scene/viewer/IAutoMovieRenderViewerSubjectLens";

/**
 * Distance from which a sphere touches the narrower side of a perspective
 * picture, so the other side cannot crop it.
 *
 * The sphere of radius `r` fills the half angle `a` at `r / sin(a)`. The
 * horizontal half angle is `atan(tan(v) * aspect)` for the vertical `v`.
 */
export function fitSphereDistance(
  radius: number,
  lens: IAutoMovieRenderViewerSubjectLens,
): number {
  const vertical: number = THREE.MathUtils.degToRad(lens.fovDeg) / 2;
  const horizontal: number = Math.atan(Math.tan(vertical) * lens.aspect);
  return radius / Math.sin(Math.min(vertical, horizontal));
}
