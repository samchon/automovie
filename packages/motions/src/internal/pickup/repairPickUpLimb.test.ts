import { nclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { repairPickUpLimb } from "./repairPickUpLimb";

test("approach probes keep the fixed posture and move the fingers with the arm", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const shown: IAutoMovieResolvedBones = preparePoseBones(body)(context.entry.pose);
  const hand = shown[AutoMovieCoreBoneIndex.leftHand]!.worldPosition;
  const zero: IAutoMovieMotionHumanPreparedCurve = { times: [0], degree: 0, width: 1, coefficients: [0] };
  const track: IAutoMovieMotionHumanPreparedLimb = {
    type: "limb", limb: "leftArm", start: 0, end: 1, swivel: zero, twist: zero,
    position: { ...zero, width: 3, coefficients: [hand.x, hand.y, hand.z] },
    rotation: { ...zero, width: 4, coefficients: [0, 0, 0], origins: [0, 0, 0, 1] },
    wrist: { ...zero, width: 3, coefficients: [0, 0, 0] },
  };
  let reads: number = 0;
  const head: [number, number, number] = [0, 0, 0];
  Object.defineProperty(head, 0, { get(): number { ++reads; return 5; } });
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture, joints: { ...context.entry.posture.joints, head },
  };
  function probes(independent: boolean): number[] {
    reads = 0;
    const positions: number[] = [];
    repairPickUpLimb(
      context, "left", track, posture, shown, "leftUpperLeg", "leftLittleProximal",
      0, 0.5, 1, 1,
      (bones: IAutoMovieResolvedBones): number => {
        positions.push(bones[AutoMovieCoreBoneIndex.leftLittleProximal]!.worldPosition.x);
        return 1000;
      },
      () => false, { bounds: 0, reach: 0, collision: 0, speed: 0 }, independent,
    );
    return positions;
  }
  const full: number[] = probes(false);
  assert.ok(reads > 1 && new Set(full).size > 1);
  const fixed: number[] = probes(true);
  assert.equal(fixed.length, full.length);
  assert.ok(fixed.every((x: number, i: number): boolean => nclose(x, full[i]!, 0)));
  assert.equal(reads, 1);
});
