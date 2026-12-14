import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Find the first lean that reaches the target's lateral line. */
export function findHumanLateralReachLean(props: {
  shoulder: (degrees: number) => IAutoMovieVector3;
  target: IAutoMovieVector3;
  side: -1 | 1;
  reach: number;
  limit: number;
}): number {
  function fits(degrees: number): boolean {
    const shoulder: IAutoMovieVector3 = props.shoulder(degrees);
    return (
      props.side * (shoulder.x - props.target.x) >= 0 &&
      AutoMovieCoreVector3.distance(shoulder, props.target) <= props.reach
    );
  }
  if (props.limit === 0 || fits(0)) return 0;
  if (!fits(props.limit)) return props.limit;
  return AutoMovieCoreMath.bracketedBisection(
    (degrees: number): boolean => !fits(degrees),
    0,
    props.limit,
    AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
    "upper",
  );
}
