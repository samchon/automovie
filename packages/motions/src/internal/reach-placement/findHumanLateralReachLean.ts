import { AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Find the first lean that reaches the target's lateral line. */
export function findHumanLateralReachLean(props: {
  shoulder: (degrees: number) => IAutoMovieVector3;
  target: IAutoMovieVector3;
  side: -1 | 1;
  reach: number;
  limit: number;
}): number {
  const fits = (degrees: number): boolean => {
    const shoulder = props.shoulder(degrees);
    return (
      props.side * (shoulder.x - props.target.x) >= 0 &&
      AutoMovieEngineVector3.distance(shoulder, props.target) <= props.reach
    );
  };
  if (props.limit === 0 || fits(0)) return 0;
  let low: number = 0;
  let high: number = props.limit;
  if (!fits(high)) return high;
  while (high - low > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE) {
    const middle: number = (low + high) / 2;
    if (fits(middle)) high = middle;
    else low = middle;
  }
  return high;
}
