import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTouch,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrip } from "../../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../authoring/AutoMovieMotionHumanReach";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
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
): IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepareResult, IAutoMovieMotionError, null> {
  const travel: ReturnType<typeof readHumanValidation<number>> = readHumanValidation(context, () => AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: `${side}Arm`,
    side,
    target,
  })(0).travel);
  if (!travel.success) return travel;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"reach" | "strokeStart" | "relax", "ready" | "strokeEnd">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "reach",
          length: { type: "transport", reach: travel.value },
          event: false,
        },
        { name: "strokeStart", length: hold, still: true },
        { name: "relax", length: { type: "transport", reach: travel.value } },
      ],
      names: { strokeStart: "ready", relax: "strokeEnd" },
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<GripInstant> = clock.value;
  const value: IAutoMovieMotionHumanAuthoring.IPrepareResult = {
    phases,
    // A hand holding a prop stays with its hold unless the touch moves it.
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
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
  return withContactWarnings({ success: true, value }, clock);
}
