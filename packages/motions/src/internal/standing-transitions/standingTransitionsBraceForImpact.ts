import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLexiconPoseParams, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";

/**
 * Set a lowered, staggered stance with raised palms before an impact.
 */
export function standingTransitionsBraceForImpact(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconPoseParams["braceForImpact"]
  >,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanEveryday.brace({
    ...context,
    params: { ...context.params, kind: "impact" },
  });
}
