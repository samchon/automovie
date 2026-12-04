import type {
  IAutoMovieMotionHumanBalanceWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { assert } from "../../../../../../test/src/support/unit";

import {
  prepareHumanPostureCorrection,
} from "./prepareHumanPostureCorrection";
import {
  prepareHumanPostureCorrectionMarks,
} from "./prepareHumanPostureCorrectionMarks";
import { nclose } from "../../../../../../test/src/features/internal/nclose";

/** Rounding of a quintic's evaluation, metres and degrees. */
const ROUNDING: number = 1e-9;

/**
 * A balance correction's requirement: half a millimetre, a hundredth of a
 * degree, a frame.
 */
const REQUIREMENT: Parameters<typeof prepareHumanPostureCorrection>[4] = {
  root: 5e-4,
  angle: 0.01,
  step: 1 / 30,
};

export function test_motions_compose_prepare_human_posture_correction(): void {
  const window: IAutoMovieMotionHumanBalanceWindow = {
    by: "hips",
    weight: 1,
    start: 1,
    end: 3,
    ramp: { in: 0.5, out: 0.5 },
  };
  assert.deepEqual(
    prepareHumanPostureCorrectionMarks(window, [2.2, 0.5]),
    [1.5, 2.2, 2.5],
    "the forced knots",
  );

  const still: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.9, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { neck: [3, 0, 0] },
    limbs: {},
  };
  const read: ReturnType<typeof prepareHumanPostureCorrection> =
    prepareHumanPostureCorrection(
      (): IAutoMovieMotionHumanPosture => still,
      window,
      [2.2],
      (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: { ...posture.root, x: posture.root.x + 0.1 },
        joints: { ...posture.joints, spine: [5, 0, 0], neck: [3, 0, 0] },
      }),
      REQUIREMENT,
    );
  const grid: number[] = Array.from(
    { length: 241 },
    (_: unknown, i: number): number => 1 + i / 120,
  );

  // 2. A constant correction, exact throughout.
  assert.ok(
    grid.every((t: number): boolean => {
    const p: IAutoMovieMotionHumanPosture = read(still, t);
    return (nclose(p.root.x, 0.1, ROUNDING) &&
        nclose(p.joints.spine![0], 5, ROUNDING) &&
        p.joints.neck![0] === 3);
}),
    "a constant correction throughout",
  );

  // 3. Outside the window.
  assert.ok(read(still, 0.5) === still && read(still, 3.5) === still, "outside the window");

  // 4. An unchanged joint.
  assert.ok(read(still, 2).joints.neck === still.joints.neck, "an unchanged joint is not written");

  // 5. A smooth shift, to the requirement.
  function shift(t: number): number {
    return 0.1 * Math.sin((Math.PI * (t - 1)) / 2) ** 2;
  }
  const solved: number[] = [];
  const smooth: ReturnType<typeof prepareHumanPostureCorrection> =
    prepareHumanPostureCorrection(
      (): IAutoMovieMotionHumanPosture => still,
      window,
      [2.2],
      (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        solved.push(t);
        return { ...posture, root: { ...posture.root, x: shift(t) } };
      },
      REQUIREMENT,
    );
  assert.ok(
    [1.5, 2.2, 2.5].every((t: number): boolean => nclose(smooth(still, t).root.x, shift(t), ROUNDING)),
    "exact at the forced knots",
  );
  assert.ok(
    grid.every((t: number): boolean => Math.abs(smooth(still, t).root.x - shift(t)) <= REQUIREMENT.root),
    "within the requirement between them",
  );
  assert.ok(solved.length < grid.length, "solved at fewer seconds than the grid");
}
