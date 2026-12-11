import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";
import { prepareWardrobeJacketSeat } from "./prepareWardrobeJacketSeat";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import { METADATA } from "./wardrobe/METADATA";

/** Place the held socket on the wearer's collar and return the free hand. */
export function prepareWardrobeJacketOn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IJacketOn>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const admitted = prepareWardrobeJacketSeat(context, context.params);
  if (!admitted.success) return admitted;
  const seat = admitted.value;
  const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "jacketWorn" | "end" | "relax"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: { type: "transport", reach: seat.reach }, event: false },
        { name: "jacketWorn", length: { type: "transport", reach: seat.reach } },
      ],
      names: { end: "relax" },
    });
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(context, {
    ...METADATA,
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [seat.place(phases, "start", "jacketWorn", "end")],
    decisive: "jacketWorn",
    interrupts: WARDROBE_RECOVERY_CUTS,
  });
  return admitted.warnings === undefined
    ? prepared
    : { ...prepared, warnings: [...admitted.warnings, ...(prepared.warnings ?? [])] };
}
