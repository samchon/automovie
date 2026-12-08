import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { Fitted } from "./Fitted";

/**
 * A side's leg field: the limbs holding only the leg's goal, and the seeds
 * without the leg's.
 */
export interface IHumanSwungLegLegField {
  only: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieMotionHumanPosture["limbs"];
  unseed: (seeds: Fitted) => Fitted;
}
