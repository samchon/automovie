import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { WARDROBE_OVERHEAD } from "./WARDROBE_OVERHEAD";
import { declareWardrobeOverheadClock } from "./declareWardrobeOverheadClock";

/** Seat the helmet with both hands until the head wears it. */
export function wardrobeDressHelmet(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IHelmet>,
): ReturnType<typeof WARDROBE_OVERHEAD> {
  return WARDROBE_OVERHEAD(context, {
    timing: declareWardrobeOverheadClock(context.params),
    operands: [
      {
        type: "reachOverHead",
        props: {
          prop: context.params.prop,
          wear: "wear",
          times: { lifted: "lifted", placed: "placed", release: "release" },
        },
      },
    ],
  });
}
