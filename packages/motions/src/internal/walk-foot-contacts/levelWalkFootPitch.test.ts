import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { levelWalkFootPitch } from "./levelWalkFootPitch";

test("turns a foot by the yaw and pitch with no roll", () => {
  assert.deepEqual(levelWalkFootPitch(30, -12), humanPostureHeading({ yaw: 30, pitch: -12, roll: 0 }));
});

test("leaves a level foot facing ahead unturned", () => {
  const q: IAutoMovieQuaternion = levelWalkFootPitch(0, 0);
  assert.ok(Math.abs(q.w) === 1 && q.x === 0 && q.y === 0 && q.z === 0);
});
