import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { extendHumanAuthoringContext } from "../part-composition/extendHumanAuthoringContext";

/** The current context with the reach's recruited parts beneath the limb. */
export function withParts(
  context: IAutoMovieMotionHumanActionContext,
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieMotionHumanActionContext {
  return parts.length === 0
    ? context
    : extendHumanAuthoringContext(context, parts);
}
