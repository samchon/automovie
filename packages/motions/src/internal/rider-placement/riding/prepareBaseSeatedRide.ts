import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanRide,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { humanRideRide } from "./humanRideRide";

/**
 * Plan the seated ride once and lay its span on the action's clock.
 */
export function prepareBaseSeatedRide(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRide.IParams,
): IAutoMovieResult<IAutoMovieMotionHumanBase.IPreparedSeatedRide, IAutoMovieMotionError, IAutoMovieMotionHumanBase.IPreparedSeatedRide | null> {
  const planned = humanRideRide.plan({ ...context, params: props });
  if (planned.value === null) return { ...planned, value: null };
  const motion = planHumanAction(planned.value, context);
  const timed = AutoMovieMotionHumanPhases.sequenceResult<"riding">(context, {
    phases: [
      {
        name: "riding",
        length: { type: "at", time: motion.end },
        event: false,
      },
    ],
  });
  const warnings = [...(planned.warnings ?? []), ...(timed.warnings ?? [])];
  const findings = warnings.length === 0 ? {} : { warnings };
  if (!timed.success)
    return {
      ...timed,
      errors: [...(planned.success ? [] : planned.errors), ...timed.errors],
      ...findings,
    };
  const value: IAutoMovieMotionHumanBase.IPreparedSeatedRide = {
    phases: timed.value,
    base: prepareHumanPlan(motion),
  };
  return { ...planned, value, ...findings };
}
