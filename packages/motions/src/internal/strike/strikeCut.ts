import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconBladeParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareStagedBladeAction } from "../striking-actions/prepareStagedBladeAction";

/**
 * Play the staged opening cut.
 */
export function strikeCut(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["cut"]>,
): IAutoMovieMotionHumanPrepared {
  return prepareStagedBladeAction(context, "cut");
}
