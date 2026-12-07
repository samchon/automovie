import type { IAutoMoviePose } from "@automovie/interface";

import type { IHumanGoalKey } from "./IHumanGoalKey";

/** A key posture with the pose that meets its goals. */
export interface IHumanShownGoalKey extends IHumanGoalKey {
  /** The pose that meets its goals. */
  pose: IAutoMoviePose;
}
