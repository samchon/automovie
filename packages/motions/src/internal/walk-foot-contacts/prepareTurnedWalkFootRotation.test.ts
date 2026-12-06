import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { WALK_FOOT_PITCH_ROTATION } from "./WALK_FOOT_PITCH_ROTATION";
import { levelWalkFootPitch } from "./levelWalkFootPitch";
import { prepareTurnedWalkFootRotation } from "./prepareTurnedWalkFootRotation";

test("turns a print without its own rotation by its yaw and the pitch", () => {
  const turned: (pitch: number) => IAutoMovieQuaternion = prepareTurnedWalkFootRotation({
    side: "left",
    ankle: { x: 0, y: 0.08, z: 0 },
    yaw: 25,
  });
  assert.deepEqual(turned(0), levelWalkFootPitch(25, 0));
  assert.deepEqual(turned(-10), levelWalkFootPitch(25, -10));
});

test("pitches a print's own rotation about its own side axis", () => {
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0.6, z: 0, w: 0.8 };
  const turned: (pitch: number) => IAutoMovieQuaternion = prepareTurnedWalkFootRotation({
    side: "right",
    ankle: { x: 0, y: 0.08, z: 0 },
    yaw: 25,
    rotation,
  });
  assert.equal(turned(0), rotation);
  assert.deepEqual(turned(12), AutoMovieEngineQuaternion.multiply(rotation, WALK_FOOT_PITCH_ROTATION(12)));
});
