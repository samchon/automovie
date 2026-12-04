import { assert } from "../../../../../test/src/support/unit";

import type { IMotionIntervalPrepared } from "./IMotionIntervalPrepared";
import { motionClock } from "./motionClock";
import { prepareMotionClock } from "../floor-support/kneeling/prepareMotionClock";
import { prepareMotionIntervalLinear } from "./prepareMotionIntervalLinear";
import { prepareMotionIntervalProgress } from "./prepareMotionIntervalProgress";
import { nclose } from "../../../../../test/src/features/internal/nclose";

export function test_motions_compose_motion_interval(): void {
  const linear = prepareMotionIntervalLinear(1, 3);
  const point = prepareMotionIntervalLinear(2, 2);
  const progress = prepareMotionIntervalProgress(1, 3);
  // 1. Uniform and minimum-jerk shares.
  assert.ok(
    linear(0) === 0 &&
    nclose(linear(1.5), 0.25, ROUNDING) &&
    linear(4) === 1 &&
    nclose(progress(1.5), 0.103515625, ROUNDING),
    "clamped uniform and minimum-jerk progress",
  );

  // 2. A window of no length.
  assert.ok(
    point(1.999) === 0 &&
    point(2) === 1,
    "an empty window steps at its close",
  );

  // 3. A named window.
  const named: IMotionIntervalPrepared = prepareMotionClock(
    motionClock(3, [
      { name: "reach", time: 0.5 },
      { name: "hold", time: 2.5 },
    ]),
    "reach",
    "hold",
  );
  assert.ok(
    nclose(named.linear(1), 0.25, ROUNDING) &&
    nclose(named.progress(1), 0.103515625, ROUNDING),
    "a named window reads its seconds",
  );
}

/** Rounding of one quotient and one quintic, unitless. */
const ROUNDING: number = 1e-12;
