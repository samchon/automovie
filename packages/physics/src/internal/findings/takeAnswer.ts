import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IFinding } from "./IFinding";

/** Take the value of an answer, and hand on what is wrong with it. */
export function takeAnswer<Value, Fallback>(
  answer: IAutoMovieStagingResult<Value, Fallback>,
  told: IFinding[],
): Value | Fallback {
  if (!answer.success) told.push(...answer.errors);
  told.push(...(answer.warnings ?? []));
  return answer.value;
}
