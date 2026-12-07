import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionMeetingRole,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { measureHumanSeatedReachNeed } from "./measureHumanSeatedReachNeed";
import { prepareHumanSeatedReachLean } from "./prepareHumanSeatedReachLean";
import { readHumanSeatedReachJointRooms } from "./readHumanSeatedReachJointRooms";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("measureHumanSeatedReachNeed", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones: ({ worldPosition: IAutoMovieVector3; worldRotation: IAutoMovieQuaternion } | undefined)[] = [];
  const set = (bone: keyof typeof AutoMovieEngineBoneIndex, p: IAutoMovieVector3): void => {
    bones[AutoMovieEngineBoneIndex[bone]] = { worldPosition: p, worldRotation: IDENTITY };
  };
  set("hips", { x: 0, y: 0.5, z: 0 });
  set("spine", { x: 0, y: 0.65, z: 0 });
  set("chest", { x: 0, y: 0.85, z: 0 });
  set("neck", { x: 0, y: 1.05, z: 0 });
  set("leftUpperLeg", { x: 0.1, y: 0.5, z: 0 });
  set("leftLowerLeg", { x: 0.1, y: 0.5, z: 0.45 });
  const shoulder: IAutoMovieVector3 = { x: -0.2, y: 1.0, z: 0 };
  const role: IAutoMovieMotionMeetingRole = {
    name: "actor",
    subject: "a",
    body,
    posture: { root: { x: 0, y: 0.5, z: 0 }, yaw: 0 },
    bones,
    seated: true,
  };

  test("needs zero share when standing or when the point is already within arm reach", () => {
    const standing = measureHumanSeatedReachNeed(
      { ...role, seated: false },
      shoulder,
      { x: -0.2, y: 1.0, z: 2.0 },
      0.6,
    );
    assert.equal(standing.share, 0);
    assert.deepEqual(standing.joints, []);

    const close = measureHumanSeatedReachNeed(
      role,
      shoulder,
      { x: -0.2, y: 1.0, z: 0.4 },
      0.6,
    );
    assert.equal(close.share, 0);
    assert.deepEqual(close.joints, readHumanSeatedReachJointRooms(role));
  });

  test("bisects to the least positive share whose leaned shoulder brings the target within limit", () => {
    const limit: number = 0.6;
    const target: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.72 };
    const result = measureHumanSeatedReachNeed(role, shoulder, target, limit);
    assert.ok(result.share > 0 && result.share < 1, `share=${result.share}`);
    const lean = prepareHumanSeatedReachLean(role, result.joints, shoulder);
    assert.ok(AutoMovieEngineVector3.distance(lean(result.share), target) <= limit + 1e-7);
    assert.ok(AutoMovieEngineVector3.distance(lean(Math.max(0, result.share - 1e-4)), target) > limit - 1e-7);
  });

  test("returns the closest approach share when the target stays beyond reach along the full arc", () => {
    const target: IAutoMovieVector3 = { x: -0.2, y: 1.0, z: 3.0 };
    const result = measureHumanSeatedReachNeed(role, shoulder, target, 0.5);
    const lean = prepareHumanSeatedReachLean(role, result.joints, shoulder);
    const best: number = AutoMovieEngineVector3.distance(lean(result.share), target);
    assert.ok(best > 0.5);
    assert.ok(best <= AutoMovieEngineVector3.distance(lean(0), target) + 1e-6);
    assert.ok(best <= AutoMovieEngineVector3.distance(lean(1), target) + 1e-6);
  });
});
