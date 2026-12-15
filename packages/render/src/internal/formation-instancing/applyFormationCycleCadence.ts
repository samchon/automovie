import type { IAutoMovieFormationCadenceSegment } from "@automovie/interface";

import type { IAutoMovieRenderFormationCadence } from "../../scene/formation/IAutoMovieRenderFormationCadence";
import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import { formationCycleCadence } from "./formationCycleCadence";
import { writeFormationCycleCadence } from "./writeFormationCycleCadence";

/**
 * Write one unit's current cadence into the cells its materials read.
 *
 * Cadence integration selects a take and absolute advance/turn, then writes
 * two float cells and one texture cell per tier without per-member mutation.
 * This describes cadence uniforms only; culling, instance transforms and
 * draws remain additional work, and final pixels also depend on host scene
 * state.
 */
export function applyFormationCycleCadence(
  cycle: IAutoMovieRenderFormationCycle,
  segments: readonly IAutoMovieFormationCadenceSegment[],
): IAutoMovieRenderFormationCadence {
  return writeFormationCycleCadence(
    cycle,
    formationCycleCadence(cycle, segments),
  );
}
