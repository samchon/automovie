import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A material point's world velocity on a rigid moving support. */
export function pointRate(frame: IAutoMovieMotionFrameSample, point: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.velocity,
    AutoMovieEngineVector3.cross(
      frame.angularVelocity,
      AutoMovieEngineVector3.subtract(point, frame.transform.position),
    ),
  );
}
