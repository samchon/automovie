import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import { prepareWardrobeOverheadPhases } from "./prepareWardrobeOverheadPhases";

/** Guide the neck loop above the stationary recipient before releasing it. */
export function prepareWardrobePlaceOverHead(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IPlaceOverHead>,
): IAutoMovieMotionHumanPrepared {
  const { prop, partner, side }: AutoMovieMotionHumanWardrobe.IPlaceOverHead = context.params;
  const phases: ReturnType<typeof prepareWardrobeOverheadPhases> = prepareWardrobeOverheadPhases(
    context,
    context.params,
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.overHead(context, {
        type: "neckLoop",
        phases,
        prop,
        partner,
        ...(side === undefined ? {} : { side }),
        times: { lifted: "lifted", placed: "placed", release: "release" },
      }),
    ],
    family: "dress",
    decisive: "release",
    interrupts: WARDROBE_RECOVERY_CUTS,
  });
}
