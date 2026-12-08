import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";

/** A part that carries only the report entries of quantities a law drew. */
export function reportHumanVariations(
  uses: readonly IAutoMovieMotionHumanVariation.IUse[],
): IAutoMovieMotionHumanPreparedPart {
  return prepareHumanPart({ variations: [...uses] });
}
