import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { STAND_TOE_OUT } from "../foot-support/STAND_TOE_OUT";
import { WALK_REACH_TWIST } from "../locomotion/WALK_REACH_TWIST";
import { WALK_FOOT_STIFF_PUSH } from "../walk-foot-contacts/WALK_FOOT_STIFF_PUSH";
import { levelWalkFootPitch } from "../walk-foot-contacts/levelWalkFootPitch";
import type { IWalkStepFootStep } from "./IWalkStepFootStep";
import { WALK_STEP_FOOT_TURNED_SHARE } from "./WALK_STEP_FOOT_TURNED_SHARE";
import { walkStepFootPushed } from "./walkStepFootPushed";

describe("walkStepFootPushed", () => {
  const start = {
    left: { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: levelWalkFootPitch(STAND_TOE_OUT, 0) },
    right: { ankle: { x: -0.1, y: 0.08, z: 0 }, rotation: levelWalkFootPitch(-STAND_TOE_OUT, 0) },
  };
  const step = (
    side: "left" | "right",
    toeOff: number,
    heelStrike: number,
    z: number,
    heading: number = 0,
  ): IWalkStepFootStep => ({
    side,
    toeOff,
    heelStrike,
    flat: {
      ankle: { x: side === "left" ? 0.1 : -0.1, y: 0.08, z },
      rotation: levelWalkFootPitch(heading + (side === "left" ? STAND_TOE_OUT : -STAND_TOE_OUT), 0),
    },
    heading,
    push: 0,
  });

  test("preserves full push when aligned with pelvis yaw and scales down linearly to TURNED_SHARE at WALK_REACH_TWIST", () => {
    const steps: IWalkStepFootStep[] = [step("left", 0.2, 0.6, 0.7)];
    const straight = walkStepFootPushed(steps, start, () => 0, 30);
    assert.ok(Math.abs(straight[0]!.push - -30) < 1e-12);

    const turned = walkStepFootPushed(steps, start, () => WALK_REACH_TWIST, 30);
    assert.ok(Math.abs(turned[0]!.push - -30 * WALK_STEP_FOOT_TURNED_SHARE) < 1e-12);
  });

  test("caps the stiff leg's push at -WALK_FOOT_STIFF_PUSH while leaving the other leg untouched", () => {
    const steps: IWalkStepFootStep[] = [
      step("left", 0.2, 0.6, 0.7),
      step("right", 0.7, 1.1, 1.4),
    ];
    const result = walkStepFootPushed(steps, start, () => 0, 35, "left");
    assert.equal(result[0]!.push, -WALK_FOOT_STIFF_PUSH);
    assert.ok(Math.abs(result[1]!.push - -35) < 1e-12);
  });

  test("reduces push-off pitch for a short gap when reach is provided and saturates at full step", () => {
    const steps: IWalkStepFootStep[] = [
      step("left", 0.2, 0.6, 0.7),
      step("right", 0.7, 1.1, 1.4),
    ];
    const scaled = walkStepFootPushed(steps, start, () => 0, 30, undefined, {
      leg: 0.85,
      full: 0.7,
    });
    // Left departs from z=0 while right is at z=0 (gap = 0.2 m < 0.7 m) -> strictly gentler push.
    // Right departs at t=0.7 after left landed at z=0.7 (gap > 0.7 m) -> full -30 deg push.
    assert.ok(scaled[0]!.push > -30 && scaled[0]!.push < 0);
    assert.ok(Math.abs(scaled[1]!.push - -30) < 1e-12);
  });
});
