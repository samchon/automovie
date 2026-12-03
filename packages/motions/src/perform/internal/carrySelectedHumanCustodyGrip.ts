import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";

/** A second hand steadies the active holder. A new grip can take it over. */
function carry(has: IHumanCustody, grip: IAutoMovieMotionHumanPerformanceState.IGrip, place: number): void {
  const { active, places } = has;
  if (
    active !== undefined &&
    active.bone === undefined &&
    active.mount === undefined &&
    grip.bone === undefined &&
    grip.mount === undefined &&
    active.subject === grip.subject &&
    active.side !== grip.side
  ) {
    has.steady = grip;
    places.steady = place;
  } else {
    has.active = grip;
    has.steady = undefined;
    places.active = place;
    places.steady = -1;
  }
}

export { carry as carrySelectedHumanCustodyGrip };
