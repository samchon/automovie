import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import { prepareWardrobeOverheadPhases } from "./prepareWardrobeOverheadPhases";

/** Seat the helmet with opposed grips until custody transfers to the head. */
export function prepareWardrobeDressHelmet(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IHelmet>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const { prop }: AutoMovieMotionHumanWardrobe.IHelmet = context.params;
  const phases: ReturnType<typeof prepareWardrobeOverheadPhases> = prepareWardrobeOverheadPhases(
    context,
    context.params,
  );
  const part = AutoMovieMotionHumanReach.overHead(context, {
    phases,
    prop,
    wear: "wear",
    times: { lifted: "lifted", placed: "placed", release: "release" },
  });
  if (!part.success) return part;
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [part.value],
    family: "dress",
    decisive: "release",
    interrupts: WARDROBE_RECOVERY_CUTS,
  });
  return { ...part, value };
}
