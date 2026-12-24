import type { IAutoMovieRecoveryRefusal } from "@automovie/interface";

import { RecoveryRefusal } from "./RecoveryRefusal";

/**
 * Read a caught error as the code and sentence of a refusal. An error without a
 * code is no answer about the input, so it becomes `internal`.
 */
export function readRecoveryRefusal(error: unknown): IAutoMovieRecoveryRefusal {
  return {
    code: error instanceof RecoveryRefusal ? error.code : "internal",
    reason: error instanceof Error ? error.message : String(error),
  };
}
