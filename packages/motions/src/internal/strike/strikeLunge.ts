import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconBladeParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareStagedBladeAction } from "../striking-actions/prepareStagedBladeAction";

/**
 * Play the staged lunge.
 */
export function strikeLunge(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["lunge"]>,
): IAutoMovieMotionHumanPrepared {
  return prepareStagedBladeAction(context, "lunge");
}
