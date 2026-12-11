import type { IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import type { IMeasuredCameraFrameEdge } from "./IMeasuredCameraFrameEdge";
import type { INoCameraFrameEdge } from "./INoCameraFrameEdge";

/**
 * The subject's drawn surface against the sides of the frame.
 */
export type CameraFrameEdgeSurface =
  | IAutoMovieResult.ISuccess<IMeasuredCameraFrameEdge | INoCameraFrameEdge, AutoMovieRenderInspectionCamera.IMeasurementError<"frame-edge">>
  | IAutoMovieResult.IFailure<null, AutoMovieRenderInspectionCamera.IMeasurementError<"frame-edge">>;
