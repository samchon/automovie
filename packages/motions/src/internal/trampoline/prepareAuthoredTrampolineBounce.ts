import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanApparatus } from "../../exercise/AutoMovieMotionHumanApparatus";
import { BOUNCE_CUTS } from "./prepare-authored-trampoline-bounce/BOUNCE_CUTS";

/** Bind the bounce primitive to its authored spring-bed window. */
export function prepareAuthoredTrampolineBounce(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.ITrampolineBounce>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { seconds, ...bed }: AutoMovieMotionHumanApparatus.ITrampolineBounce = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "bounce" | "end" | "relax"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "bounce", length: seconds, fixed: true, event: false }],
    names: { end: "relax" },
  });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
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
