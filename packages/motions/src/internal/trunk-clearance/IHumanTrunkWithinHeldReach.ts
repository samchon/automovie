import type { AutoMovieHumanSide } from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";

/** A held prop's wrist goal. */
export interface IHumanTrunkWithinHeldReach {
  side: AutoMovieHumanSide;
  read: HumanReachTrajectoryRead;
}
