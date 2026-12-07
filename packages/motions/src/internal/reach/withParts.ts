import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** The current context with the reach's recruited parts beneath the limb. */
export function withParts(
  context: IAutoMovieMotionHumanActionContext,
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieMotionHumanActionContext {
  return parts.length === 0
    ? context
    : { ...context, beneath: [...(context.beneath ?? []), ...parts] };
}
