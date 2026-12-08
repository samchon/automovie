import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import type { IPlacedObligation } from "./IPlacedObligation";

/**
 * A checked outcome without a witness.
 */
export function checked(
  violations: readonly IAutoMovieConstraintViolation[],
): IPlacedObligation {
  return { success: true, violations, witness: {} };
}
