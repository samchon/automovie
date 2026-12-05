import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import { WALK_HEADING_STEP } from "./WALK_HEADING_STEP";

/**
 * The yaw a foot turns in one swing of a turn of an amplitude.
 *
 * @param amplitude The whole turn, degrees.
 * @returns Degrees.
 */
export function walkHeadingStep(amplitude: number): number {
  const a: number = Math.abs(amplitude);
  if (a <= WALK_HEADING_STEP[0]![0]) return WALK_HEADING_STEP[0]![1];
  if (a > WALK_HEADING_STEP.at(-1)![0]) return WALK_HEADING_STEP.at(-1)![1];
  const k: number = STEP_AT(a);
  const [x0, y0]: readonly [number, number] = WALK_HEADING_STEP[k]!;
  const [x1, y1]: readonly [number, number] = WALK_HEADING_STEP[k + 1]!;
  return y0 + ((y1 - y0) * (a - x0)) / (x1 - x0);
}

/**
 * The index of the table's span that holds an amplitude, degrees, the earlier
 * one at a shared row.
 */
const STEP_AT: (amplitude: number) => number =
  AutoMovieEngineKeyframeSearch.prepareSegment(
    WALK_HEADING_STEP.length,
    (index: number): number => WALK_HEADING_STEP[index]![0],
    "previous",
  );
