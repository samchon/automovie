import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPickUp,
} from "@automovie/interface";

import type { pickUpIntercept } from "./pickUpIntercept";
import { planPickUpGrasp } from "./planPickUpGrasp";
import { resolvePickUpLift } from "./resolvePickUpLift";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";

/** Match the prop's incoming motion before the ordinary upright lift. */
export function planMovingPickUpGrasp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  interception: ReturnType<typeof pickUpIntercept>,
): IAutoMovieMotionHumanActionPlan {
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    context.params.hand,
  );
  return planPickUpGrasp(context, side, resolvePickUpLift(context, side), {
    type: "moving",
    interception,
  })!;
}
