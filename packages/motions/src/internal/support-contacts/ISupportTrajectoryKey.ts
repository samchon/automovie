import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { type ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import { type SupportContactPlace } from "../../internal/support-contacts/SupportContactPlace";

/*
 * A solved key as the level bearings read it.
 */
export interface ISupportTrajectoryKey {
  /*
   * The key posture, whose yaw orders the flat foot.
   */
  posture: IAutoMovieMotionHumanPosture;

  /*
   * The contacts it rests on.
   */
  contacts: readonly ISupportContactPlaced[];

  /*
   * Where those contacts are.
   */
  place: SupportContactPlace;
}
