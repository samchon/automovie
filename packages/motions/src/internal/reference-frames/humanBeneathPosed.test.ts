import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPosture, IAutoMoviePose } from "@automovie/interface";

import { humanBeneathPosed } from "./humanBeneathPosed";

const posture: IAutoMovieMotionHumanPosture = {
  root: { x: 1, y: 0.9, z: 2 },
  yaw: 30,
  pitch: 5,
  roll: -2,
  joints: { head: [9, 9, 9] },
  limbs: {},
};

describe("humanBeneathPosed", () => {
  test("keeps the posture's place and heading for a rootless pose, reading only the pose's joints", () => {
    const pose: IAutoMoviePose = {
      skeleton: "humanoid",
      root: null,
      joints: [
        { bone: "leftLowerArm", flexion: 40, abduction: null, twist: null },
        { bone: "neck", flexion: null, abduction: -3, twist: 7 },
      ],
    };
    const beneath = humanBeneathPosed(pose, posture);
    assert.equal(beneath.root, posture.root);
    assert.deepEqual([beneath.yaw, beneath.pitch, beneath.roll], [30, 5, -2]);
    assert.deepEqual(beneath.joints, { leftLowerArm: [40, 0, 0], neck: [0, -3, 7] });
    assert.deepEqual(beneath.limbs, {});
  });

  test("places a rooted pose at its root translation with no heading for an unturned root", () => {
    const pose: IAutoMoviePose = {
      skeleton: "humanoid",
      root: {
        translation: { x: -1, y: 0.8, z: 0.5 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      joints: [],
    };
    const beneath = humanBeneathPosed(pose, posture);
    assert.deepEqual(beneath.root, { x: -1, y: 0.8, z: 0.5 });
    assert.ok([beneath.yaw, beneath.pitch, beneath.roll].every((angle) => Math.abs(angle) <= 1e-12));
    assert.deepEqual(beneath.joints, {});
  });
});
