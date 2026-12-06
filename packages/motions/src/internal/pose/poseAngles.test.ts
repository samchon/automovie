import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { poseAngles } from "./poseAngles";

test("reads back the yaw, pitch and roll a rotation was built from", () => {
  const angles: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> = { yaw: 40, pitch: -15, roll: 10 };
  const read: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> = poseAngles(humanPostureHeading(angles));
  assert.deepEqual(Object.keys(read).sort(), ["pitch", "roll", "yaw"]);
  for (const key of ["yaw", "pitch", "roll"] as const)
    assert.ok(Math.abs(read[key] - angles[key]) <= 1e-9, `${key}: ${read[key]} against ${angles[key]}`);
});

test("reads the identity as no turn", () => {
  const read: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> = poseAngles({ x: 0, y: 0, z: 0, w: 1 });
  assert.ok(Math.abs(read.yaw) + Math.abs(read.pitch) + Math.abs(read.roll) <= 1e-12);
});
