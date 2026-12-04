import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareDisplayHumanPosture } from "../../posture/internal/prepareDisplayHumanPosture";
import type { IHumanGoalKey } from "../../compose/prepared/IHumanGoalKey";

/*
 * One key posture as it is displayed, its goals fitted once.
 */
export function prepareDisplayHumanGoalKey(
  context: IAutoMovieMotionHumanActionContext,
): (key: IHumanGoalKey) => IAutoMoviePose {
  const display: ReturnType<typeof prepareDisplayHumanPosture> =
    prepareDisplayHumanPosture(context.body, context.entry.pose);
  return (key: IHumanGoalKey): IAutoMoviePose => {
    context.work?.({
      kind: "fit",
      operation: "displayHumanPosture",
      command: "prepareHumanGoalTracks",
    });
    return display(key.posture);
  };
}
