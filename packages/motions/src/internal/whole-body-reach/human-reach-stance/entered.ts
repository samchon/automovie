import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IStance as IPickUpPostureStance } from "../../pickup/pick-up-posture/IStance";

/** A stance holding the entered posture. */
export function entered(
  posture: IAutoMovieMotionHumanPosture,
): IPickUpPostureStance {
  return { posture, at: () => posture, lower: (lowered) => lowered };
}
