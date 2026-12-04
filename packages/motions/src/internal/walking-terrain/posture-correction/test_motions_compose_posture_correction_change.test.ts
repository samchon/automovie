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

/** Half a millimetre, a hundredth of a degree, a frame. */
const REQUIREMENT: Parameters<typeof prepareHumanPostureCorrection>[4] = {
  root: 5e-4,
  angle: 0.01,
  step: 1 / 30,
};

/** A window from 1 to 3 s, its ramps half a second, its phase 1.8 to 2.4 s. */
const WINDOW: IAutoMovieMotionHumanBalanceWindow = {
  by: "hips",
  weight: 1,
  start: 1,
  end: 3,
  ramp: { in: 0.5, out: 0.5 },
  phase: { start: 1.8, end: 2.4 },
};

/** The uncorrected posture: standing, its spine unset. */
const STILL: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

export function test_motions_compose_posture_correction_change(): void {
  // 1. The forced knots.
  assert.deepEqual(
    prepareHumanPostureCorrectionMarks(WINDOW, [2.4, 3.2, 1]),
    [1.5, 1.8, 2.4, 2.5],
    "the forced knots",
  );

  // 2. The change, on another posture.
  const read: ReturnType<typeof prepareHumanPostureCorrection> =
    prepareHumanPostureCorrection(
      (): IAutoMovieMotionHumanPosture => STILL,
      WINDOW,
      [],
      (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: { ...posture.root, y: posture.root.y + 0.05 },
        yaw: posture.yaw + 2,
        joints: { ...posture.joints, spine: [5, 0, 0] },
      }),
      REQUIREMENT,
    );
  const moving: IAutoMovieMotionHumanPosture = {
    ...STILL,
    root: { x: 7, y: 0.9, z: 0 },
    yaw: 30,
    joints: { spine: [10, 1, 0] },
  };
  assert.ok(
    Array.from({ length: 21 }, (_: unknown, i: number): number => 1 + i / 10).every((t: number): boolean => {
    const p: IAutoMovieMotionHumanPosture = read(moving, t);
    return (nclose(p.root.x, 7, ROUNDING) &&
        nclose(p.root.y, 0.95, ROUNDING) &&
        nclose(p.yaw, 32, ROUNDING) &&
        nclose(p.joints.spine![0], 15, ROUNDING) &&
        nclose(p.joints.spine![1], 1, ROUNDING) &&
        nclose(p.joints.spine![2], 0, ROUNDING));
}),
    "the change is added to the posture read",
  );
}
