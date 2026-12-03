import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { planHumanGait } from "../../compose/locomotion/planHumanGait";
import { walkCuts } from "../../compose/locomotion/walkCuts";
import { WALK_YIELDS } from "../../compose/locomotion/WALK_YIELDS";

/*
 * A walk in a gait of its own, under a name: the walk's cuts and yields,
 * planned by its stepping plan.
 */
export function prepareHumanGaitStyled<P extends IAutoMovieMotionHumanGait.IParams>(
  name: string,
  gait: (
    context: IAutoMovieMotionHumanActionContext<P>,
  ) => IAutoMovieMotionHumanWalkGait,
): IAutoMovieMotionHumanActionLaw<P> {
  return {
    name,
    family: "walk",
    interrupts: walkCuts,
    yields: WALK_YIELDS,
    plan: (
      context: IAutoMovieMotionHumanActionContext<P>,
    ): IAutoMovieMotionHumanActionPlan =>
      planHumanGait(context, { gait: gait(context) }),
  };
}
