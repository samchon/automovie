import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { WARDROBE_OVERHEAD } from "./WARDROBE_OVERHEAD";
import { declareWardrobeOverheadClock } from "./declareWardrobeOverheadClock";

/** Lower the held loop round the recipient's head and let them wear it. */
export function wardrobePlaceOverHead(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IPlaceOverHead>,
): ReturnType<typeof WARDROBE_OVERHEAD> {
  const { prop, partner, side }: AutoMovieMotionHumanWardrobe.IPlaceOverHead =
    context.params;
  return WARDROBE_OVERHEAD(context, {
    timing: declareWardrobeOverheadClock(context.params),
    operands: [
      {
        type: "reachOverHead",
        props: {
          type: "neckLoop",
          prop,
          partner,
          ...(side === undefined ? {} : { side }),
          times: { lifted: "lifted", placed: "placed", release: "release" },
        },
      },
    ],
  });
}
