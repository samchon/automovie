import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanAquatic } from "../../sport/AutoMovieMotionHumanAquatic";
import { SURFACE_SWIM_CUTS } from "./SURFACE_SWIM_CUTS";
import { admitSurfaceSwimEntry } from "./admitSurfaceSwimEntry";
import { measureBaseSwim } from "./measureBaseSwim";
import { prepareBaseSwim } from "./prepareBaseSwim";

/** Prepare an immersed swimmer's stroke after checking that both hands are free. */
export function prepareSurfaceSwimInPlace(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanAquatic.ISurfaceInPlace>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const entered = admitSurfaceSwimEntry(context);
  if (!entered.success) return entered;
  const { kind, water, cycles }: AutoMovieMotionHumanAquatic.ISurfaceInPlace = context.params;
  const request: IAutoMovieMotionHumanBase.IMeasureSwim = {
    stroke: kind,
    water,
    ...(cycles === undefined ? {} : { cycles }),
  };
  const measured = measureBaseSwim(context, request);
  if (!measured.success) return measured;
  const phases: IAutoMovieMotionHumanPhases<"start" | "surface" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "surface",
          length: measured.value.duration,
          fixed: true,
          event: false,
        },
      ],
    });
  const stroke = prepareBaseSwim(context, {
      ...request,
      cycles: measured.value.cycles,
      phases,
      start: "start",
      end: "end",
  });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: measured.warnings === undefined ? stroke : {
      ...stroke, warnings: [...measured.warnings, ...(stroke.warnings ?? [])],
    },
    parts: [],
    family: "swim",
    interrupts: SURFACE_SWIM_CUTS,
  });
}
