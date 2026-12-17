import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import type { AutoMovieMotionHumanAquatic } from "../../templates/activity/sport/AutoMovieMotionHumanAquatic";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { SURFACE_SWIM_CUTS } from "./SURFACE_SWIM_CUTS";
import { admitSurfaceSwimEntry } from "./admitSurfaceSwimEntry";
import { compileSurfaceSwimInPlace } from "./compileSurfaceSwimInPlace";
import { measureBaseSwim } from "./measureBaseSwim";

/** Prepare an immersed swimmer's stroke after checking that both hands are free. */
export function prepareSurfaceSwimInPlace(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanAquatic.ISurfaceInPlace>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const entered: ReturnType<typeof admitSurfaceSwimEntry> = admitSurfaceSwimEntry(
    context,
  );
  if (!entered.success) return entered;
  const { kind, water, cycles }: AutoMovieMotionHumanAquatic.ISurfaceInPlace = context.params;
  const request: IAutoMovieMotionHumanBase.IMeasureSwim = {
    stroke: kind,
    water,
    ...(cycles === undefined ? {} : { cycles }),
  };
  const measured: IAutoMovieMotionHumanBase.ISwimMeasure = measureBaseSwim(
    context,
    request,
  );
  if (!measured.success) return withContactWarnings(measured, entered);
  return withContactWarnings(
    compileSurfaceSwimInPlace(context, {
      lengths: { surface: measured.value.duration },
      operands: [
        {
          type: "swim",
          props: {
            ...request,
            cycles: measured.value.cycles,
            start: "start",
            end: "end",
          },
        },
      ],
      interrupts: SURFACE_SWIM_CUTS,
    }),
    entered,
    measured,
  );
}
