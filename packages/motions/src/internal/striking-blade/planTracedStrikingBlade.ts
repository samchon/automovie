import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStrikingBlade,
} from "@automovie/interface";
import { prepareTracedStrikingBlade } from "./prepareTracedStrikingBlade";
import { planStrikingBlade } from "./planStrikingBlade";

/**
 * Build the traced blade stroke with the supplied entry-to-guard arm travel in
 * metres.
 */
export function planTracedStrikingBlade(
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanStrikingBlade.IStroke,
  travel: number,
): IAutoMovieMotionHumanActionPlan {
  return prepareTracedStrikingBlade(
    (context, stroke, along) =>
      planStrikingBlade(context, stroke, along, undefined, stroke.support === null),
    context,
    stroke,
    travel,
  );
}
