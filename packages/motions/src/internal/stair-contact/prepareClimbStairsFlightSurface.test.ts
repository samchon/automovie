import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanClimbStairsFlight } from "@automovie/interface";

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
