import type { IAutoMovieMotionClock } from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { prepareMotionClockWave } from "./prepareMotionClockWave";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { linearMotionClock } from "../../../../../test/src/features/internal/synthetic/linearMotionClock";
import { throwsError } from "../../../../../test/src/features/internal/throwsError";

export function test_motions_compose_motion_wave(): void {
  const clock: IAutoMovieMotionClock = linearMotionClock(2, [
    { name: "open", time: 0 },
    { name: "close", time: 2 },
  ]);
  const read: (seconds: number) => number = prepareMotionClockWave(
    clock,
    ["open", "close"],
    2,
  );
  function at(u: number): number {
    return read(2 * u);
  }

  // 1. Still ends and middle.
  assert.ok(
    nclose(at(0), 0, ROUNDING) &&
    nclose(at(0.5), 0, ROUNDING) &&
    nclose(at(1), 0, ROUNDING),
    "the ends and the middle are still",
  );

  // 2. The full wave.
  assert.ok(nclose(at(0.375), -1, ROUNDING), "between the ramps the full sine");

  // 3. Inside the growth.
  assert.ok(nclose(at(0.125), 0.5, ROUNDING), "the growth's minimum-jerk share");

  // 4. Refused.
  assert.ok(
    throwsError((): ((seconds: number) => number) => prepareMotionClockWave(clock, ["open", "close"], 0)),
    "a count of 0 is refused",
  );
}

/** Rounding of one sine and two quintics, unitless. */
const ROUNDING: number = 1e-12;
