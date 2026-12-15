import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareDisplayHumanPosture } from "../body-kinematics/prepareDisplayHumanPosture";
import type { IHumanGoalKey } from "./IHumanGoalKey";

/**
 * One key posture as it is displayed, its goals fitted once.
 */
export function prepareDisplayHumanGoalKey(
  context: IAutoMovieMotionHumanActionContext,
  requested: readonly AutoMovieHumanoidBone[],
): (key: IHumanGoalKey) => IAutoMoviePose {
  const display: ReturnType<typeof prepareDisplayHumanPosture> =
    prepareDisplayHumanPosture(context.body, context.entry.pose, requested);
  return (key: IHumanGoalKey): IAutoMoviePose => {
    context.work?.({
      kind: "fit",
      operation: "displayHumanPosture",
      command: "prepareHumanGoalTracks",
    });
    return display(key.posture);
  };
}
