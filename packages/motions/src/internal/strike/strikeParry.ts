import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconBladeParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareStagedBladeAction } from "../striking-actions/prepareStagedBladeAction";

/**
 * Play a parry of the action named by the scene.
 */
export function strikeParry(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["parry"]>,
): IAutoMovieMotionHumanPrepared {
  return prepareStagedBladeAction(context, "parry");
}
