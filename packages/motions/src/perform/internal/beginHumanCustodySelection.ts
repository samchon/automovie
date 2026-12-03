import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";

/** Begin a selection with its release and flight cutoff. */
function initial(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  since: number,
  released: number,
): IHumanCustody {
  return {
    active: undefined,
    steady: undefined,
    released: grips[released],
    since,
    places: { active: -1, steady: -1, released },
  };
}

export { initial as beginHumanCustodySelection };
