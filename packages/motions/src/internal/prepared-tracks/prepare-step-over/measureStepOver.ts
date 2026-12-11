import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../../authoring/AutoMovieMotionHumanDominance";
import type { IClock as IStepOverPathClock } from "../../foot-support/step-over-path/IClock";
import { measure as stepOverPathMeasure } from "../../foot-support/step-over-path/measure";
import { measureStart } from "../../foot-support/step-over-path/measureStart";
import { readObstacle as prepareStepOverReadObstacle } from "./readObstacle";

/** Time the two swings and report the entered body's near-edge range. */
export function measureStepOver(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IMeasureOver,
): IAutoMovieMotionHumanStep.IOverMeasure {
  const obstacle = prepareStepOverReadObstacle(context, props.obstacle);
  const lead = AutoMovieMotionHumanDominance.foot(context, props.lead);
  const { standOff } = measureStart(context, obstacle, lead);
  const { leading, trailing }: IStepOverPathClock = stepOverPathMeasure(
    context.body.measure.hipHeight,
  );
  return {
    lead: leading.end - leading.start,
    trail: trailing.end - trailing.start,
    standOff,
  };
}
