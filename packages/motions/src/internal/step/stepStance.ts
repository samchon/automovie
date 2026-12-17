import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanReachEntityOf } from "../reach-placement/humanReachEntityOf";
import { prepareHumanReachMeasuredTarget } from "../reach-placement/prepareHumanReachMeasuredTarget";
import type { INeed } from "./INeed";
import { limbOf } from "./limbOf";
import { measureStepStance } from "./measureStepStance";

/**
 * Chooses the base pose for a set of goals: the first candidate, in the order
 * given, whose stance brings every goal within reach.
 */
export function stepStance(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IStanceProps,
): IAutoMovieResult<IAutoMovieMotionHumanStep.IStance, IAutoMovieMotionError, null> {
  const needs: INeed[] = [];
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  for (const goal of props.goals) {
    const carried: ReturnType<typeof limbOf> = limbOf(
      context,
      goal.effector,
      context.entry.holds,
    );
    warnings.push(...(carried.warnings ?? []));
    if (!carried.success) {
      errors.push(...carried.errors);
      continue;
    }
    const limb: IAutoMovieMotionHumanReach.Limb = carried.value;
    const reach = prepareHumanReachMeasuredTarget(context, {
      limb,
      side: limb === "leftArm" || limb === "leftLeg" ? "left" : "right",
      effector: goal.effector,
      ...(goal.align === undefined ? {} : { align: goal.align }),
      ...(goal.margin === undefined ? {} : { margin: goal.margin }),
    }, false)(goal.offset === undefined
      ? goal.target
      : { type: "offset", of: goal.target, transform: goal.offset })(0);
    warnings.push(...(reach.warnings ?? []));
    if (!reach.success) {
      errors.push(...reach.errors);
      continue;
    }
    const { measured, root, end } = reach.value;
    const entity: string | undefined = humanReachEntityOf(context, goal.target);
    needs.push({
      root,
      target: end,
      reach: measured.reach,
      carried: entity !== undefined && entity === context.subject,
    });
  }
  if (errors.length !== 0)
    return withContactWarnings({ success: false, value: null, errors }, { warnings });
  return withContactWarnings(
    measureStepStance(context, needs, props.candidates),
    { warnings },
  );
}
