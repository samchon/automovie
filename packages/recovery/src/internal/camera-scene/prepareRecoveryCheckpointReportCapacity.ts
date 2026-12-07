import type {
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoveryCheckpointReporting,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoverySceneWork,
} from "@automovie/interface";

import {
  isRecoveryMapIdentityGauge,
} from "../camera-calibration/isRecoveryMapIdentityGauge";
import {
  prepareRecoveryFeasibleReportCapacity,
} from "../camera-constraints/prepareRecoveryFeasibleReportCapacity";
import { spendRecoverySceneWork } from "./spendRecoverySceneWork";

/** Reserve reporting capacity for a direct feasible checkpoint. */
export function prepareRecoveryCheckpointReportCapacity(
  pose: IAutoMovieRecoveryMapPose,
  budget: IAutoMovieRecoveryCameraSceneBudget,
  options: IAutoMovieRecoveryFeasibleJointOptions,
  work: IAutoMovieRecoverySceneWork,
): IAutoMovieRecoveryCheckpointReporting {
  spendRecoverySceneWork(work, budget, "linearWork", 256);
  if (!isRecoveryMapIdentityGauge(pose))
    throw new Error(
      "camera-feasible: bounded full-population identity gauge required",
    );
  const feasible: IAutoMovieRecoveryFeasibleJointOptions = {
    directionBudget: {
      maxIterations: options.directionBudget.maxIterations,
      maxEntries: options.directionBudget.maxEntries,
      maxWork: options.directionBudget.maxWork,
    },
    maxResidentLinearEntries: options.maxResidentLinearEntries,
    sqpAcceleration: options.sqpAcceleration,
    adaptiveRegularization: options.adaptiveRegularization,
    laggedLagrangianMetric: options.laggedLagrangianMetric,
  };
  return {
    feasible,
    reporting: prepareRecoveryFeasibleReportCapacity(
      budget.maxResidentLinearEntries,
      feasible.maxResidentLinearEntries,
      0,
    ),
  };
}
