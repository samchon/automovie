import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { SUPPORT_CUTS } from "./SUPPORT_CUTS";

/**
 * Transfer body weight through an ordered sequence of supported stances.
 */
export function terrainSupport(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const supported = AutoMovieMotionHumanBase.support(context, context.params);
  if (!supported.success && supported.value === null) return { ...supported, value: null };
  const base = supported.value;
  const end: number | undefined = base.end;
  if (end === undefined) {
    if (supported.success) throw new Error("Prepared support stances have no end");
    return { ...supported, value: null };
  }
  const yields: AutoMovieMotionHumanChannelClaim[] = ["head"];
  if (!base.contacts.some(({ part }): boolean => part === "leftHand"))
    yields.push("leftArm", "leftHand");
  if (!base.contacts.some(({ part }): boolean => part === "rightHand"))
    yields.push("rightArm", "rightHand");
  const value: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "support", length: end, fixed: true, event: false },
      ],
    }),
    base,
    parts: [],
    family: "support",
    interrupts: SUPPORT_CUTS,
    yields,
  });
  return { ...supported, value };
}
