import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareBallisticElevation } from "../../prop-flight/prepareBallisticElevation";

/**
 * The launch velocity whose drag-free path from a release passes through a
 * target, rising at a given angle: the range equation solved for the speed,
 * `v^2 = g d^2 / (2 cos^2(a) (d tan(a) - h))` over the horizontal distance
 * `d` and the target's height `h` above the release.
 * Parameter degrees: The release's rise above the horizontal, degrees.
 * Returns: The reader of the velocity, world metres per second, from the
 * release point and the target point, world metres, or undefined when no path
 * at that angle reaches the target (it lies straight above, or above the line
 * the angle rises along).
 */
export function prepareAimed(
  degrees: number,
): (
  release: IAutoMovieVector3,
  target: IAutoMovieVector3,
) => IAutoMovieVector3 | undefined {
  return prepareBallisticElevation(degrees);
}
