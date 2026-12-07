import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconBladeParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareStagedBladeAction } from "../striking-actions/prepareStagedBladeAction";

/**
 * Play the stage footwork between two floor marks.
 */
export function strikeStageBladeFootwork(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["stageBladeFootwork"]>,
): IAutoMovieMotionHumanPrepared {
  return prepareStagedBladeAction(context, "stageBladeFootwork");
}
