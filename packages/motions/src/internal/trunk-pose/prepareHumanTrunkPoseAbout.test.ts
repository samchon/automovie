import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanTrunkPoseAbout } from "./prepareHumanTrunkPoseAbout";

const about = prepareHumanTrunkPoseAbout();
const posture: IAutoMovieMotionHumanPosture = {
  root: { x: 1, y: 0.9, z: 2 },
  yaw: 30,
  pitch: 5,
  roll: 0,
  joints: {},
  limbs: {},
};
/** Where a point fixed in the body's own frame lands under a posture. */
const carried = (p: IAutoMovieMotionHumanPosture, own: IAutoMovieVector3): IAutoMovieVector3 =>
  AutoMovieCoreVector3.add(p.root, AutoMovieCoreQuaternion.rotateVector(humanPostureHeading(p), own));

test("adds the pitch and the roll and keeps the pivot point where it was", () => {
  const point: IAutoMovieVector3 = { x: 1.1, y: 0.2, z: 2.05 };
  const own: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(humanPostureHeading(posture)),
    AutoMovieCoreVector3.subtract(point, posture.root),
  );
  const tilted: IAutoMovieMotionHumanPosture = about(posture, point, { pitch: 20, roll: -10 });
  assert.equal(tilted.pitch, 25);
  assert.equal(tilted.roll, -10);
  assert.equal(tilted.yaw, 30);
  assert.ok(vclose(carried(tilted, own), point, 1e-12));
});

test("leaves the root in place at no added angle", () => {
  assert.ok(vclose(about(posture, { x: 0, y: 0, z: 0 }, { pitch: 0, roll: 0 }).root, posture.root, 1e-12));
});
