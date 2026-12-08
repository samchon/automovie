import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";
import { prepareWardrobeHeadwearItem } from "./prepareWardrobeHeadwearItem";

/**
 * Put a held hat onto the crown.
 */
export function wardrobeDressHat(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IDressRow>,
): IAutoMovieMotionHumanPrepared {
  return prepareWardrobeHeadwearItem(context, "hat");
}
