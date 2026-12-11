import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrossAnkleOverKnee,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../../authoring/index";
import { ANKLE_CROSS_ACCEPTS } from "./ANKLE_CROSS_ACCEPTS";
import { ANKLE_CROSS_CUTS } from "./ANKLE_CROSS_CUTS";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";

/**
 * Rest one ankle across the other knee and return it to the floor.
 */
export function seatedTransitionsCrossAnkleOverKnee(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossAnkleOverKnee>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.foot(
    context,
    context.params.side,
  );
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const hold = admitHumanNumericRange("seconds", context.params.hold ?? 1, {
    kind: "range", minimum: 0, maximum: null, unit: "s",
  });
  if (!hold.success) return hold;
  const travel: IAutoMovieMotionHumanPhases.Length = {
    type: "action-tempo",
    seconds: 0.85,
  };
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "lift" | "ankleContact" | "ankleRelease" | "footDown" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: travel, fixed: true, event: false },
      { name: "ankleContact", length: hold.value, fixed: true, event: false },
      { name: "ankleRelease", length: travel, fixed: true, event: false },
      { name: "footDown", length: 0, event: false },
    ],
  });
  const crossed = AutoMovieMotionHumanReach.leg(context, {
        phases,
        type: "ankleCross",
        side,
        target: { type: "segment", link: `${other}UpperLeg`, share: 1 },
        contact: "ankleContact",
        release: "ankleRelease",
        back: "footDown",
  });
  if (!crossed.success) return crossed;
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [crossed.value],
    family: "crossAnkleOverKnee",
    decisive: "ankleContact",
    accepts: ANKLE_CROSS_ACCEPTS,
    interrupts: ANKLE_CROSS_CUTS,
  });
  return { ...crossed, value };
}
