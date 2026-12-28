import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryError,
} from "../contracts";

import type { IRecoveryMapSize } from "./IRecoveryMapSize";
import type { IRecoveryMapStorage } from "./IRecoveryMapStorage";
import { estimateRecoveryMapStorage } from "./estimateRecoveryMapStorage";

/**
 * Compare the matrices of one joint fit with the caller's memory limits before
 * any of them exists.
 *
 * @returns Nothing when the fit is within the limits or none was given.
 */
export function refuseRecoveryMapStorage(
  size: IRecoveryMapSize,
  budget: IAutoMovieRecoveryCameraMapBudget,
): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.ICameraBudget> | undefined {
  const { design, elimination, factor, total }: IRecoveryMapStorage = estimateRecoveryMapStorage(
    size,
  );
  for (const [field, required] of [
    [
      "maxLinearEntries",
      Math.max(design, elimination, factor) / Float64Array.BYTES_PER_ELEMENT,
    ],
    ["maxResidentLinearEntries", total / Float64Array.BYTES_PER_ELEMENT],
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
