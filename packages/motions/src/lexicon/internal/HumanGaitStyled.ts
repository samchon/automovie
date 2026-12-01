import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { walk } from "../../compose/locomotion/walk";
import { walkCuts } from "../../compose/locomotion/walkCuts";

/*
 * A walk in a gait of its own, under a name: the walk's cuts and yields,
 * planned by its stepping plan.
 */
export function HumanGaitStyled<P extends IAutoMovieMotionHumanGait.IParams>(
  name: string,
  gait: (
    context: IAutoMovieMotionHumanActionContext<P>,
  ) => IAutoMovieMotionHumanWalkGait,
): IAutoMovieMotionHumanActionLaw<P> {
  return {
    name,
    family: walk.name,
    interrupts: walkCuts,
    yields: walk.yields,
    plan: (
      context: IAutoMovieMotionHumanActionContext<P>,
    ): IAutoMovieMotionHumanActionPlan =>
      AutoMovieMotionHumanStep.gait(context, { gait: gait(context) }),
  };
}
