import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import { WALK_HEADING_STEP } from "../WALK_HEADING_STEP";

/**
 * The index of the table's span that holds an amplitude, degrees, the earlier
 * one at a shared row.
 */
export const STEP_AT: (amplitude: number) => number =
  AutoMovieEngineKeyframeSearch.prepareSegment(
    WALK_HEADING_STEP.length,
    (index: number): number => WALK_HEADING_STEP[index]![0],
    "previous",
  );
