import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanSwungLegJoints } from "../IHumanSwungLegJoints";
import type { IHumanSwungLegKeys } from "../IHumanSwungLegKeys";

/**
 * A swinging leg: its keys, the reader of its joints and the limbs without
 * its goal.
 */
export interface IHumanSwungLegSwinging {
  keys: IHumanSwungLegKeys;
  joints: (ratio: number) => IHumanSwungLegJoints;
  omit: (
    goals: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieMotionHumanPosture["limbs"];
}
