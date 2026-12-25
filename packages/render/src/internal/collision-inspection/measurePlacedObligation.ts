import type { IAutoMovieCompilerInspection } from "@automovie/interface";

import type { ICollisionCheckInput } from "./ICollisionCheckInput";
import type { IPlacedObligation } from "./IPlacedObligation";
import { checked } from "./checked";
import { measureContinuity } from "./measureContinuity";

/**
 * Measure one placed obligation with Engine's canonical predicates.
 *
 * A raw track reports its prepared clip findings. The witness of a continuous
 * step carries the observed point, each measure with its limit and unit, and
 * its film interval.
 *
 * @param input The obligation's observations and limits.
 * @returns The measured violations and witness, or the coverage reason.
 */
export function measurePlacedObligation(
  input: ICollisionCheckInput,
  inspection: IAutoMovieCompilerInspection,
): IPlacedObligation {
  if (input.kind === "track")
    return input.violations === undefined
      ? {
          success: false,
          type: "unsupported",
          code: "no-source-admission",
          reason: "No raw source clip admission was supplied.",
        }
      : checked(input.violations);
  return measureContinuity(input, inspection);
}
