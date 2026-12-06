import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { written } from "./written";

test("written", async (t) => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 1, y: 0.9, z: 2 },
    yaw: 10,
    pitch: 0,
    roll: 0,
    joints: { head: [5, 0, 0], leftLowerArm: [20, 0, 0] },
    limbs: {},
  };

  await t.test("writes the pose's joints over the posture's, a missing axis at zero", () => {
    const shown = written(posture, {
      root: null,
      joints: [
        { bone: "leftLowerArm", flexion: 40, abduction: null, twist: -3 },
      ],
    });
    assert.deepEqual(shown.joints, { head: [5, 0, 0], leftLowerArm: [40, 0, -3] });
    assert.deepEqual(shown.root, posture.root);
    assert.equal(shown.yaw, 10);
    assert.deepEqual(posture.joints.leftLowerArm, [20, 0, 0]);
  });

  await t.test("writes the pose's root and its heading", () => {
    const rotation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const shown = written(posture, {
      root: {
        translation: { x: 3, y: 1, z: -1 },
        rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [],
    });
    assert.deepEqual(shown.root, { x: 3, y: 1, z: -1 });
    const heading = humanPostureHeadingAngles(rotation);
    assert.equal(shown.yaw, heading.yaw);
    assert.equal(shown.pitch, heading.pitch);
    assert.equal(shown.roll, heading.roll);
    assert.deepEqual(shown.joints, posture.joints);
  });
});
