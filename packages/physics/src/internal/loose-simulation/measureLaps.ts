import type { ILooseCase } from "./ILooseCase";
import type { ILooseLapPair } from "./ILooseLapPair";
import type { ILooseWeave } from "./ILooseWeave";
import { findLapCrossing } from "./findLapCrossing";

/**
 * Tell whether cords may have passed each other in a step, over its whole way.
 *
 * Two pieces that were not listed must not touch at all. Of others the middles must not come nearer than half of
 * the distance at which they touch, or than half of what they had at the begin when they lay deeper in each other.
 *
 * @param laps What was listed for the step.
 * @param before Places of all points at its begin.
 * @param after The same at its end.
 * @returns 0 when none did, and a number above 1 when some may have.
 */
export function measureLaps(
  one: ILooseCase,
  weave: ILooseWeave,
  laps: readonly ILooseLapPair[],
  before: Float64Array,
  after: Float64Array,
): number {
  return findLapCrossing(one, weave, laps, before, after) !== null ? PASSED : 0;
}

/** What a step gets whose cords passed each other. Above 1 it is told. */
const PASSED: number = 2;
