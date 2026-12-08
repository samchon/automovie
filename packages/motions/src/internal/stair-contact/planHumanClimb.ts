import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import type { IClimbStairsStepValues } from "./plan-human-climb/IClimbStairsStepValues";
import { climb } from "./plan-human-climb/climb";

/**
 * The climb's motion: its root, trunk, legs and arms over the whole act, the
 * feet's plant windows, the rail's grip window and the steps' events, less
 * those the phases name.
 * @param context The occurrence's context.
 * @param props The flight, the pattern, the lead, the prop and the rail.
 * @param values The defaults read.
 * @returns The plan.
 * When the flight refuses the stairs, or the rail is absent or out of reach.
 */
export function planHumanClimb<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IClimb<Instant>,
  values: IClimbStairsStepValues,
): IHumanPlan {
  const plan: IHumanPlan = planHumanAction(
    climb(context, props, values),
    context,
  );
  const own: readonly string[] = props.phases
    .events()
    .map((event: IAutoMovieMotionEvent): string => event.name);
  return {
    ...plan,
    events: plan.events.filter(
      (event: IAutoMovieMotionEvent): boolean => !own.includes(event.name),
    ),
  };
}
