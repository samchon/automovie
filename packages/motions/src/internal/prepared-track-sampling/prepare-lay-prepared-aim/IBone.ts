import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { preparePlacePreparedBone } from "../preparePlacePreparedBone";
import { prepareTurnPreparedJoint } from "../prepareTurnPreparedJoint";

/**
 * One bone of the chain aimed.
 */
export interface IBone {
  /** The bone. */
  bone: AutoMovieHumanoidBone;

  /** Its world frame in a posture. */
  place: ReturnType<typeof preparePlacePreparedBone>;

  /** Its turn from the angles beneath it. */
  turn: ReturnType<typeof prepareTurnPreparedJoint>;

  /** Its weight of the turn that remains. */
  weight: number;
}
