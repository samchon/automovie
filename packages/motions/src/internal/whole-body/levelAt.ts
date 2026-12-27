import type { IAutoMovieFrameReference } from "@automovie/interface";

import { held } from "../statement/held";
import { onPart } from "../statement/onPart";
import type { standsOn } from "./standsOn";

/**
 * The place of any frame, with `+Y` up and `+Z` the way a body looked where it stood, whatever the
 * attitude of the frame is.
 */
export function levelAt(
  place: IAutoMovieFrameReference,
  { body, stood }: standsOn.IStanding,
): IAutoMovieFrameReference {
  return { type: "aligned", place, attitude: held(onPart(body), stood) };
}
