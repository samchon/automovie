import type { IAutoMovieResult } from "@automovie/interface";

import type { IWindFinding } from "./IWindFinding";

/** Give a value with everything that is wrong with what it was made of or was assumed. Only assumptions leave it a success. */
export function answerWind<Value>(
  value: Value,
  told: readonly IWindFinding[],
): IAutoMovieResult<Value, IWindFinding> {
  const errors: readonly IWindFinding[] = told.filter(
    ({ severity }) => severity === "error",
  );
  const warnings: readonly IWindFinding[] = told.filter(
    ({ severity }) => severity === "warning",
  );
  const beside: { readonly warnings?: readonly IWindFinding[] } = warnings.length === 0
    ? {}
    : { warnings };
  return errors.length === 0
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
