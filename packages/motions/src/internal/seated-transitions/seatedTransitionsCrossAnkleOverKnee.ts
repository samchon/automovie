import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrossAnkleOverKnee,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../../authoring/index";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ANKLE_CROSS_ACCEPTS } from "./ANKLE_CROSS_ACCEPTS";
import { ANKLE_CROSS_CUTS } from "./ANKLE_CROSS_CUTS";

/**
 * Rest one ankle across the other knee and return it to the floor.
 */
export function seatedTransitionsCrossAnkleOverKnee(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossAnkleOverKnee>,
): IAutoMovieMotionHumanPrepared {
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.foot(
    context,
    context.params.side,
  );
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const hold: number = AutoMovieMotionHumanRefusal.Bound.least(
    "seconds",
    context.params.hold ?? 1,
    0,
    "s",
  );
  const travel: IAutoMovieMotionHumanPhases.Length = {
    type: "action-tempo",
    seconds: 0.85,
  };
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "lift" | "ankleContact" | "ankleRelease" | "footDown" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: travel, fixed: true, event: false },
      { name: "ankleContact", length: hold, fixed: true, event: false },
      { name: "ankleRelease", length: travel, fixed: true, event: false },
      { name: "footDown", length: 0, event: false },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.leg(context, {
        phases,
        type: "ankleCross",
        side,
        target: { type: "segment", link: `${other}UpperLeg`, share: 1 },
        contact: "ankleContact",
        release: "ankleRelease",
        back: "footDown",
      }),
    ],
    family: "crossAnkleOverKnee",
    decisive: "ankleContact",
    accepts: ANKLE_CROSS_ACCEPTS,
    interrupts: ANKLE_CROSS_CUTS,
  });
}
