import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { SURFACE_SWIM_CUTS } from "./SURFACE_SWIM_CUTS";
import { prepareSurfaceStroke } from "./prepareSurfaceStroke";

/**
 * Prepare the stroke on its own clock and keep the final relaxed pose.
 *
 * A dog paddle changes position. A falter reaches a breath so a recovery
 * stroke can take over at relax. The stroke ends immersed, as `Base.swim`
 * does, so the swimmer treads water or swims on without entering again.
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
    base: prepareHumanPlan({ ...stroke, base: { kind: "immersed" } }),
    parts: [],
    family: "swim",
    interrupts: SURFACE_SWIM_CUTS,
  });
}
