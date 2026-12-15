import type { IAutoMovieFormationCadenceSegment } from "@automovie/interface";

import type { IAutoMovieRenderFormationCadence } from "../../scene/formation/IAutoMovieRenderFormationCadence";
import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/formation/IAutoMovieRenderFormationCycleTake";

/** Convert each cue using its take's stride or its own period when stationary. */
export function prepareFormationCadenceSegment(
  cycle: Pick<IAutoMovieRenderFormationCycle, "takes" | "fallback">,
): (
  previous: IAutoMovieRenderFormationCadence,
  segment: IAutoMovieFormationCadenceSegment,
) => IAutoMovieRenderFormationCadence {
  const { takes, fallback } = cycle;
  return ({ advance, turn }, segment) => {
    const take: IAutoMovieRenderFormationCycleTake =
      (segment.gait === null ? undefined : takes.get(segment.gait)) ?? fallback;
    if (take.strideMeters > 0) {
      advance += segment.distance / take.strideMeters;
      turn += segment.turn / take.strideMeters;
    } else advance += segment.seconds / take.periodSeconds;
    return { take, advance, turn };
  };
}
