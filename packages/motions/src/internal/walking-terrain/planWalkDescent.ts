import type { IWalkDescentPlan } from "./IWalkDescentPlan";
import { WALK_DESCENT_SAMPLES } from "./WALK_DESCENT_SAMPLES";
import { WALK_DESCENT_START } from "./WALK_DESCENT_START";
import { WALK_DESCENT_STEP } from "./WALK_DESCENT_STEP";

/**
 * Schedule a swing's descent.
 * Parameter need: The lowering the swinging leg asks at a share of its swing,
 * metres, negative by its slack.
 * Returns: The schedule, meeting the claim at its largest sampled value with
 * the claim's rate and acceleration there, by backward differences.
 */
export function planWalkDescent(need: (u: number) => number): IWalkDescentPlan {
  // The leg folds through mid-swing and asks nothing there, so the search
  // starts a quarter into the second half and runs to the strike.
  let end: number = 1;
  let most: number = need(1);
  for (let k: number = WALK_DESCENT_SAMPLES /
    4; k < WALK_DESCENT_SAMPLES; k++) {
    const u: number = WALK_DESCENT_START +
      ((1 -
      WALK_DESCENT_START) *
      k) / WALK_DESCENT_SAMPLES;
    const value: number = need(u);
    if (value > most) {
      most = value;
      end = u;
    }
  }
  const before: number = need(end - WALK_DESCENT_STEP);
  const earlier: number = need(end - 2 * WALK_DESCENT_STEP);
  return {
    end,
    need: most,
    rate: (3 * most - 4 * before + earlier) / (2 * WALK_DESCENT_STEP),
    bend: (most - 2 * before + earlier) / (WALK_DESCENT_STEP * WALK_DESCENT_STEP),
  };
}
