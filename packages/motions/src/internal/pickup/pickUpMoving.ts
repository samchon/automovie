import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPickUpMoving,
} from "@automovie/interface";

import { AutoMovieMotionHumanHandling } from "../../handling/AutoMovieMotionHumanHandling";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { pickUpIntercept } from "./pickUpIntercept";
import { planMovingPickUpGrasp } from "./planMovingPickUpGrasp";

/**
 * Intercept a mounted prop on a translating support at an authored time. The
 * hand matches incoming velocity at closure, brakes over the load phase, and
 * lifts with the ordinary pickup's stance, grip and cancellation rules.
 * Register this law in the performance's `laws` and the typed authoring chain.
 */
export const pickUpMoving: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPickUpMoving> =
  {
    name: "pickUpMoving",
    family: "pickUp",
    interrupts: AutoMovieMotionHumanHandling.pickUpCuts,
    plan: planPickUpMoving,
  };

/**
 * Intercept a mounted prop on a translating support at an authored time. The
 * hand matches incoming velocity at closure, brakes over the load phase, and
 * lifts with the ordinary pickup's stance, grip and cancellation rules.
 * Register this law in the performance's `laws` and the typed authoring chain.
 */
function planPickUpMoving(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUpMoving>,
): IAutoMovieMotionHumanActionPlan {
  const { closeAt } = context.params;
  const interception: NonNullable<Extract<ReturnType<typeof pickUpIntercept>, { success: true }>["value"]> = requireHumanValidation(pickUpIntercept(context, closeAt));
  return requireHumanValidation(planMovingPickUpGrasp(context, interception));
}
