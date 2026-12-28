import type {
  AutoMovieVector3Tuple,
  IAutoMoviePlaneFrame,
} from "@automovie/interface";
import type { IAutoMovieRecoverySections } from "../contracts";

/**
 * Whether a saved section frame is the physical cutting frame, coordinate for
 * coordinate.
 *
 * @param saved The frame a saved artifact recorded.
 * @param frame The cutting frame rebuilt from the current input.
 * @returns True when every origin and axis coordinate is equal.
 */
export function isRecoverySavedFrame(
  saved: IAutoMovieRecoverySections.IFrame,
  frame: IAutoMoviePlaneFrame,
): boolean {
  return (
    same(saved.originMm, frame.origin) &&
    same(saved.n, frame.n) &&
    same(saved.u, frame.u) &&
    same(saved.v, frame.v)
  );
}

/** Equal coordinates of two vectors. */
function same(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}
