import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import { writeFormationClipCadence } from "./writeFormationClipCadence";

/** Prepare this tier's completed cadence history and its live uniform write. */
export function prepareApplyFormationClipCadence(
  cycle: IAutoMovieRenderFormationClip,
  segments: AutoMovieGeometryPopulationFormation.IFormationCadenceReader,
): (t: number) => void {
  const read = segments.prepareFold(
    { take: cycle.fallback, advance: 0, turn: 0 },
    AutoMovieGeometryPopulationFormation.prepareFormationMotionSegment(cycle),
  );
  return (t) => {
    writeFormationClipCadence(cycle, read(t));
  };
}
