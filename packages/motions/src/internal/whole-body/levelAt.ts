import type { IAutoMovieFrameReference } from "@automovie/interface";

import { AHEAD } from "../statement/AHEAD";
import { UP } from "../statement/UP";
import { held } from "../statement/held";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import type { standsOn } from "./standsOn";

/**
 * The place of any frame, with `+Y` up and `+Z` the way a body looked where it stood, whatever the
 * attitude of the frame is.
 */
export function levelAt(place: IAutoMovieFrameReference, { body, stood }: standsOn.IStanding): IAutoMovieFrameReference {
  return { type: "aimed", from: place, axis: AHEAD, toward: shifted(held(onPart(body), stood), { z: FAR }), upright: { axis: UP, toward: UP } };
}

/** Metres to a point so far ahead that every place of a scene sees it in the same direction. */
const FAR: number = 1000;
