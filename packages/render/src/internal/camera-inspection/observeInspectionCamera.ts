import type { IAutoMovieCameraInspection } from "@automovie/interface";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { observeCameraSubject } from "./observeCameraSubject";

/** Observes required-subject framing from the original delivered projection. */
export function observeInspectionCamera(
  props: AutoMovieRenderInspectionCamera.IObserveProps,
): IAutoMovieCameraInspection.IResult {
  return observeCameraSubject(props);
}
