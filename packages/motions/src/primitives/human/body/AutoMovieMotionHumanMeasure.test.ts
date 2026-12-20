import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanMeasure, AutoMovieMotionHumanPose } from "../../../index";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";

const posture = (
  root: { x: number; y: number; z: number },
  yaw: number,
  pitch: number,
  roll: number,
): Pick<IAutoMovieMotionHumanPosture, "root" | "yaw" | "pitch" | "roll"> => ({
  root,
  yaw,
  pitch,
  roll,
});

describe("AutoMovieMotionHumanMeasure", () => {
  test("arm measures the straight shoulder chain to wrist, palm and tip for small and large bodies", async (): Promise<void> => {
    const average: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const small: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    for (const body of [average, small]) {
      const wrist: number = AutoMovieMotionHumanMeasure.arm(body);
      const palm: number = AutoMovieMotionHumanMeasure.arm(body, "palm");
      const tip: number = AutoMovieMotionHumanMeasure.arm(body, "tip");
      assert.ok(Math.abs(wrist - AutoMovieMotionHumanMeasure.arm(body, "wrist")) < 1e-12);
      assert.ok(Math.abs(palm - wrist - body.measure.hand / 2) < 1e-12);
      assert.ok(Math.abs(tip - palm - body.measure.hand / 2) < 1e-12);
      assert.ok(wrist > 0 && tip > palm);
    }
    assert.ok(AutoMovieMotionHumanMeasure.arm(small, "tip") < AutoMovieMotionHumanMeasure.arm(average, "tip"));
  });

  test("leg measures the straight hip chain to ankle and sole for small and large bodies", async (): Promise<void> => {
    const average: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const small: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    for (const body of [average, small]) {
      const ankle: number = AutoMovieMotionHumanMeasure.leg(body);
      const sole: number = AutoMovieMotionHumanMeasure.leg(body, "sole");
      assert.ok(Math.abs(ankle - AutoMovieMotionHumanMeasure.leg(body, "ankle")) < 1e-12);
      assert.ok(Math.abs(sole - ankle - body.measure.ankleHeight) < 1e-12);
      assert.ok(sole > ankle);
    }
    assert.ok(AutoMovieMotionHumanMeasure.leg(small, "sole") < AutoMovieMotionHumanMeasure.leg(average, "sole"));
  });

  test("prepareJoint places the hips and a named joint from the root and attitude alone", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const hips = AutoMovieMotionHumanMeasure.prepareJoint(body);
    const head = AutoMovieMotionHumanMeasure.prepareJoint(body, "head");
    const placement = posture({ x: 0.4, y: 1.1, z: -0.3 }, 37, 12, -8);
    const rotation = AutoMovieMotionHumanPose.heading(placement);
    for (const [bone, reader] of [
      ["hips", hips],
      ["head", head],
    ] as const) {
      const expected = AutoMovieGeometryVector3.add(
        placement.root,
        AutoMovieGeometryQuaternion.rotateVector(rotation, body.rest[AutoMovieGeometryBoneIndex[bone]]!),
      );
      const actual = reader(placement);
      assert.ok(Math.abs(actual.x - expected.x) < 1e-12, `${bone}.x`);
      assert.ok(Math.abs(actual.y - expected.y) < 1e-12, `${bone}.y`);
      assert.ok(Math.abs(actual.z - expected.z) < 1e-12, `${bone}.z`);
      const withJoints: Partial<IAutoMovieMotionHumanPosture> = {
        ...placement,
        joints: { head: [30, 10, -5] },
      };
      const ignored = reader(withJoints as Pick<IAutoMovieMotionHumanPosture, "root" | "yaw" | "pitch" | "roll">);
      assert.ok(AutoMovieGeometryVector3.distance(actual, ignored) < 1e-12);
    }
  });

  test("prepareFloor reads the floor under the lower entered ankle", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const floor = AutoMovieMotionHumanMeasure.prepareFloor(body);
    const lower = { x: 0, y: 0.12, z: 0 };
    const higher = { x: 0.1, y: 0.37, z: 0.1 };
    const feet = {
      left: { ...context.entry.feet.left, ankle: lower },
      right: { ...context.entry.feet.right, ankle: higher },
    };
    const expected = lower.y - body.measure.ankleHeight;
    assert.ok(Math.abs(floor(feet) - expected) < 1e-12);
    assert.ok(Math.abs(floor({
      left: { ...context.entry.feet.left, ankle: higher },
      right: { ...context.entry.feet.right, ankle: lower },
    }) - expected) < 1e-12);
    assert.ok(floor(feet) < floor({
      ...feet,
      left: { ...feet.left, ankle: { ...lower, y: lower.y + 0.25 } },
      right: { ...feet.right, ankle: { ...higher, y: higher.y + 0.25 } },
    }));
  });
});
