import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { flatWalkFootKey } from "./flatWalkFootKey";
import { levelWalkFootPitch } from "./levelWalkFootPitch";

test("rests the foot flat on its print, turned to the print's yaw", () => {
  assert.deepEqual(flatWalkFootKey({ side: "left", ankle: { x: 0.1, y: 0.08, z: 0.4 }, yaw: 20 }, 1.25), {
    type: "stop",
    time: 1.25,
    ankle: { x: 0.1, y: 0.08, z: 0.4 },
    rotation: levelWalkFootPitch(20, 0),
    toes: 0,
  });
});

test("keeps the print's own rotation where it has one", () => {
  const rotation: IAutoMovieQuaternion = { x: 0.1, y: 0, z: 0, w: Math.sqrt(0.99) };
  assert.equal(
    flatWalkFootKey({ side: "right", ankle: { x: 0, y: 0.08, z: 0 }, yaw: 20, rotation }, 0).rotation,
    rotation,
  );
});
