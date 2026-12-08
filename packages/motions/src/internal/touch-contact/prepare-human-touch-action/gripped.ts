import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrip } from "../../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../authoring/AutoMovieMotionHumanReach";
import type { GripInstant } from "./GripInstant";

/**
 * One hand's hold of a prop affordance that declares a grip (a rail's bar, a
 * handle): the hand takes it as a grip does, holds it for the touch's `hold`
 * and lets go at `relax`, without carrying the prop
 * (`AutoMovieMotionHumanGrip.on`).
 */
export function gripped(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  target: IAutoMovieMotionFrameTargetSite,
  side: AutoMovieHumanSide,
  hold: number,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const travel: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: `${side}Arm`,
    side,
    target,
  })(0).travel;
  const phases: IAutoMovieMotionHumanPhases<GripInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "reach",
          length: { type: "transport", reach: travel },
          event: false,
        },
        { name: "strokeStart", length: hold, still: true },
        { name: "relax", length: { type: "transport", reach: travel } },
      ],
      names: { strokeStart: "ready", relax: "strokeEnd" },
    });
  return {
    phases,
    // A hand holding a prop stays with its hold unless the touch moves it.
    base: AutoMovieMotionHumanBase.entered(context, { phases, heldHands: "custody" }),
    decisive: "strokeStart",
    parts: [
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target,
        side,
        start: "start",
        time: "strokeStart",
        release: "relax",
        back: "end",
      }),
    ],
  };
}
