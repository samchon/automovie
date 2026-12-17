import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResult,
} from "@automovie/interface";

import { SUPPORT_CUTS } from "./SUPPORT_CUTS";
import { prepareTerrainSupport } from "./prepareTerrainSupport";

/**
 * Transfer body weight through an ordered sequence of supported stances.
 */
export function terrainSupport(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  return prepareTerrainSupport(context, context.params, {
    interrupts: SUPPORT_CUTS,
  });
}
