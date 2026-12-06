import type { IAutoMovieMotionClock } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import {
  linearMotionClock,
} from "../../../../../tooling/test-runner/src/support/motions/synthetic/linearMotionClock";
import {
  throwsError,
} from "../../../../../tooling/test-runner/src/support/throwsError";
import { prepareMotionClockWave } from "./prepareMotionClockWave";

test(
  "applies minimum-jerk ramps to a whole-cycle wave and refuses zero cycles",
  () => {
    const ROUNDING: number = 1e-12;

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

    assert.ok(
      nclose(at(0), 0, ROUNDING) &&
      nclose(at(0.5), 0, ROUNDING) &&
      nclose(at(1), 0, ROUNDING),
      "the ends and the middle are still",
    );

    assert.ok(nclose(at(0.375), -1, ROUNDING), "between the ramps the full sine");

    assert.ok(
      nclose(at(0.125), 0.5, ROUNDING),
      "the growth's minimum-jerk share",
    );

    assert.ok(
      throwsError((): ((seconds: number) => number) =>
        prepareMotionClockWave(clock, ["open", "close"], 0),
      ),
      "a count of 0 is refused",
    );
  },
);
