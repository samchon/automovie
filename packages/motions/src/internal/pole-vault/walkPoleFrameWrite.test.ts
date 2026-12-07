import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { walkPoleFrameWrite } from "./walkPoleFrameWrite";

describe("walkPoleFrameWrite", () => {
  test("sets strain-elbow arm goals for the holding sides while preserving other limb goals and input immutability", () => {
    const plantedFoot: IAutoMovieHumanLimbGoal = {
      point: { x: 0.1, y: 0.08, z: 0 },
      bend: { x: 0.1, y: 0.5, z: 0.2 },
      planted: true,
    };
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0.9, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: { leftLeg: plantedFoot },
    };
    const wrist = { x: -0.22, y: 1.05, z: 0.3 };
    const rotation = AutoMovieEngineQuaternion.identity();

    const written = walkPoleFrameWrite(
      posture,
      [{ side: "right", wrist, rotation, grip: wrist }],
      (side) => ({ x: side === "left" ? 0.3 : -0.3, y: 0.95, z: -0.1 }),
    );

    assert.equal(written.limbs.leftLeg, plantedFoot);
    assert.equal(written.limbs.leftArm, undefined);
    assert.deepEqual(written.limbs.rightArm, {
      point: wrist,
      rotation,
      bend: { x: -0.3, y: 0.95, z: -0.1 },
      elbow: "strain",
    });
    assert.equal(posture.limbs.rightArm, undefined);
  });
});
