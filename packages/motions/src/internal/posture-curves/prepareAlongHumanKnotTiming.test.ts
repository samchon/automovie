import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import { prepareAlongHumanKnotTiming } from "./prepareAlongHumanKnotTiming";

// Two constant-acceleration intervals (toppra's ConstAccel): from rest at 1
// rad/s² for 1 s to s = 0.5 at rate 1, then braking at -1 for 1 s to s = 1 at
// rest.
const TIMED: IHumanKnotTimingTimed = {
  stations: [0, 1],
  segments: [],
  gridpoints: [0, 0.5, 1],
  times: [0, 1, 2],
  velocities: [0, 1, 0],
  accelerations: [1, -1],
  end: 2,
};

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, i: number): void =>
    assert.ok(Math.abs(value - expected[i]!) <= 1e-12, `${actual} against ${expected}`),
  );
}

test("reads the parameter, its rate and acceleration on the interval reached", () => {
  const along: (t: number) => [number, number, number] = prepareAlongHumanKnotTiming(TIMED);
  near(along(0.5), [0.125, 0.5, 1]);
  near(along(1), [0.5, 1, -1]);
  near(along(1.5), [0.875, 0.5, -1]);
});

test("holds the reading at the piece's ends", () => {
  const along: (t: number) => [number, number, number] = prepareAlongHumanKnotTiming(TIMED);
  near(along(-1), [0, 0, 1]);
  near(along(3), [1, 0, -1]);
});
