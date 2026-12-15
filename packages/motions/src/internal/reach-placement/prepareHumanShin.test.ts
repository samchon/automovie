import { vclose } from "@automovie/config";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanShin } from "./prepareHumanShin";

describe("prepareHumanShin", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;
  const hip: IAutoMovieVector3 = { x: -0.5, y: 1, z: 0.25 };
  const solve: ReturnType<typeof prepareHumanShin> = prepareHumanShin(context, 0.5, "right");

  test("a one-sided reach uses the displayed leg lengths, even on an asymmetric rig", (): void => {
    const rig: IAutoMovieMotionHumanActionContext = {
      ...context,
      body: {
        ...body,
        chains: {
          ...body.chains,
          leftLeg: {
            ...body.chains.leftLeg!,
            lowerOffset: { x: 0, y: -0.25, z: 0 },
            effectorOffset: { x: 0, y: -0.25, z: 0 },
          },
          rightLeg: {
            ...body.chains.rightLeg!,
            lowerOffset: { x: 0, y: -0.5, z: 0 },
            effectorOffset: { x: 0, y: -0.5, z: 0 },
          },
        },
      },
    };
    const mark: IAutoMovieVector3 = { ...hip, y: hip.y - 0.75 };
    const pole: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const left: ReturnType<typeof solve> = prepareHumanShin(rig, 0.5, "left")(hip, mark, pole, 0, true);
    assert.ok(!left.success);
    assert.equal(left.errors[0]!.axis, "goal.effector.shin");
    const right: IAutoMovieHumanLimbGoal =
      requireMotionValue(prepareHumanShin(rig, 0.5, "right")(hip, mark, pole, 0, true));
    assert.ok(vclose(right.bend, { ...hip, y: hip.y - 0.5 }, 0));
    assert.ok(vclose(right.point, { ...hip, y: hip.y - 1 }, 0));
  });

  test("a level thigh hangs the ankle below the knee in three headings", (): void => {
    // A right triangle with its right angle at the knee gives the two
    // world joint positions without projecting a pole or fitting a rig.
    for (const yaw of [0, 90, -90]) {
      const knee: IAutoMovieVector3 = {
        x: hip.x + Math.sign(yaw) * thigh,
        y: hip.y,
        z: hip.z + (yaw === 0 ? thigh : 0),
      };
      const mark: IAutoMovieVector3 = { ...knee, y: hip.y - shank / 2 };
      const result: IAutoMovieHumanLimbGoal = requireMotionValue(solve(
        hip, mark, { yaw, origin: hip, progress: 1 }, 0.5, true,
      ));
      assert.equal(result.bendPlaced, true);
      assert.ok(vclose(result.bend, knee, 1e-12));
      assert.ok(vclose(result.point, { ...knee, y: hip.y - shank }, 1e-12));
    }
  });

  test("an authored pole controls the plane and an exact mark cannot slide", (): void => {
    const mark: IAutoMovieVector3 = { ...hip, z: hip.z + thigh };
    const side: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
    const explicit: IAutoMovieHumanLimbGoal = requireMotionValue(solve(hip, mark, side, 0, true));
    // Hip and mark are one thigh apart. The chord from the mark to
    // the knee is half a shank on the circle of radius thigh.
    const inset: number = shank ** 2 / (8 * thigh);
    const lateral: number = Math.sqrt((shank / 2) ** 2 - inset ** 2);
    const expected: IAutoMovieVector3 = { x: hip.x - lateral, y: hip.y, z: mark.z - inset };
    assert.ok(vclose(explicit.bend, expected, 1e-12));
    const from: IAutoMovieHumanLimbGoal = requireMotionValue(solve(
      hip, mark, { yaw: 0, origin: { ...hip, x: hip.x - 1 }, progress: 0 }, 0, true,
    ));
    assert.ok(vclose(from.bend, expected, 1e-12));
    const parallel: ReturnType<typeof solve> = solve(hip, mark, { x: 0, y: 0, z: 1 }, 0, true);
    assert.ok(!parallel.success);
    assert.equal(parallel.errors[0]!.axis, "knee");
    const beyond: IAutoMovieVector3 = { ...hip, z: hip.z + thigh + shank / 2 + 0.001 };
    const refused: ReturnType<typeof solve> = solve(
      hip, beyond, { yaw: 0, origin: hip, progress: 1 }, 0.5, true,
    );
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "goal.effector.shin");
  });
});
