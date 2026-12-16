import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { preserveHumanSettlement } from "./preserveHumanSettlement";

/** Keep the existing layers below the added parts. */
export function extendHumanAuthoringContext(
  context: IAutoMovieMotionHumanActionContext,
  beneath: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieMotionHumanActionContext {
  return preserveHumanSettlement(context, {
    ...context,
    beneath: [...(context.beneath ?? []), ...beneath],
  });
}
