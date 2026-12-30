import type { IAutoMovieFrameReference } from "@automovie/interface";

import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import type { standsOn } from "./standsOn";

/**
 * The place of any frame, with `+Y` up and `+Z` the way a body looked where it stood, whatever the
 * attitude of the frame is.
 */
export function levelAt(
  place: IAutoMovieFrameReference,
  { body, stood }: standsOn.IStanding,
): IAutoMovieFrameReference {
  return { type: "aligned", place, attitude: AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(body), stood) };
}
