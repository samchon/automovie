import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IFinding } from "./IFinding";

/** Give a value with everything that is wrong with it. Only warnings leave it a success. */
export function answerWith<Value>(
  value: Value,
  told: readonly IFinding[],
): IAutoMovieStagingResult<Value, Value> {
  const errors: readonly IFinding[] = told.filter(
    ({ severity }) => severity === "error",
  );
  const warnings: readonly IFinding[] = told.filter(
    ({ severity }) => severity !== "error",
  );
  const beside: { readonly warnings?: readonly IFinding[] } = warnings.length === 0
    ? {}
    : { warnings };
  return errors.length === 0
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
