import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { estimateRecoveryMapStorage } from "./estimateRecoveryMapStorage";
import type { IRecoveryMapSize } from "./IRecoveryMapSize";
import type { IRecoveryMapStorage } from "./IRecoveryMapStorage";

/**
 * Compare the matrices of one joint fit with the caller's memory limits before
 * any of them exists.
 *
 * @param further Numbers that the method holds beside those of a damped fit.
 * @returns Nothing when the fit is within the limits or none was given.
 */
export function refuseRecoveryMapStorage(
  size: IRecoveryMapSize,
  budget: IAutoMovieRecoveryCameraMapBudget,
  further: number = 0,
): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.ICameraBudget> | undefined {
  const { design, elimination, factor, total }: IRecoveryMapStorage = estimateRecoveryMapStorage(size);
  for (const [field, required] of [
    ["maxLinearEntries", Math.max(Math.max(design, elimination, factor) / Float64Array.BYTES_PER_ELEMENT, further)],
    ["maxResidentLinearEntries", total / Float64Array.BYTES_PER_ELEMENT + further],
  ] as const) {
    const limit: number | undefined = budget[field];
    if (limit === undefined || required <= limit) continue;
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "recovery",
          kind: "camera-budget",
          severity: "error",
          path: `$budget.${field}`,
          value: { required, limit },
          expected: `At most ${limit} numbers in the matrices of a joint fit.`,
          reason: `camera-map: the joint fit needs ${required} numbers where ${field} allows ${limit}`,
          fix: `Raise ${field}, leave it out, or fit fewer views or landmarks.`,
        },
      ],
    };
  }
  return undefined;
}
