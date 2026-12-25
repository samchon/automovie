import type { IAutoMovieFormationMotionSegment } from "@automovie/interface";

import type { IAutoMovieRenderFormationCadence } from "../../scene/formation/IAutoMovieRenderFormationCadence";
import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import { formationClipCadence } from "./formationClipCadence";
import { writeFormationClipCadence } from "./writeFormationClipCadence";

/**
 * Write one unit's current cadence into the cells its materials read.
 *
 * Cadence integration selects a take and absolute advance/turn, then writes
 * two float cells and one texture cell per tier without per-member mutation.
 * This describes cadence uniforms only; culling, instance transforms and
 * draws remain additional work, and final pixels also depend on host scene
 * state.
 */
export function applyFormationClipCadence(
  cycle: IAutoMovieRenderFormationClip,
  segments: readonly IAutoMovieFormationMotionSegment[],
): IAutoMovieRenderFormationCadence {
  return writeFormationClipCadence(
    cycle,
    formationClipCadence(cycle, segments),
  );
}
