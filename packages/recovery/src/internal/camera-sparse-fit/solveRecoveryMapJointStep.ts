import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapJointBlock,
  IAutoMovieRecoveryMapJointStep,
} from "@automovie/interface";

import { factorRecoveryMapJointStep } from "./factorRecoveryMapJointStep";

/**
 * Compute a joint camera and landmark step from bounded original-design
 * blocks.
 */
export function solveRecoveryMapJointStep(
  blocks: readonly IAutoMovieRecoveryMapJointBlock[],
  minimumRatio: number,
  damping: number,
  budget: IAutoMovieRecoveryCameraMapBudget,
  retainMetric: boolean | undefined = false,
): IAutoMovieRecoveryMapJointStep {
  return factorRecoveryMapJointStep(blocks, minimumRatio, budget).solve(
    damping,
    retainMetric,
  ).step;
}
