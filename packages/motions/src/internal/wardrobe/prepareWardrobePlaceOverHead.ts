import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import { prepareWardrobeOverheadDress } from "./prepareWardrobeOverheadDress";
import { prepareWardrobeOverheadPhases } from "./prepareWardrobeOverheadPhases";

/** Guide the neck loop above the stationary recipient before releasing it. */
export function prepareWardrobePlaceOverHead(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IPlaceOverHead>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { prop, partner, side }: AutoMovieMotionHumanWardrobe.IPlaceOverHead = context.params;
  const timing: ReturnType<typeof prepareWardrobeOverheadPhases> = prepareWardrobeOverheadPhases(
    context,
    context.params,
  );
  if (!timing.success) return timing;
  const phases: typeof timing.value = timing.value;
  return withContactWarnings(
    prepareWardrobeOverheadDress(context, {
      clocks: [phases],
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
      interrupts: WARDROBE_RECOVERY_CUTS,
    }),
    timing,
  );
}
