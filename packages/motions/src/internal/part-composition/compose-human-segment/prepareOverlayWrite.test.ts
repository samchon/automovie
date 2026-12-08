import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { prepareOverlayWrite } from "./prepareOverlayWrite";

describe("prepareOverlayWrite", () => {
  let body!: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });
  function added(flexion: number, start: number, end: number): IAutoMovieMotionHumanPreparedJoint {
    return {
      type: "joint",
      bone: "leftLowerArm",
      start,
      end,
      angles: { times: [0], width: 3, degree: 0, coefficients: [flexion, 0, 0] },
      blend: "add",
    };
  }
  function standing(): IAutoMovieMotionHumanPosture {
    return {
      root: { x: 0, y: 0.9, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { leftLowerArm: [20, 0, 0] },
      limbs: {},
    };
  }

  test("writes each track in order inside its own window", () => {
    const write = prepareOverlayWrite(body, [added(10, 0, 1), added(5, 0.5, 2)]);
    assert.deepEqual(write(0.25, standing()).joints.leftLowerArm, [30, 0, 0]);
    assert.deepEqual(write(0.75, standing()).joints.leftLowerArm, [35, 0, 0]);
    assert.deepEqual(write(1.5, standing()).joints.leftLowerArm, [25, 0, 0]);
  });

  test("leaves the posture alone outside every window, and with no tracks", () => {
    const write = prepareOverlayWrite(body, [added(10, 0, 1)]);
    assert.deepEqual(write(3, standing()).joints.leftLowerArm, [20, 0, 0]);
    assert.deepEqual(prepareOverlayWrite(body, [])(0.5, standing()), standing());
  });
});
