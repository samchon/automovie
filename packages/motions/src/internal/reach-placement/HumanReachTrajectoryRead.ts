import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { IHumanReachSample } from "./IHumanReachSample";

/** A limb goal on the posture carried at an action second. */
export type HumanReachTrajectoryRead = IHumanReachSample<IAutoMovieHumanLimbGoal> & {
  /** The material target before folding, only for a requested level shift. */
  material?: (time: number) => {
    read: IHumanReachSample<IAutoMovieHumanLimbGoal>;
    radius: number;
  } | undefined;
};
