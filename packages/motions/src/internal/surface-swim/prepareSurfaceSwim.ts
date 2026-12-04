import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { prepareSurfaceStroke } from "./prepareSurfaceStroke";

/** Let a new stroke enter once the preceding bout reaches relax. */
const SURFACE_SWIM_CUTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "swim", window: "fromRelax", blend: "smooth" }],
  });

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
