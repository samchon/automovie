import type { IAutoMovieMotionHumanClimbStairsFlight } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { climbStairsPrintsSchedule } from "./climbStairsPrintsSchedule";
import { prepareClimbStairsFlightSurface } from "./prepareClimbStairsFlightSurface";

test("changes tread height at the nosing and holds the landing", () => {
  const flight: IAutoMovieMotionHumanClimbStairsFlight.IFlight = {
    frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
    first: 0.5,
    count: 3,
    riser: 0.125,
    tread: 0.25,
    direction: "up",
  };
  const ascend = prepareClimbStairsFlightSurface(flight);
  const descend = prepareClimbStairsFlightSurface({ ...flight, direction: "down" });
  const positions: readonly number[] = [0.4375, 0.5, 0.6875, 0.75, 1, 2];
  assert.deepEqual(positions.map(ascend), [0, 0.125, 0.125, 0.25, 0.375, 0.375]);
  assert.deepEqual(positions.map(descend), [0, -0.125, -0.125, -0.25, -0.375, -0.375]);
});

test("places the trailing foot on the final tread for either stepping pattern", () => {
  assert.deepEqual(climbStairsPrintsSchedule("stepOverStep", 3, "right"), [
    { side: "right", level: 1 },
    { side: "left", level: 2 },
    { side: "right", level: 3 },
    { side: "left", level: 3 },
  ]);
  assert.deepEqual(climbStairsPrintsSchedule("stepByStep", 2, "left"), [
    { side: "left", level: 1 },
    { side: "right", level: 1 },
    { side: "left", level: 2 },
    { side: "right", level: 2 },
  ]);
});
