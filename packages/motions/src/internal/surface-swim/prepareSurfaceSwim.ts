import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { prepareSurfaceStroke } from "./prepareSurfaceStroke";
import { SURFACE_SWIM_CUTS } from "./SURFACE_SWIM_CUTS";

/**
 * Prepare the stroke on its own clock and keep the final relaxed pose.
 *
 * A dog paddle changes position. A falter reaches a breath so a recovery
 * stroke can take over at relax.
 */
export function prepareSurfaceSwim(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwim.IParams>,
): IAutoMovieMotionHumanPrepared {
  const stroke: IHumanPlan = prepareSurfaceStroke(context);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "surface", length: stroke.end, fixed: true, event: false },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(stroke),
    parts: [],
    family: "swim",
    interrupts: SURFACE_SWIM_CUTS,
  });
}
