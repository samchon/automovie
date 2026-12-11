import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IObstacle as IHumanObstacleObstacle } from "../../obstacle-clearance/human-obstacle/IObstacle";
import { prepareHumanObstacle } from "../../obstacle-clearance/prepareHumanObstacle";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";

/** Read the fixed obstacle at placement, translating a missing prop refusal. */
export function readObstacle(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMovieResult<IHumanObstacleObstacle, IAutoMovieMotionError, null> {
  const bound: IAutoMovieResult<IAutoMovieMotionHumanPropReader, IAutoMovieMotionError, null> = readHumanValidation(context, () => context.prop(subject));
  if (!bound.success) {
    return {
      ...bound,
      errors: bound.errors.map((error): IAutoMovieMotionError =>
        error.kind === "affordance" && error.value === subject
          ? { ...error, kind: "participant", axis: "obstacle", path: "obstacle" }
          : error),
    };
  }
  const read: IAutoMovieMotionHumanPropReader = bound.value;
  if (read.prop.fixed !== true || read.prop.motion !== undefined ||
    read.prop.hasArticulations === true)
    return humanValidationFailure(context, [{
      kind: "affordance",
      axis: "obstacle",
      value: subject,
      reason: "the crossing needs an obstacle that keeps its pose across both swings",
      fix: "use fixed obstacle geometry",
    }]);
  return readHumanValidation(context, () => prepareHumanObstacle({ offset: context.offset, prop: () => read }, subject)(
    context.entry.posture.root,
  ));
}
