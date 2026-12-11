import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryFeasibleMapReporting,
  IAutoMovieRecoveryFeasibleReportCapacity,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapPose,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareRecoveryFeasibleMapWork } from "./prepareRecoveryFeasibleMapWork";
import {
  prepareRecoveryFeasibleReportCapacity,
} from "./prepareRecoveryFeasibleReportCapacity";
import { refuseRecoveryFeasibleCapacity } from "./refuseRecoveryFeasibleCapacity";

/**
 * Admit a fixed feasible map's work and reserve its complete diagnostic
 * transfer.
 */
export function prepareRecoveryFeasibleMapReporting(
  poses: readonly IAutoMovieRecoveryMapPose[],
  landmarks: readonly IAutoMovieRecoveryMapLandmark[],
  intrinsics: readonly (readonly number[])[],
  budget: IAutoMovieRecoveryCameraMapBudget,
  options: IAutoMovieRecoveryFeasibleJointOptions,
  charge: (work: number) => void,
  capacity?: IAutoMovieRecoveryFeasibleReportCapacity,
): IAutoMovieResult<IAutoMovieRecoveryFeasibleMapReporting, IAutoMovieRecoveryError, null> {
  const work: ReturnType<typeof prepareRecoveryFeasibleMapWork> =
    prepareRecoveryFeasibleMapWork(
      poses,
      landmarks,
      intrinsics,
      budget,
      options,
      charge,
    );
  if (!work.success) return work;
  let reporting: IAutoMovieRecoveryFeasibleReportCapacity | undefined =
    capacity;
  if (reporting === undefined) {
    charge(256);
    const prepared: ReturnType<typeof prepareRecoveryFeasibleReportCapacity> = prepareRecoveryFeasibleReportCapacity(
      options.maxResidentLinearEntries,
      options.maxResidentLinearEntries,
      0,
    );
    if (!prepared.success) return prepared;
    reporting = prepared.value;
  }
  charge(64);
  if (
    reporting.sceneEntries <= 0 ||
    reporting.fitEntries > reporting.sceneEntries ||
    reporting.fitEntries > options.maxResidentLinearEntries - 512 ||
    reporting.reservedEntries <= 0
  )
    throw new Error("camera-feasible: owned reporting capacity required");
  if (work.value.retained > reporting.fitEntries)
    return refuseRecoveryFeasibleCapacity("resident", "$capacity.fitEntries", work.value.retained, reporting.fitEntries);
  charge(1984);
  return { success: true, value: { ...work.value, reporting } };
}
