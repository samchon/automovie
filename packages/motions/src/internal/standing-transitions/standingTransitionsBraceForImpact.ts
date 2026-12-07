import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconPoseParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { everydayBrace } from "../everyday/everydayBrace";

/**
 * Set a lowered, staggered stance with raised palms before an impact.
 */
export function standingTransitionsBraceForImpact(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconPoseParams["braceForImpact"]
  >,
): IAutoMovieMotionHumanPrepared {
  return everydayBrace({
    ...context,
    params: { ...context.params, kind: "impact" },
  });
}
