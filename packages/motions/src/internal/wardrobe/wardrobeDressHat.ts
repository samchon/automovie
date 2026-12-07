import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { prepareWardrobeHeadwearItem } from "./prepareWardrobeHeadwearItem";

import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";

/**
 * Put a held hat onto the crown.
 */
export function wardrobeDressHat(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IDressRow>,
): IAutoMovieMotionHumanPrepared {
  return prepareWardrobeHeadwearItem(context, "hat");
}
