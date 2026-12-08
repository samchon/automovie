import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolveContactEventsAffinePath,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ORIGIN } from "../../reference-frames/ORIGIN";

/** A straight unturned path from a position at a constant velocity over the interval. */
export function path(
  interval: IAutoMovieMotionInterval,
  position: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
): IAutoMovieResolveContactEventsAffinePath {
  return {
    type: "affine",
    interval,
    origin: { position, rotation: ORIGIN.rotation },
    velocity,
  };
}
