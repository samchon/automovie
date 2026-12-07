import type {
  IAutoMovieHumanLimbGoal,
  IAutoMoviePose,
} from "@automovie/interface";

import type { ISite as IHumanArmTrajectoryModelSite } from "../../arm-trajectory/human-arm-trajectory-model/ISite";

/**
 * One real displayed pose and the work constraint it carries at its second.
 */
export interface IWaypoint {
  time: number;
  pose: IAutoMoviePose;
  goal: IAutoMovieHumanLimbGoal;
  site: IHumanArmTrajectoryModelSite | undefined;
}
