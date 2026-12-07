import { AutoMovieEnginePopulationFormation } from "@automovie/engine";

import type { IAutoMovieRenderFormationCycle } from "../../scene/IAutoMovieRenderFormationCycle";
import { prepareFormationCadenceSegment } from "./prepareFormationCadenceSegment";
import { writeFormationCycleCadence } from "./writeFormationCycleCadence";

/** Prepare this tier's completed cadence history and its live uniform write. */
export function prepareApplyFormationCycleCadence(
  cycle: IAutoMovieRenderFormationCycle,
  segments: AutoMovieEnginePopulationFormation.IFormationCadenceReader,
): (t: number) => void {
  const read = segments.prepareFold(
    { take: cycle.fallback, advance: 0, turn: 0 },
    prepareFormationCadenceSegment(cycle),
  );
  return (t) => {
    writeFormationCycleCadence(cycle, read(t));
  };
}
