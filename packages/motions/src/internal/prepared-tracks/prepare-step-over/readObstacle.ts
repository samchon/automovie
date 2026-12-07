import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IObstacle as IHumanObstacleObstacle } from "../../obstacle-clearance/human-obstacle/IObstacle";
import { prepareHumanObstacle } from "../../obstacle-clearance/prepareHumanObstacle";

/** Read the fixed obstacle at placement, translating a missing prop refusal. */
export function readObstacle(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IHumanObstacleObstacle {
  let read: IAutoMovieMotionHumanPropReader;
  try {
    read = context.prop(subject);
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal) ||
      error.kind !== "affordance" || error.value !== subject)
      throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "obstacle",
      value: subject,
      feasible: error.feasible,
      reason: error.reason,
      fix: error.fix,
    });
  }
  if (read.prop.fixed !== true || read.prop.motion !== undefined ||
    read.prop.hasArticulations === true)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "obstacle",
      value: subject,
      reason: "the crossing needs an obstacle that keeps its pose across both swings",
      fix: "use fixed obstacle geometry",
    });
  return prepareHumanObstacle({ offset: context.offset, prop: () => read }, subject)(
    context.entry.posture.root,
  );
}
