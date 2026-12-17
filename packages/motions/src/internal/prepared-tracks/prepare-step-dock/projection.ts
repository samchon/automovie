import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface } from "./ISurface";
import { preparePoint } from "./preparePoint";

/**
 * Project the rectangle's four corners onto the direction of crossing.
 */
export function projection(
  s: ISurface,
  direction: IAutoMovieVector3,
): number[] {
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePoint(s);
  return [-s.x, s.x].flatMap((x: number): number[] =>
    [-s.z, s.z].map((z: number): number =>
      AutoMovieCoreVector3.dot(place({ x, y: 0, z }), direction),
    ),
  );
}
