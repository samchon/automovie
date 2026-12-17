import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPickUp,
} from "@automovie/interface";

import { span } from "../action-placement/span";
import type { IPickUpLift } from "./IPickUpLift";
import { TRIALS } from "./pick-up-grasp/TRIALS";
import { WIDENED } from "./pick-up-grasp/WIDENED";
import { pickUpStance } from "./pickUpStance";
import { planPickUpGrasp } from "./planPickUpGrasp";

/**
 * A stationary grasp that keeps the reaching arm out of its own body, planned
 * from the stances the chooser admits (`pickUpStance`'s `clear`) in turn: a
 * stance whose plan a later stage refuses as out of reach, the arm's
 * trajectory crossing the body or its fit, is left for the next admitted one,
 * up to `TRIALS`, as base placement by reachability inversion tries its
 * candidate bases in turn until one passes its checks (Vahrenkamp, Asfour and
 * Dillmann 2013, ICRA, Algorithm 1; `chooseHumanTouchStance`). A refusal of
 * any other kind stands. Each stance's widened grip (`pickUpGrasp.WIDENED`)
 * is the widened chooser's stance at the same turn.
 * Parameter context: The pick up's context.
 * Parameter side: The reaching arm.
 * Parameter liftPlan: The lift.
 * Parameter target: The grip, placed along its handle.
 * Parameter settle: The later stage a plan must pass, the plan as it passes;
 * none when absent.
 * Returns: The first plan that passes. Where none does, the earliest refusal
 * that only lacks time, which a slower clock can admit; else the first
 * stance's refusal with every later one's errors after it.
 */
export function planClearedPickUpGrasp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  side: AutoMovieHumanSide,
  liftPlan: IPickUpLift,
  target: IAutoMovieMotionHumanGrasp.ITarget,
  settle?: (
    planned: ReturnType<typeof planPickUpGrasp>,
  ) => ReturnType<typeof planPickUpGrasp>,
): ReturnType<typeof planPickUpGrasp> {
  const lift: number = liftPlan.height;
  const wider: IAutoMovieMotionHumanGrasp.ITarget = {
    ...target,
    width: target.width + WIDENED,
  };
  // The widened chooser's stances, read as far as a trial asks.
  const widened: ReturnType<typeof pickUpStance>[] = [];
  function widen(index: number): ReturnType<typeof pickUpStance> {
    while (widened.length <= index) {
      const previous: ReturnType<typeof pickUpStance> | undefined =
        widened[widened.length - 1];
      widened.push(
        previous === undefined
          ? pickUpStance(context, side, lift, wider, undefined, undefined, true)
          : previous.success && previous.value.next !== undefined
            ? previous.value.next()
            : previous,
      );
    }
    return widened[index]!;
  }
  const attempts: ReturnType<typeof planPickUpGrasp>[] = [];
  let stance: ReturnType<typeof pickUpStance> = pickUpStance(
    context,
    side,
    lift,
    target,
    undefined,
    undefined,
    true,
  );
  for (let index: number = 0; index < TRIALS; ++index) {
    const turn: number = index;
    const planned: ReturnType<typeof planPickUpGrasp> = planPickUpGrasp(
      context,
      side,
      liftPlan,
      { type: "stationary", target },
      true,
      stance,
      (): ReturnType<typeof pickUpStance> => widen(turn),
    );
    const attempt: ReturnType<typeof planPickUpGrasp> =
      settle === undefined ? planned : settle(planned);
    if (attempt.success && attempt.value !== undefined) return attempt;
    attempts.push(attempt);
    if (
      index + 1 >= TRIALS ||
      (!attempt.success &&
        !attempt.errors.every(
          (error: IAutoMovieMotionError): boolean => error.kind === "reach",
        ))
    )
      break;
    const next: NonNullable<typeof stance.value>["next"] = stance.success
      ? stance.value.next
      : undefined;
    if (next === undefined) break;
    stance = next();
    if (!stance.success) break;
  }

  // The earliest refusal that only lacks time, kept by identity for the
  // pace handover (`preparePickUp`).
  const timed: ReturnType<typeof planPickUpGrasp> | undefined = attempts.find(
    (attempt: ReturnType<typeof planPickUpGrasp>): boolean => {
      if (attempt.success || attempt.errors.length !== 1) return false;
      const timing: ReturnType<typeof span> = span(attempt.errors[0]);
      return timing !== undefined && timing.needs > timing.had;
    },
  );
  if (timed !== undefined) return timed;
  const first: ReturnType<typeof planPickUpGrasp> = attempts[0]!;
  if (first.success) return first;
  const later: IAutoMovieMotionError[] = attempts
    .slice(1)
    .flatMap(
      (
        attempt: ReturnType<typeof planPickUpGrasp>,
      ): readonly IAutoMovieMotionError[] =>
        attempt.success ? [] : attempt.errors,
    );
  return later.length === 0
    ? first
    : { ...first, errors: [...first.errors, ...later] };
}
