import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { AutoMovieMotionHumanTerrain } from "../../terrain/AutoMovieMotionHumanTerrain";
import { HUMAN_SUPPORT_SCRAMBLE } from "../ground-contact/support-transitions/HUMAN_SUPPORT_SCRAMBLE";

/**
 * Scramble onto a ledge over the palms, right knee and left foot.
 */
export function terrainScramble(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IRow>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanTerrain.support({
    ...context,
    params: { ...context.params, ...HUMAN_SUPPORT_SCRAMBLE },
  });
}
