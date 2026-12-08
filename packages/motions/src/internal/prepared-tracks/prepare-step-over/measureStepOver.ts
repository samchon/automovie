import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import type { IClock as IStepOverPathClock } from "../../foot-support/step-over-path/IClock";
import { measure as stepOverPathMeasure } from "../../foot-support/step-over-path/measure";
import { readObstacle as prepareStepOverReadObstacle } from "./readObstacle";

/** Time the two nominal swings by the crossing's existing leg-length law. */
export function measureStepOver(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureOver,
): IAutoMovieMotionHumanStep.IOverMeasure {
  prepareStepOverReadObstacle(context, props.obstacle);
  const { leading, trailing }: IStepOverPathClock = stepOverPathMeasure(
    context.body.measure.hipHeight,
  );
  return {
    lead: leading.end - leading.start,
    trail: trailing.end - trailing.start,
  };
}
