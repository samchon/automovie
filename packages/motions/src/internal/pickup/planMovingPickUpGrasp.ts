import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPickUp,
} from "@automovie/interface";

import type { pickUpIntercept } from "../../handling/internal/pickUpIntercept";
import { planPickUpGrasp } from "./planPickUpGrasp";
import { resolvePickUpLift } from "./resolvePickUpLift";

/** Match the prop's incoming motion before the ordinary upright lift. */
export function planMovingPickUpGrasp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  interception: ReturnType<typeof pickUpIntercept>,
): IAutoMovieMotionHumanActionPlan {
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  return planPickUpGrasp(context, side, resolvePickUpLift(context, side), {
    type: "moving",
    interception,
  })!;
}
