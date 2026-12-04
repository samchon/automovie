import { assert } from "../../../../../test/src/support/unit";

import type {
  IClimbStairsPrintsRun,
} from "./IClimbStairsPrintsRun";
import {
  prepareClimbStairsPrintsHeelOnTread,
} from "./prepareClimbStairsPrintsHeelOnTread";
import { nclose } from "../../../../../test/src/features/internal/nclose";

/** Sixteen rounding units cover the tread offsets at the largest expected span. */
const ROUNDING: number = 16 * Number.EPSILON * 1.5;

export function test_motions_compose_stairs_heel(): void {
  const flight: IClimbStairsPrintsRun = { first: 0.5, count: 3, tread: 0.25 };
  const margin: number = 0.0625;
  assert.ok(
    nclose(prepareClimbStairsPrintsHeelOnTread(flight, 0.125, margin, 1)(2), 0.8125, ROUNDING) &&
    nclose(prepareClimbStairsPrintsHeelOnTread(flight, 0.125, margin, -1)(2), 0.8125, ROUNDING),
    "centre within both margins including equality",
  );
  assert.ok(
    nclose(prepareClimbStairsPrintsHeelOnTread(flight, 0.5, margin, 1)(2), 0.6875, ROUNDING) &&
    nclose(prepareClimbStairsPrintsHeelOnTread(flight, 0.5, margin, -1)(2), 0.5625, ROUNDING) &&
    nclose(prepareClimbStairsPrintsHeelOnTread(flight, 0.5, margin, -1)(3), 1.0625, ROUNDING),
    "use the appropriate nosing or the opening of the last landing",
  );
}
