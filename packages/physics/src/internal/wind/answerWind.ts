import type { IAutoMovieResult } from "@automovie/interface";

import type { IWindFinding } from "./IWindFinding";

/** Give a value with everything that is wrong with what it was made of. */
export function answerWind<Value>(
  value: Value,
  errors: readonly IWindFinding[],
): IAutoMovieResult<Value, IWindFinding> {
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
