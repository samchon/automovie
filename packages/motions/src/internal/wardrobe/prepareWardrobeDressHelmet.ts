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

/** Seat the helmet with opposed grips until custody transfers to the head. */
export function prepareWardrobeDressHelmet(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IHelmet>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { prop }: AutoMovieMotionHumanWardrobe.IHelmet = context.params;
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
            prop,
            wear: "wear",
            times: { lifted: "lifted", placed: "placed", release: "release" },
          },
        },
      ],
      interrupts: WARDROBE_RECOVERY_CUTS,
    }),
    timing,
  );
}
