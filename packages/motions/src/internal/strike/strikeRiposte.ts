import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconBladeParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareStagedBladeAction } from "../striking-actions/prepareStagedBladeAction";

/**
 * Play the staged reply after a parry.
 */
export function strikeRiposte(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconBladeParams["riposte"]>,
): IAutoMovieMotionHumanPrepared {
  return prepareStagedBladeAction(context, "riposte");
}
