import type {
  IAutoMovieMotionHumanBalanceWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IPrepareHumanPostureCorrectionRequirement } from "./IPrepareHumanPostureCorrectionRequirement";
import { prepareHumanPostureCorrection } from "./prepareHumanPostureCorrection";

/** Rounding of the trajectory's evaluation, metres and degrees. */
const ROUNDING: number = 1e-9;
/** Half a millimetre, a hundredth of a degree, a 30 Hz frame. */
const REQUIREMENT: IPrepareHumanPostureCorrectionRequirement = {
  root: 5e-4,
  angle: 0.01,
  step: 1 / 30,
};
/** A window from 1 to 3 s with half-second ramps, so its marks are 1.5 and 2.5 s. */
const WINDOW: IAutoMovieMotionHumanBalanceWindow = {
  by: "hips",
  weight: 1,
  start: 1,
  end: 3,
  ramp: { in: 0.5, out: 0.5 },
};
const STANDING: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: { neck: [3, 0, 0] },
  limbs: {},
};
/** The 120 Hz seconds across the window. */
const GRID: readonly number[] = Array.from({ length: 241 }, (_, i: number): number => 1 + i / 120);

describe("prepareHumanPostureCorrection", () => {
  test("adds the correction's change to whichever posture it reads", () => {
    const read = prepareHumanPostureCorrection(
      (): IAutoMovieMotionHumanPosture => STANDING,
      WINDOW,
      [],
      (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: { ...posture.root, y: posture.root.y + 0.05 },
        yaw: posture.yaw + 2,
        joints: { ...posture.joints, spine: [5, 0, 0] },
      }),
      REQUIREMENT,
    );
    const walking: IAutoMovieMotionHumanPosture = {
      ...STANDING,
      root: { x: 7, y: 1, z: -2 },
      yaw: 30,
      joints: { spine: [10, 1, 0] },
    };
    for (const t of GRID) {
      const p: IAutoMovieMotionHumanPosture = read(walking, t);
      const got: number[] = [p.root.x, p.root.y, p.root.z, p.yaw, p.pitch, p.roll, ...p.joints.spine!];
      const want: number[] = [7, 1.05, -2, 32, 0, 0, 15, 1, 0];
      assert.ok(
        got.every((value: number, i: number): boolean => Math.abs(value - want[i]!) <= ROUNDING),
        `${t} s: ${got}`,
      );
    }
  });

  test("leaves a posture outside the window and a joint no knot changes untouched", () => {
    const read = prepareHumanPostureCorrection(
      (): IAutoMovieMotionHumanPosture => STANDING,
      WINDOW,
      [],
      (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: { ...posture.root, x: posture.root.x + 0.1 },
        joints: { ...posture.joints, neck: [3, 0, 0], spine: [5, 0, 0] },
      }),
      REQUIREMENT,
    );
    assert.equal(read(STANDING, 0.5), STANDING);
    assert.equal(read(STANDING, 3.5), STANDING);
    assert.notEqual(read(STANDING, 1), STANDING);
    assert.notEqual(read(STANDING, 3), STANDING);
    assert.equal(read(STANDING, 2).joints.neck, STANDING.joints.neck);
  });

  test("passes the exact correction at its forced knots and its requirement between", () => {
    const shift = (t: number): number => 0.1 * Math.sin((Math.PI * (t - 1)) / 2) ** 2;
    const read = prepareHumanPostureCorrection(
      (): IAutoMovieMotionHumanPosture => STANDING,
      WINDOW,
      [2.2],
      (posture: IAutoMovieMotionHumanPosture, t: number): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: { ...posture.root, x: shift(t) },
      }),
      REQUIREMENT,
    );
    for (const t of [1, 1.5, 2.2, 2.5, 3])
      assert.ok(Math.abs(read(STANDING, t).root.x - shift(t)) <= ROUNDING, `${t} s`);
    for (const t of GRID)
      assert.ok(Math.abs(read(STANDING, t).root.x - shift(t)) <= REQUIREMENT.root, `${t} s`);
  });

  test("corrects each forced knot once and nothing while it is read", () => {
    const solved: number[] = [];
    const read = prepareHumanPostureCorrection(
      (): IAutoMovieMotionHumanPosture => STANDING,
      WINDOW,
      [2.2],
      (posture: IAutoMovieMotionHumanPosture, t: number): IAutoMovieMotionHumanPosture => {
        solved.push(t);
        return { ...posture, root: { ...posture.root, x: 0.1 * (t - 1) ** 2 } };
      },
      REQUIREMENT,
    );
    const prepared: number = solved.length;
    for (const forced of [1, 1.5, 2.2, 2.5, 3])
      assert.equal(solved.filter((t: number): boolean => t === forced).length, 1, `${forced} s`);
    assert.ok(prepared < GRID.length);
    for (const t of [...GRID].reverse()) read(STANDING, t);
    assert.equal(solved.length, prepared);
  });
});
