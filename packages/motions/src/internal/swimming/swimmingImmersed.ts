import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSwimImmersed,
} from "@automovie/interface";

import { compileSwimmingImmersed } from "./compileSwimmingImmersed";

/**
 * Float, glide head first or perform one breaststroke in still water.
 */
export function swimmingImmersed(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwimImmersed>,
): ReturnType<typeof compileSwimmingImmersed> {
  return compileSwimmingImmersed(context, context, {});
}
