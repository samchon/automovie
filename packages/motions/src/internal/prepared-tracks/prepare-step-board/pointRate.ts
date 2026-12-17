import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A material point's world velocity on a rigid moving support. */
export function pointRate(
  frame: IAutoMovieMotionFrameSample,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    frame.velocity,
    AutoMovieCoreVector3.cross(
      frame.angularVelocity,
      AutoMovieCoreVector3.subtract(point, frame.transform.position),
    ),
  );
}
