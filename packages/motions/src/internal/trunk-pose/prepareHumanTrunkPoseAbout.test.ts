import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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
  AutoMovieEngineVector3.add(p.root, AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(p), own));

test("adds the pitch and the roll and keeps the pivot point where it was", () => {
  const point: IAutoMovieVector3 = { x: 1.1, y: 0.2, z: 2.05 };
  const own: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(humanPostureHeading(posture)),
    AutoMovieEngineVector3.subtract(point, posture.root),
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
