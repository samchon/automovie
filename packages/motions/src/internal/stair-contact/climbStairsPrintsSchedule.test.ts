import assert from "node:assert/strict";
import { test } from "vitest";

import { climbStairsPrintsSchedule } from "./climbStairsPrintsSchedule";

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
