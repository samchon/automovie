import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import { prepareFormationCadenceSegment } from "./prepareFormationCadenceSegment";
import { writeFormationCycleCadence } from "./writeFormationCycleCadence";

/** Prepare this tier's completed cadence history and its live uniform write. */
export function prepareApplyFormationCycleCadence(
  cycle: IAutoMovieRenderFormationCycle,
  segments: AutoMovieGeometryPopulationFormation.IFormationCadenceReader,
): (t: number) => void {
  const read = segments.prepareFold(
    { take: cycle.fallback, advance: 0, turn: 0 },
    prepareFormationCadenceSegment(cycle),
  );
  return (t) => {
    writeFormationCycleCadence(cycle, read(t));
  };
}
