import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanRide,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { humanRideRide } from "./humanRideRide";

/**
 * Plan the seated ride once and lay its span on the action's clock.
 */
export function prepareBaseSeatedRide(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRide.IParams,
): IAutoMovieMotionHumanBase.IPreparedSeatedRide {
  const motion: IHumanPlan = planHumanAction(
    humanRideRide.plan({ ...context, params: props }),
    context,
  );
  return {
    phases: AutoMovieMotionHumanPhases.sequence<"riding">(context, {
      phases: [
        {
          name: "riding",
          length: { type: "at", time: motion.end },
          event: false,
        },
      ],
    }),
    base: prepareHumanPlan(motion),
  };
}
