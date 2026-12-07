import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSupport,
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
): IAutoMovieMotionHumanPrepared {
  const base: IAutoMovieMotionHumanPreparedPart & {
    end: number;
  } = AutoMovieMotionHumanBase.support(context, context.params);
  const yields: AutoMovieMotionHumanChannelClaim[] = ["head"];
  if (!base.contacts.some(({ part }): boolean => part === "leftHand"))
    yields.push("leftArm", "leftHand");
  if (!base.contacts.some(({ part }): boolean => part === "rightHand"))
    yields.push("rightArm", "rightHand");
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "support", length: base.end, fixed: true, event: false },
      ],
    }),
    base,
    parts: [],
    family: "support",
    interrupts: SUPPORT_CUTS,
    yields,
  });
}
