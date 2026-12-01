import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { orderHumanLimbs } from "../../posture/internal/orderHumanLimbs";
import type { IPreparedPostureClosed } from "./IPreparedPostureClosed";
import { bearPreparedToes } from "./bearPreparedToes";
import { layPreparedGoal } from "./layPreparedGoal";

/*
 * Place a closed posture's planted limbs again over a transition's offsets, in
 * closed form at their prepared fits, so the offsets move no plant.
 */
export function plantPreparedPosture(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  closed: IPreparedPostureClosed,
): void {
  bearPreparedToes(props.body, posture, closed.plants, closed.toes);
  for (const limb of orderHumanLimbs(closed.plants)) {
    const goal: IAutoMovieHumanLimbGoal | undefined = closed.plants[limb];
    if (goal !== undefined)
      layPreparedGoal(
        props,
        posture,
        [posture],
        closed.fits,
        limb,
        goal,
        closed.share,
      );
  }
}
