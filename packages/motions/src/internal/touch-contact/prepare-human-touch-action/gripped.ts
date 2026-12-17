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

import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { compileMotionFoundation } from "../../motion-compiler/composition/compileMotionFoundation";
import { prepareHumanOperand } from "../../motion-compiler/composition/prepareHumanOperand";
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
  const travel: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>> = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: `${side}Arm`,
    side,
    target,
  })(0);
  if (!travel.success) return travel;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"reach" | "strokeStart" | "relax", "ready" | "strokeEnd">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "reach",
          length: { type: "transport", reach: travel.value.travel },
          event: false,
        },
        { name: "strokeStart", length: hold, still: true },
        {
          name: "relax",
          length: { type: "transport", reach: travel.value.travel },
        },
      ],
      names: { strokeStart: "ready", relax: "strokeEnd" },
    });
  if (!clock.success) return withContactWarnings(clock, travel);
  const phases: IAutoMovieMotionHumanPhases<GripInstant> = clock.value;
  const value: IAutoMovieMotionHumanAuthoring.IPrepareResult = {
    phases,
    // A hand holding a prop stays with its hold unless the touch moves it.
    base: compileMotionFoundation("entered")(context, phases),
    decisive: "strokeStart",
    parts: [
      prepareHumanOperand(context, phases, "gripOn", {
        type: "gripOn",
        props: {
          target,
          side,
          start: "start",
          time: "strokeStart",
          release: "relax",
          back: "end",
        },
      }, 0),
    ],
  };
  return withContactWarnings({ success: true, value }, travel, clock);
}
