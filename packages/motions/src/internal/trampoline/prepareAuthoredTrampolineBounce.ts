import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanApparatus } from "../../exercise/AutoMovieMotionHumanApparatus";

/** Bind the bounce primitive to its authored spring-bed window. */
export function prepareAuthoredTrampolineBounce(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.ITrampolineBounce>,
): IAutoMovieMotionHumanPrepared {
  const { seconds, ...bed }: AutoMovieMotionHumanApparatus.ITrampolineBounce = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "bounce" | "end" | "relax"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "bounce", length: seconds, fixed: true, event: false }],
    names: { end: "relax" },
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanFlight.bounce(context, {
      ...bed,
      phases,
      start: "start",
      end: "end",
    }),
    parts: [],
    family: "trampolineBounce",
    decisive: "relax",
    interrupts: BOUNCE_CUTS,
  });
}

const BOUNCE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: "fromRelax",
        keep: ["stanceFoot"],
        blend: "smooth",
      },
      {
        target: "trampolineBounce",
        window: "fromRelax",
        keep: ["stanceFoot"],
        blend: "smooth",
      },
    ],
  });
