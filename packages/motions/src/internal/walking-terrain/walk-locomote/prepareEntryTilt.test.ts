import type { IAutoMovieMotionHumanLean, IAutoMovieMotionHumanWalkSteps } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareEntryTilt } from "./prepareEntryTilt";

function near(actual: IAutoMovieMotionHumanLean.IAngles, expected: IAutoMovieMotionHumanLean.IAngles): void {
  assert.ok(
    Math.abs(actual.pitch - expected.pitch) <= 1e-12 && Math.abs(actual.roll - expected.roll) <= 1e-12,
    `${actual.pitch}, ${actual.roll} against ${expected.pitch}, ${expected.roll}`,
  );
}

const STEPS: Pick<IAutoMovieMotionHumanWalkSteps.IPlan, "events" | "end"> = {
  events: [
    { name: "leftToeOff1", time: 0.1 },
    { name: "rightHeelStrike1", time: 0.8 },
    { name: "leftHeelStrike2", time: 1.4 },
  ],
  end: 3,
};

test("sheds the entered tilt by the first heel strike on a minimum-jerk share", () => {
  const tilt: ReturnType<typeof prepareEntryTilt> = prepareEntryTilt({ pitch: 8, roll: -4 }, STEPS);
  near(tilt(0, 2), { pitch: 10, roll: -4 });
  // Half way to the strike the minimum-jerk share is one half.
  near(tilt(0.4, 2), { pitch: 6, roll: -2 });
  near(tilt(0.8, 2), { pitch: 2, roll: 0 });
  near(tilt(2, -1), { pitch: -1, roll: 0 });
});

test("sheds it by the walk's end without a heel strike after the start", () => {
  const tilt: ReturnType<typeof prepareEntryTilt> = prepareEntryTilt(
    { pitch: 6, roll: 0 },
    { events: [{ name: "rightHeelStrike0", time: 0 }], end: 2 },
  );
  near(tilt(1, 0), { pitch: 3, roll: 0 });
  near(tilt(2, 0), { pitch: 0, roll: 0 });
});

test("leans only forward when entered upright", () => {
  const tilt: ReturnType<typeof prepareEntryTilt> = prepareEntryTilt({ pitch: 0, roll: 0 }, STEPS);
  assert.deepEqual(tilt(0, 5), { pitch: 5, roll: 0 });
  assert.deepEqual(tilt(0.4, -3), { pitch: -3, roll: 0 });
});
