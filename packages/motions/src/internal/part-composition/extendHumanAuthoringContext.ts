import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** Keep the existing layers below the added parts. */
export function extendHumanAuthoringContext(
  context: IAutoMovieMotionHumanActionContext,
  beneath: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieMotionHumanActionContext {
  return { ...context, beneath: [...(context.beneath ?? []), ...beneath] };
}
