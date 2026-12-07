import type {
  IAutoMovieAngleRange,
  IAutoMovieHingedChainGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
} from "@automovie/interface";

import { preparePreparedLimbHinge } from "../preparePreparedLimbHinge";

/**
 * The hinge's range about its axis, radians; none for an unbounded one.
 */
export function ranged(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
): IAutoMovieHingedChainGeometry["range"] {
  const flexion: IAutoMovieAngleRange | null | undefined =
    constants.lowerDomain.constraint?.flexion;
  if (flexion === null || flexion === undefined) return undefined;
  const hinge: (flexion: number) => number = preparePreparedLimbHinge(
    body,
    constants,
  );
  const least: number = hinge(flexion.min);
  const most: number = hinge(flexion.max);
  return { min: Math.min(least, most), max: Math.max(least, most) };
}
