import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../prepareHumanRootTrack";
import { pushGripTimes } from "./pushGripTimes";

test("observe support transfers and root turns once within the held interval", (): void => {
  const root = prepareHumanRootTrack({
    start: 0,
    end: 6,
    position: [0, 1.125, 6].map((time) => ({
      time, type: "stop" as const, value: { x: 0, y: 0, z: time },
    })),
    rotation: [0, 3, 6].map((time) => ({
      time, type: "stop" as const, value: { x: 0, y: 0, z: 0, w: 1 },
    })),
  });
  const gait = prepareHumanPart({
    tracks: [root],
    events: [
      { name: "rightHeelStrike1", time: 0.75 },
      { name: "leftToeOff1", time: 2 },
      { name: "leftHeelStrike1", time: 4 },
      { name: "arrive", time: 4.75 },
    ],
  });
  assert.deepEqual(pushGripTimes([1, 2, 5], [gait], 6), [
    1, 1.0625, 1.125, 1.5, 1.5625, 2, 2.5, 3, 3.5, 4, 4.5, 5,
  ]);
  assert.deepEqual(pushGripTimes([1, 5], [], 6), [1, 3, 5]);
});
