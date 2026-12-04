import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import { sitPlace } from "../../../everyday/internal/sitPlace";

/*
 * The distances from a hip joint an ankle can be placed at: the sitting's own
 * band (`sitPlace.band`), so getting on and off a high seat places feet where
 * sitting does.
 * Parameter body: The body.
 * Returns: The least and the greatest distance, metres.
 */
export function humanMountSpan(
  body: IAutoMovieMotionHumanBody,
): readonly [number, number] {
  return sitPlace.band(body, "left");
}
